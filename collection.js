const main = document.querySelector("main"),
  nav = document.querySelector("nav"),
  viewer = document.querySelector("dialog");
const art = document.body.classList.contains("art");
const number = (n) => String(n).padStart(2, "0");
entries.forEach(
  (
    { id, title, label, image, alt, caption, text = "", links = [], media },
    i,
  ) => {
    nav.insertAdjacentHTML(
      "beforeend",
      `<a href="#${id}"><small>${number(i + 1)}</small><span>${label || title.toLowerCase()}</span></a>`,
    );
    main.insertAdjacentHTML(
      "beforeend",
      `<section id="${id}"><article>
    <small>${art ? "Art" : "Personal projects"} &nbsp; / &nbsp; ${number(i + 1)} of ${number(entries.length)}</small>
    <h1>${title}</h1>${text}
    <div class="sources">${links.map(([name, url]) => `<a href="${url}">${name} ↗</a>`).join("")}</div>
    </article><figure>${media || `<a href="${image}"><img ${i ? 'loading="lazy"' : ""} src="${image}" alt="${alt}"></a>`}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>
    </section>`,
    );
  },
);
const sections = [...main.children];
const target = sections.find((s) => s.id === location.hash.slice(1));
if (target) target.scrollIntoView({ behavior: "instant" });
let current = -1;
function sync() {
  const i = Math.max(
    0,
    sections.findLastIndex(
      (section) => section.getBoundingClientRect().top < innerHeight * 0.45,
    ),
  );
  if (current === i) return;
  nav.children[current]?.removeAttribute("aria-current");
  current = i;
  const link = nav.children[i];
  link.setAttribute("aria-current", "location");
  if (innerWidth <= 760) nav.scrollLeft = link.offsetLeft - innerWidth * 0.3;
}
addEventListener("scroll", sync, { passive: true });
addEventListener("resize", sync);
sync();
main.addEventListener("click", (event) => {
  const img = event.target.closest("figure a img");
  if (!img || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  viewer.querySelector("img").src = img.src;
  viewer.querySelector("img").alt = img.alt;
  viewer.showModal();
});
viewer.addEventListener("click", () => viewer.close());

if (!art) {
  const reader = document.querySelector(".reader"),
    spread = reader.querySelector(".spread");
  let page = 0;
  function drawPage(n) {
    page = Math.max(0, Math.min(n, pages.length - 1));
    const { layers } = pages[page];
    const width = ([3, 9].includes(page) ? 1274 : 1500) / 10.24;
    spread.innerHTML = layers
      .map(
        ([file, depth]) =>
          `<img alt="" src="/assets/book/${file}.webp" style="width:${width}%;--d:${depth}">`,
      )
      .join("");
    spread.setAttribute(
      "aria-label",
      "The Girl Who Dreamed of Africa, page " + (page + 1),
    );
    reader.querySelector("span").textContent = page + 1 + " / " + pages.length;
    reader.querySelector("#back").disabled = page === 0;
    reader.querySelector("#forward").disabled = page === pages.length - 1;
    move(0, 0);
  }
  function move(x, y) {
    const p = pages[page];
    spread.style.setProperty("--x", x * p.x * 0.26 + "cqw");
    spread.style.setProperty("--y", y * p.y * 0.23 + "cqw");
  }
  reader.querySelector("#back").onclick = () => drawPage(page - 1);
  reader.querySelector("#forward").onclick = () => drawPage(page + 1);
  spread.onpointermove = (e) => {
    const r = spread.getBoundingClientRect();
    move(
      0.5 - (e.clientX - r.left) / r.width,
      0.5 - (e.clientY - r.top) / r.height,
    );
  };
  spread.onpointerleave = spread.onpointercancel = () => move(0, 0);
  drawPage(0);
  const clip = document.querySelector(".game video");
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) clip.pause();
  }).observe(clip);
}
