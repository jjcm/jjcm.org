// All portraits share a canvas, a coordinate space and one continuously eased light.
const stage = document.querySelector("#stage");
const canvas = stage.querySelector("canvas");
const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
const mobile = matchMedia("(max-width:760px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sets = new Map();
let active = -1,
  frame,
  last = 0,
  x = 0.32,
  y = 0.15,
  tx = x,
  ty = y,
  motion,
  light;
function request() {
  if (!frame) frame = requestAnimationFrame(draw);
}

function setup() {
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, "#version 300 es\n" + source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  shader(
    gl.VERTEX_SHADER,
    `
    out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=vec2(p.x,1.-p.y);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
    precision highp float;
    in vec2 uv;
    uniform sampler2D photo, normals, depthMap;
    uniform vec2 pointer;
    uniform vec2 motion;
    out vec4 frag;
    void main(){
      // The Figma source is narrower. Preserve its aspect ratio and
      // anchor the right edge to register both pupils with the square shots.
      vec2 dims=vec2(textureSize(photo,0));
      vec2 st=vec2(1.+(uv.x-1.)*dims.y/dims.x,uv.y);
      // Annui-style parallax. Keep the wipe in screen space.
      float relief=textureLod(depthMap,st,2.).r;
      st-=motion*relief*.001809;
      vec4 base=texture(photo,st);
      
      vec3 n=texture(normals,st).xyz*2.-1.;
      vec3 N=normalize(vec3(n.xy*.85,max(.28,n.z)));
      float h=texture(depthMap,st).r;
      if(st.x<0. || base.a<.025) discard;
      vec2 d=(pointer-uv)*vec2(1.,-1.);
      vec3 L=normalize(vec3(d,.44-.21*h));
      float falloff=1./(1.+4.*dot(d,d));
      float wrap=.2+.8*max(dot(N,L),0.);
      vec3 H=normalize(L+vec3(0.,0.,1.));
      float rough=.88-.47*dot(base.rgb,vec3(.3,.6,.1));
      float spec=pow(max(dot(N,H),0.),mix(52.,6.,rough))*(1.-rough*.85)*(.82+.34*h);
      float rim=pow(max(0.,1.-N.z),2.4)*(1.-L.z);
      vec3 warm=vec3(1.,.84,.61);
      vec3 col=base.rgb*vec3(.57,.60,.65)*(.8+.2*N.z);
      col+=warm*(base.rgb*wrap*(.26+.35*falloff)+spec*.20*falloff+.09*rim);
      col-=max(col-.72,0.)*.38;
      frag=vec4(min(vec3(1.),col)*base.a,base.a);
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  ["photo", "normals", "depthMap"].forEach((name, i) =>
    gl.uniform1i(gl.getUniformLocation(program, name), i),
  );
  light = gl.getUniformLocation(program, "pointer");
  motion = gl.getUniformLocation(program, "motion");
  gl.enable(gl.SCISSOR_TEST);
}
function upload(img) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}
if (gl) setup();
for (const age of new Set(sections.map((section) => section.dataset.age))) {
  const img = new Image();
  img.src = "assets/" + age + ".webp";
  img.alt = "";
  img.hidden = true;
  stage.prepend(img);
  const set = { img };
  sets.set(String(age), set);
  if (gl) {
    const maps = ["-normal.png", "-height.png"].map((s) => {
      const m = new Image();
      m.src = "assets/" + age + s;
      return m;
    });
    Promise.all([img, ...maps].map((m) => m.decode()))
      .then(() => {
        set.sources = [img, ...maps];
        set.textures = set.sources.map(upload);
        request();
      })
      .catch(console.warn);
  }
}
function draw(time) {
  frame = 0;
  const rect = stage.getBoundingClientRect(),
    size = Math.round(rect.width * Math.min(2, devicePixelRatio));
  const ease = reduced.matches
    ? 1
    : 1 - Math.exp(-Math.min(32, time - last) / 70);
  last = time;
  x += (tx - x) * ease;
  y += (ty - y) * ease;
  if (Math.abs(tx - x) + Math.abs(ty - y) > 0.0003) request();
  if (gl) {
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    gl.scissor(0, 0, size, size);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(light, x, y);
    // Tilt is relative to the neutral grip, independent of the portrait's size.
    const tilt = mobile.matches && tiltActive;
    const dx = tilt ? x - 0.32 : (rect.left + x * rect.width) / innerWidth - 0.5;
    const dy = tilt ? y - 0.15 : (rect.top + y * rect.height) / innerHeight - 0.5;
    const limit = (v) => reduced.matches ? 0 : Math.max(-1, Math.min(1, 2 * v));
    gl.uniform2f(motion, limit(dx), limit(dy));
  }
  const bounds = sections.map((s) => s.getBoundingClientRect());
  const focus = mobile.matches ? 110 : innerHeight * 0.43;
  const next = Math.max(
    0,
    bounds.findLastIndex((b) => b.top <= focus),
  );
  if (next !== active) {
    active = next;
    for (const a of nav.children) a.removeAttribute("aria-current");
    const link = nav.children[next];
    link.setAttribute("aria-current", "location");
    if (mobile.matches)
      nav.scrollTo({
        left: link.offsetLeft - innerWidth * 0.3,
        behavior: reduced.matches ? "instant" : "smooth",
      });
  }
  main.style.setProperty("--scroll", scrollY + "px");
  for (const set of sets.values()) set.img.hidden = true;
  bounds.forEach((b, i) => {
    const top = Math.max(
      0,
      Math.round(((b.top - rect.top) * size) / rect.width),
    );
    const bottom = Math.min(
      size,
      Math.round(((b.bottom - rect.top) * size) / rect.width),
    );
    if (bottom <= top) return;
    const set = sets.get(sections[i].dataset.age);
    if (!set.textures || gl.isContextLost()) {
      set.img.hidden = false;
      set.img.style.clipPath =
        "inset(" +
        (100 * top) / size +
        "% 0 " +
        100 * (1 - bottom / size) +
        "% 0)";
      return;
    }
    gl.scissor(0, size - bottom, size, bottom - top);
    set.textures.forEach((texture, k) => {
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType === "touch" && tiltActive) return;
    const r = stage.getBoundingClientRect();
    tx = Math.max(-0.42, (e.clientX - r.left) / r.width);
    ty = (e.clientY - r.top) / r.height;
    request();
  },
  { passive: true },
);
document.addEventListener("pointerleave", () => {
  if (tiltActive && mobile.matches) return;
  tx = 0.32;
  ty = 0.15;
  request();
});
addEventListener("scroll", request, { passive: true });
addEventListener("resize", request);
new ResizeObserver(request).observe(main);
request();
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  request();
});
canvas.addEventListener("webglcontextrestored", () => {
  setup();
  for (const set of sets.values())
    if (set.sources) set.textures = set.sources.map(upload);
  request();
});

// Use the first valid reading as the neutral grip. Project gravity into
// screen space so lighting stays continuous when beta passes 90 degrees.
let neutral = null,
  tiltActive = false;
function tiltLight({ beta, gamma }) {
  if (!mobile.matches || !Number.isFinite(beta) || !Number.isFinite(gamma))
    return;
  const rad = Math.PI / 180;
  const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
  const side = Math.sin(gamma * rad) * Math.cos(beta * rad);
  const pitch = Math.atan2(
    Math.sin(beta * rad),
    Math.cos(beta * rad) * Math.cos(gamma * rad),
  );
  if (!neutral || neutral.angle !== angle) neutral = { side, pitch, angle };
  const dx = (side - neutral.side) * 2.1;
  const dy =
    Math.atan2(
      Math.sin(pitch - neutral.pitch),
      Math.cos(pitch - neutral.pitch),
    ) * 1.15;
  const horizontal = dx * Math.cos(angle) + dy * Math.sin(angle);
  const vertical = dy * Math.cos(angle) - dx * Math.sin(angle);
  tiltActive = true;
  tx = 0.32 + 0.58 * Math.tanh(horizontal * 2);
  ty = 0.15 + 0.58 * Math.tanh(vertical * 2);
  request();
}
function listenForTilt() {
  addEventListener("deviceorientation", tiltLight);
  mobile.addEventListener("change", () => {
    neutral = null;
    tiltActive = false;
    tx = 0.32;
    ty = 0.15;
    request();
  });
}
if (gl && isSecureContext && window.DeviceOrientationEvent) {
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    const enable = document.createElement("button");
    enable.id = "tilt";
    enable.textContent = "Enable tilt";
    enable.setAttribute("aria-label", "Enable tilt lighting on the portrait");
    document.body.append(enable);
    enable.addEventListener("click", async () => {
      try {
        if ((await DeviceOrientationEvent.requestPermission()) === "granted")
          listenForTilt();
      } catch (error) {
        console.warn("Tilt unavailable. Using touch lighting.", error);
      } finally {
        enable.remove();
      }
    });
  } else listenForTilt();
}
