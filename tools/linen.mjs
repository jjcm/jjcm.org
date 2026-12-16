import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const token = process.env.LINEN_TOKEN;
if (!token) throw Error("Set LINEN_TOKEN for the Linen build");
const assets = fileURLToPath(new URL("../assets/", import.meta.url));
const dir = process.argv[2] || (await fs.mkdtemp("/tmp/linen-"));
console.log("Working directory:", dir);
async function watch(url, age) {
  for (let retry = 0; retry < 10; retry++) {
    const result = await new Promise((resolve, reject) => {
      const socket = new WebSocket(url);
      socket.onmessage = ({ data }) => {
        const msg = JSON.parse(data);
        const job = msg.job ?? msg;
        console.log(age, msg.type, job.status, Object.keys(msg).join(","));
        if (job.status === "completed") {
          resolve(job.result);
          socket.close();
        }
        if (
          ["error", "cancelled"].includes(job.status) ||
          msg.type === "generation_job_error"
        ) {
          reject(Error(JSON.stringify(job.error)));
          socket.close();
        }
      };
      socket.onclose = () => resolve(null);
      socket.onerror = () => resolve(null);
    });
    if (result) return result;
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw Error("Lost connection. Resume with the same working directory.");
}
async function run(age) {
  const cache = path.join(dir, age + ".json");
  let job;
  try {
    job = JSON.parse(await fs.readFile(cache));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    const body = new FormData();
    body.set("authToken", token);
    body.set("maps", "normal,height");
    body.set(
      "file",
      new Blob([await fs.readFile(path.join(assets, age + ".webp"))], {
        type: "image/webp",
      }),
      age + ".webp",
    );
    const response = await fetch("https://linen.ai/api/build/create-maps", {
      method: "POST",
      body,
    });
    if (!response.ok)
      throw Error(
        response.status + " " + (await response.text()).slice(0, 200),
      );
    job = await response.json();
    await fs.writeFile(cache, JSON.stringify(job), { mode: 0o600 });
  }
  const result = job.maps
    ? job
    : await watch(new URL(job.watchPath, "wss://linen.ai"), age);
  for (const map of result.maps) {
    const url = new URL(map.url, "https://linen.ai");
    url.searchParams.set("format", "png");
    const res = await fetch(url);
    if (!res.ok) throw Error("Map download failed " + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    if (
      buf.toString("ascii", 1, 4) !== "PNG" ||
      !["height", "normal"].includes(map.type)
    )
      throw Error("Unexpected Linen map");
    await fs.writeFile(path.join(dir, age + "-" + map.type + ".png"), buf);
    console.log(age, map.type, buf.length);
  }
}
const ages = process.argv.slice(3);
for (const group of [ages.slice(0, 3), ages.slice(3)])
  await Promise.all(group.map(run));
