(() => {
  // ../../diffui-linen/frontend/app/components/canvas-noodle.js
  var NOODLE_HANDLE_MAX_PX = 80;
  var NOODLE_END_RADIUS_PX = 2;
  var NOODLE_HANDLE_DIST_FACTOR = 0.45;
  function noodleControlOffset(a, b, max = NOODLE_HANDLE_MAX_PX) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    return Math.min(max, dist * NOODLE_HANDLE_DIST_FACTOR);
  }
  function strokeNoodle(ctx, a, b) {
    const h = noodleControlOffset(a, b);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.bezierCurveTo(a.x + h, a.y, b.x - h, b.y, b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(a.x, a.y, NOODLE_END_RADIUS_PX, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, NOODLE_END_RADIUS_PX, 0, Math.PI * 2);
    ctx.fill();
  }

  // ../../diffui-linen/frontend/app/components/diffui-generating-field.js
  var DiffuiGeneratingField = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `
      <style>
        :host { display:grid; place-items:center; position:relative; overflow:hidden; isolation:isolate; }
        canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none;
          mask-image:radial-gradient(ellipse at center, transparent 0%, transparent 18%, #0002 38%, #0008 65%, #000 100%); }
        .label { position:relative; z-index:1; }
      </style>
      <canvas aria-hidden="true"></canvas><span class="label"><slot></slot></span>`;
      this._canvas = this.shadowRoot.querySelector("canvas");
      this._cells = [];
    }
    connectedCallback() {
      this._motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._onMotion = () => this._restart();
      this._motion.addEventListener("change", this._onMotion);
      this._onVisibility = () => this._restart();
      document.addEventListener("visibilitychange", this._onVisibility);
      this._resize = new ResizeObserver(() => {
        this._cells = [];
        this._restart();
      });
      this._resize.observe(this);
      this._intersection = new IntersectionObserver((entries) => {
        this._visible = entries.some((entry) => entry.isIntersecting);
        this._restart();
      });
      this._intersection.observe(this);
    }
    disconnectedCallback() {
      clearTimeout(this._timer);
      this._resize?.disconnect();
      this._intersection?.disconnect();
      this._motion?.removeEventListener("change", this._onMotion);
      document.removeEventListener("visibilitychange", this._onVisibility);
    }
    _restart() {
      clearTimeout(this._timer);
      if (!this.isConnected || !this._visible || document.hidden) return;
      this._paint();
    }
    _paint() {
      const width = Math.min(1600, this.clientWidth), height = Math.min(1200, this.clientHeight);
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const canvas = this._canvas;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        this._cells = [];
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = getComputedStyle(this).color;
      const glyphs = ".:+*=/|01";
      let index = 0;
      for (let y = 10; y < height; y += 13) {
        for (let x = 4; x < width; x += 10) {
          let cell = this._cells[index];
          if (!cell || Math.random() < 0.08) {
            cell = this._cells[index] = { glyph: glyphs[Math.floor(Math.random() * glyphs.length)], alpha: Math.random() < 0.52 ? 0 : 0.18 + Math.random() * 0.52 };
          }
          ctx.globalAlpha = cell.alpha;
          ctx.fillText(cell.glyph, x, y);
          index++;
        }
      }
      if (!this._motion.matches) this._timer = setTimeout(() => this._paint(), 150);
    }
  };
  if (!customElements.get("diffui-generating-field")) customElements.define("diffui-generating-field", DiffuiGeneratingField);

  // ../../diffui-linen/frontend/app/components/canvas-decrypt-options.js
  var DECRYPT_CHARSET = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
  var DECRYPT_BACKDROP = Object.freeze({ dark: "#0b0d10", light: "#f7f5ef" });
  var DECRYPT_OPTIONS = Object.freeze({
    duration: 1400,
    // ms for the wipe
    cell: 9,
    // glyph cell height, CSS px
    aspect: 0.62,
    // cell width / height
    weight: 500,
    colored: 0.85,
    // how much glyphs keep the image's colour
    color: "#d4a94a",
    // cipher tint
    brightness: 1.15,
    legibility: 0.45,
    threshold: 0.04,
    // contrast under which a cell stays blank
    scramble: 0.12,
    scrambleSpeed: 8,
    edge: 0.18,
    // wipe band width, fraction of the width
    flicker: 0.85,
    glow: 1.2,
    tint: 0.45,
    aberration: 6,
    // px
    jag: 0.5,
    // ragged wipe front
    scatter: 0.75,
    // how unevenly cells decode inside the band
    passthrough: 0.1,
    // image showing through the cipher
    morph: 1500,
    // ms between in-progress versions (partials, uncropped final)
    finalMorph: 750,
    // ms wipe onto the final cropped version
    morphGrain: 1,
    morphNoise: 0.6
  });
  function decryptEase(t) {
    const x = Math.min(1, Math.max(0, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function fitContentRect(box, naturalWidth, naturalHeight, fit) {
    if (!(naturalWidth > 0 && naturalHeight > 0) || fit !== "cover" && fit !== "contain") return { ...box };
    const scale = fit === "cover" ? Math.max(box.width / naturalWidth, box.height / naturalHeight) : Math.min(box.width / naturalWidth, box.height / naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
  }
  function hexToRgb(hex) {
    let value = String(hex || "").trim().replace(/^#/, "");
    if (value.length === 3) value = value.split("").map((c) => c + c).join("");
    const n = /^[0-9a-f]{6}$/i.test(value) ? parseInt(value, 16) : 0;
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function decryptSourceChanged(last, next, morphing) {
    if (!last) return false;
    if (last.key !== next.key) return true;
    if (morphing) return false;
    const a = last.rect;
    const b = next.rect;
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height)) > 4e-3;
  }

  // ../../diffui-linen/frontend/app/components/canvas-decrypt-renderer.js
  var VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
  var FRAG = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uImage;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform float uFlipY;
uniform vec4 uImgRect;
uniform vec2 uCell;
uniform vec2 uAtlasGrid;
uniform float uGlyphCount;
uniform float uFront;
uniform float uEdge;
uniform float uJag;
uniform float uScatter;
uniform float uTime;
uniform float uSeed;
uniform float uScramble;
uniform float uScrambleSpeed;
uniform float uFlicker;
uniform float uGlow;
uniform float uTint;
uniform float uColored;
uniform vec3 uColor;
uniform vec3 uBgColor;
uniform float uPassthrough;
uniform float uAberration;
uniform float uBrightness;
uniform float uLegibility;
uniform float uThreshold;
uniform sampler2D uPrev;
uniform vec4 uPrevRect;
uniform float uMorph;
uniform float uMorphGrain;
uniform float uMorphNoise;
uniform int uMorphWipe;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + uSeed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// Each cell shows either the previous source or the new one while a morph
// runs, so a change of image or framing resolves glyph by glyph.
bool useNew = true;
vec4 fromRect(sampler2D tex, vec4 rect, vec2 px, float lod) {
  vec2 uv = (px - rect.xy) / rect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return textureLod(tex, uv, lod);
}
vec4 img(vec2 px, float lod) {
  return useNew ? fromRect(uImage, uImgRect, px, lod) : fromRect(uPrev, uPrevRect, px, lod);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uFlipY - gl_FragCoord.y);
  vec2 cell = floor(px / uCell);
  vec2 local = fract(px / uCell);
  vec2 center = (cell + 0.5) * uCell;
  vec2 n = center / uRes;

  // The wipe runs left to right.
  float s = n.x;
  float lane = cell.y;
  // A ragged front: each row (column for top-down) runs a little ahead or behind.
  float wobble = (hash(vec2(lane, 1.7)) - 0.5) * 0.5 + (hash(vec2(floor(lane / 5.0), 3.1)) - 0.5);
  s += wobble * uJag * 0.12;
  float b = clamp((uFront - s) / max(uEdge, 1e-4), 0.0, 1.0);
  if (b >= 1.0) { outColor = vec4(0.0); return; }

  float noisy = 0.0;
  if (uMorph < 1.0) {
    vec2 group = floor(cell / max(uMorphGrain, 1.0));
    float window = 0.08 + 0.3 * uMorphNoise;
    // A wipe settles cells along the reveal direction; otherwise at random.
    float at = (uMorphWipe == 1 ? clamp(s, 0.0, 1.0) : hash(group + 11.0)) * (1.0 - window);
    useNew = uMorph >= at + window;
    noisy = (uMorph >= at && !useNew) ? uMorphNoise : 0.0;
    if (uMorph >= at + window * 0.5) useNew = true;
  }
  vec2 texSize = useNew ? vec2(textureSize(uImage, 0)) : vec2(textureSize(uPrev, 0));
  float maxLod = floor(log2(max(texSize.x, texSize.y)));
  vec3 avg = useNew ? textureLod(uImage, vec2(0.5), maxLod).rgb : textureLod(uPrev, vec2(0.5), maxLod).rgb;
  float texPerPx = texSize.x / max((useNew ? uImgRect.z : uPrevRect.z), 1.0);
  vec4 cellSample = img(center, log2(max(uCell.x * texPerPx, 1.0)));
  vec3 cellCol = cellSample.rgb;
  float level = clamp(luma(abs(cellCol - avg)) * 2.2 * uBrightness, 0.0, 1.0);

  float idx = floor(level * (uGlyphCount - 1.0) + 0.5);
  float tick = floor(uTime * uScrambleSpeed + hash(cell) * 7.0);
  if (hash(cell + tick * 0.137) < uScramble) idx = 1.0 + floor(hash(cell + tick * 1.31 + 9.0) * (uGlyphCount - 1.0));
  float shape = sin(b * 3.14159265);
  if (b > 0.0) {
    float fast = floor(uTime * 36.0 + hash(cell) * 3.0);
    if (hash(cell + fast * 0.71) < uFlicker) idx = 1.0 + floor(hash(cell + fast * 2.17) * (uGlyphCount - 1.0));
  }
  if (level < uThreshold && b <= 0.0 && cellSample.a > 0.0) idx = 0.0;
  if (noisy > 0.0) {
    float fast = floor(uTime * 30.0 + hash(cell + 2.0) * 5.0);
    if (hash(cell + fast * 0.53) < noisy) idx = 1.0 + floor(hash(cell + fast * 1.91) * (uGlyphCount - 1.0));
  }
  idx = clamp(idx, 0.0, uGlyphCount - 1.0);
  vec2 slot = vec2(mod(idx, uAtlasGrid.x), floor(idx / uAtlasGrid.x));
  float glyph = texture(uAtlas, (slot + local) / uAtlasGrid).a;

  vec3 bg = uBgColor;
  vec3 g = mix(uColor, cellCol * uBrightness, uColored);
  // Keep glyphs readable against the backdrop: push them away from its brightness.
  float gap = luma(g) - luma(bg);
  float need = 0.4 * uLegibility;
  if (abs(gap) < need) g = mix(g, vec3(luma(bg) > 0.5 ? 0.0 : 1.0), (need - abs(gap)) / max(need, 1e-4));
  g = mix(g, uColor * 1.4, uTint * shape);
  g *= 1.0 + uGlow * shape;

  vec3 under = img(px, 0.0).rgb;
  vec3 cipher = mix(mix(bg, under, uPassthrough), g, glyph);

  // Cells decode at scattered moments inside the band, with a colour split
  // that relaxes to the true image as they land.
  float ab = uAberration * shape;
  vec3 plain = vec3(img(px + vec2(ab, 0.0), 0.0).r, under.g, img(px - vec2(ab, 0.0), 0.0).b);
  float when = mix(0.5, hash(cell + 5.0) * 0.8 + 0.1, uScatter);
  float decoded = step(when, b);
  float alpha = 1.0 - smoothstep(0.85, 1.0, b);
  vec3 color = mix(cipher, plain, decoded);
  outColor = vec4(color * alpha, alpha);
}`;
  var ATLAS_CELL_H = 64;
  var MAX_TEXTURE_WIDTH = 1024;
  var BUFFER_STEP = 256;
  var BUFFER_SHRINK_AFTER_MS = 3e3;
  var TEXTURE_ATTEMPTS = 3;
  var TEXTURE_RETRY_MS = 400;
  function decryptBufferSize(need, current = 0) {
    return Math.max(current, Math.ceil(Math.max(1, need) / BUFFER_STEP) * BUFFER_STEP);
  }
  function decryptTextureSize(width, height) {
    const scale = Math.min(1, MAX_TEXTURE_WIDTH / Math.max(1, width));
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  }
  var DecryptRenderer = class {
    constructor() {
      this.offscreen = typeof OffscreenCanvas === "function" && typeof ImageBitmapRenderingContext === "function";
      this.canvas = this.offscreen ? new OffscreenCanvas(BUFFER_STEP, BUFFER_STEP) : document.createElement("canvas");
      this.canvas.width = BUFFER_STEP;
      this.canvas.height = BUFFER_STEP;
      this.need = { width: 1, height: 1 };
      this.oversizedSince = 0;
      const gl = this.canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
      if (!gl) throw new Error("WebGL2 unavailable");
      this.gl = gl;
      this.textures = /* @__PURE__ */ new Map();
      this.atlas = null;
      this.canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        this.lost = true;
      });
      this._program();
    }
    _program() {
      const { gl } = this;
      const compile = (type, src) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "shader failed");
        return shader;
      };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "link failed");
      this.program = program;
      this.uniforms = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const { name } = gl.getActiveUniform(program, i);
        this.uniforms[name] = gl.getUniformLocation(program, name);
      }
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }
    /**
     * Whether the image behind key is on the GPU yet. The first ask starts a
     * background decode, downscaled to MAX_TEXTURE_WIDTH; the upload happens
     * once it lands, so the frame that first sees an image never stalls.
     */
    textureReady(key, image) {
      const now = performance.now();
      let entry = this.textures.get(key);
      if (!entry) {
        entry = { texture: null, used: now, loading: false, failures: 0, retryAt: 0 };
        this.textures.set(key, entry);
      }
      entry.used = now;
      if (!entry.texture && !entry.loading && entry.failures < TEXTURE_ATTEMPTS && now >= entry.retryAt) {
        this._loadTexture(key, entry, decryptTextureSize(image.naturalWidth, image.naturalHeight));
      }
      return !!entry.texture;
    }
    /** Whether every attempt at the image behind key has failed, so no glyphs of it will come. */
    textureFailed(key) {
      return (this.textures.get(key)?.failures || 0) >= TEXTURE_ATTEMPTS;
    }
    _loadTexture(key, entry, size) {
      entry.loading = true;
      fetch(key, { cache: "force-cache" }).then((response) => {
        if (!response.ok) throw new Error(`decrypt texture ${response.status}`);
        return response.blob();
      }).then((blob) => createImageBitmap(blob, { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: "medium", premultiplyAlpha: "none" })).then((bitmap) => {
        entry.loading = false;
        try {
          if (!this.lost && this.textures.get(key) === entry) entry.texture = this._uploadTexture(bitmap);
        } finally {
          bitmap.close();
        }
      }).catch(() => {
        entry.loading = false;
        entry.failures += 1;
        entry.retryAt = performance.now() + TEXTURE_RETRY_MS * 2 ** entry.failures;
      });
    }
    _uploadTexture(source) {
      const { gl } = this;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    }
    _texture(key) {
      const entry = this.textures.get(key);
      if (entry) entry.used = performance.now();
      return entry?.texture || null;
    }
    /** Grow the shared buffer to fit; it only shrinks between frames, see endFrame. */
    _fitBuffer(width, height) {
      this.need.width = Math.max(this.need.width, width);
      this.need.height = Math.max(this.need.height, height);
      if (this.canvas.width >= width && this.canvas.height >= height) return;
      this.canvas.width = decryptBufferSize(width, this.canvas.width);
      this.canvas.height = decryptBufferSize(height, this.canvas.height);
    }
    beginFrame() {
      this.need = { width: 1, height: 1 };
    }
    /** Shrink the buffer once nothing has needed its size for a while. */
    endFrame(now) {
      const fits = { width: decryptBufferSize(this.need.width), height: decryptBufferSize(this.need.height) };
      if (fits.width >= this.canvas.width && fits.height >= this.canvas.height) {
        this.oversizedSince = 0;
        return;
      }
      this.oversizedSince ||= now;
      if (now - this.oversizedSince < BUFFER_SHRINK_AFTER_MS) return;
      this.canvas.width = fits.width;
      this.canvas.height = fits.height;
      this.oversizedSince = 0;
    }
    _atlasTexture(options) {
      if (this.atlas) return this.atlas;
      const { canvas, cols, rows, count } = buildDecryptAtlas(options);
      const { gl } = this;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.atlas = { texture, cols, rows, count };
      return this.atlas;
    }
    /**
     * Render one reveal width×height device px into the top-left of the shared
     * buffer and hand it to target: an ImageBitmapRenderingContext (the whole
     * buffer moves over, and the reveal clips it) or, as a fallback, a 2D
     * context sized width×height. Returns the buffer size the frame was drawn in.
     */
    render(target, width, height, { textureKey, imageRect, prev = null, morph = 1, morphWipe = false, dark = false, front, time, seed, pixelRatio }) {
      const options = DECRYPT_OPTIONS;
      if (this.lost) return null;
      const imageTexture = this._texture(textureKey);
      if (!imageTexture) return null;
      const { gl, uniforms: u } = this;
      this._fitBuffer(width, height);
      const bufferWidth = this.canvas.width;
      const bufferHeight = this.canvas.height;
      const atlas = this._atlasTexture(options);
      gl.viewport(0, bufferHeight - height, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
      const prevTexture = prev && morph < 1 ? this._texture(prev.key) : null;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, prevTexture || imageTexture);
      gl.uniform1i(u.uPrev, 2);
      gl.uniform1f(u.uMorph, prevTexture ? morph : 1);
      const prevRect = prevTexture ? prev.rect : imageRect;
      gl.uniform4f(u.uPrevRect, prevRect.x, prevRect.y, prevRect.width, prevRect.height);
      gl.uniform1f(u.uMorphGrain, options.morphGrain);
      gl.uniform1f(u.uMorphNoise, options.morphNoise);
      gl.uniform1i(u.uMorphWipe, morphWipe ? 1 : 0);
      gl.uniform1i(u.uImage, 0);
      gl.uniform1i(u.uAtlas, 1);
      gl.uniform2f(u.uRes, width, height);
      gl.uniform1f(u.uFlipY, bufferHeight);
      gl.uniform4f(u.uImgRect, imageRect.x, imageRect.y, imageRect.width, imageRect.height);
      const cellH = Math.max(3, options.cell * pixelRatio);
      gl.uniform2f(u.uCell, cellH * options.aspect, cellH);
      gl.uniform2f(u.uAtlasGrid, atlas.cols, atlas.rows);
      gl.uniform1f(u.uGlyphCount, atlas.count);
      gl.uniform1f(u.uFront, front);
      gl.uniform1f(u.uEdge, options.edge);
      gl.uniform1f(u.uJag, options.jag);
      gl.uniform1f(u.uScatter, options.scatter);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uSeed, seed);
      gl.uniform1f(u.uScramble, options.scramble);
      gl.uniform1f(u.uScrambleSpeed, options.scrambleSpeed);
      gl.uniform1f(u.uFlicker, options.flicker);
      gl.uniform1f(u.uGlow, options.glow);
      gl.uniform1f(u.uTint, options.tint);
      gl.uniform1f(u.uColored, options.colored);
      gl.uniform3f(u.uColor, ...hexToRgb(options.color));
      gl.uniform3f(u.uBgColor, ...hexToRgb(dark ? DECRYPT_BACKDROP.dark : DECRYPT_BACKDROP.light));
      gl.uniform1f(u.uPassthrough, options.passthrough);
      gl.uniform1f(u.uAberration, options.aberration * pixelRatio);
      gl.uniform1f(u.uBrightness, options.brightness);
      gl.uniform1f(u.uLegibility, options.legibility);
      gl.uniform1f(u.uThreshold, options.threshold);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.offscreen) {
        target.transferFromImageBitmap(this.canvas.transferToImageBitmap());
      } else {
        target.clearRect(0, 0, width, height);
        target.drawImage(this.canvas, 0, 0, width, height, 0, 0, width, height);
      }
      return { bufferWidth, bufferHeight };
    }
    /** Free textures no reveal has drawn for a while. */
    sweep(now = performance.now()) {
      for (const [key, entry] of this.textures) {
        if (now - entry.used > 4e3) {
          if (entry.texture) this.gl.deleteTexture(entry.texture);
          this.textures.delete(key);
        }
      }
    }
  };
  function buildDecryptAtlas(options = DECRYPT_OPTIONS) {
    const glyphs = orderGlyphsByInk(Array.from(new Set(DECRYPT_CHARSET)), options);
    const cols = Math.min(16, glyphs.length);
    const rows = Math.ceil(glyphs.length / cols);
    const cellW = Math.round(ATLAS_CELL_H * options.aspect);
    const canvas = document.createElement("canvas");
    canvas.width = cols * cellW;
    canvas.height = rows * ATLAS_CELL_H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = glyphFont(options);
    glyphs.forEach((glyph, i) => {
      ctx.fillText(glyph, (i % cols + 0.5) * cellW, (Math.floor(i / cols) + 0.54) * ATLAS_CELL_H);
    });
    return { canvas, cols, rows, count: glyphs.length };
  }
  function glyphFont(options) {
    return `${options.weight} ${Math.round(ATLAS_CELL_H * 0.78)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  }
  function orderGlyphsByInk(glyphs, options) {
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.font = glyphFont(options).replace(/\d+px/, `${Math.round(size * 0.78)}px`);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ink = (glyph) => {
      ctx.clearRect(0, 0, size, size);
      ctx.fillText(glyph, size / 2, size / 2);
      const data = ctx.getImageData(0, 0, size, size).data;
      let sum = 0;
      for (let i = 3; i < data.length; i += 4) sum += data[i];
      return sum;
    };
    const rest = glyphs.filter((glyph) => glyph !== " ").map((glyph) => ({ glyph, ink: ink(glyph) })).filter((entry) => entry.ink > 0);
    rest.sort((a, b) => a.ink - b.ink);
    return [" ", ...rest.map((entry) => entry.glyph)];
  }
  var shared = null;
  var failed = false;
  function decryptRenderer() {
    if (failed) return null;
    if (shared?.lost) shared = null;
    try {
      shared ||= new DecryptRenderer();
    } catch (error) {
      failed = true;
      console.warn("Decrypt reveal unavailable", error);
    }
    return shared;
  }
  var FRAME_BUDGET_MS = 6;
  var active = /* @__PURE__ */ new Set();
  var frame = 0;
  var lastSweep = 0;
  function runDecryptLoop(reveal) {
    active.add(reveal);
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function stopDecryptLoop(reveal) {
    active.delete(reveal);
  }
  function tick(now) {
    frame = 0;
    shared?.beginFrame();
    const budget = { left: FRAME_BUDGET_MS };
    const order = active.size > 1 ? [...active].sort((a, b) => a.drawnAt - b.drawnAt) : active;
    for (const reveal of order) reveal.drawFrame(now, budget);
    shared?.endFrame(now);
    if (shared && now - lastSweep > 2e3) {
      lastSweep = now;
      shared.sweep(now);
    }
    if (active.size) frame = requestAnimationFrame(tick);
  }

  // ../../diffui-linen/frontend/app/components/diffui-decrypt-reveal.js
  var MAX_PIXEL_RATIO = 2;
  var MAX_DIMENSION = 2048;
  var FADE_MS = 180;
  var HOLD_FRAME_MS = 1e3 / 30;
  var DiffuiDecryptReveal = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = `
      :host { position:absolute; inset:0; display:block; pointer-events:none; z-index:4; border-radius:inherit; overflow:hidden; transition:opacity ${FADE_MS}ms ease; }
      :host([hidden]) { display:none; }
      :host([data-aside]) { opacity:0; }
      canvas { position:absolute; left:0; top:0; display:block; opacity:0; transition:opacity var(--decrypt-fade, ${FADE_MS}ms) ease; }
      .waiting[hidden] { display:none; }
      .waiting { position:absolute; inset:0; display:grid; place-items:center; font:12px sans-serif; background:${DECRYPT_BACKDROP.light}; color:rgba(26, 28, 30, 0.58); }
      .waiting[data-tone="dark"] { background:${DECRYPT_BACKDROP.dark}; color:rgba(255, 255, 255, 0.48); }
    `;
      this.canvas = document.createElement("canvas");
      this.waiting = document.createElement("diffui-generating-field");
      this.waiting.className = "waiting";
      this.waiting.textContent = "Generating...";
      this.shadowRoot.append(style, this.waiting, this.canvas);
      this.ctx = null;
      this.state = "hold";
      this.start = 0;
      this.seed = Math.random();
      this.painted = false;
      this.shown = null;
      this.dormant = false;
      this.drawnAt = 0;
      this._settled = false;
    }
    connectedCallback() {
      const renderer = decryptRenderer();
      if (!renderer) {
        this.remove();
        return;
      }
      this.ctx ||= this.canvas.getContext(renderer.offscreen ? "bitmaprenderer" : "2d");
      this._syncTone();
      if (this.dormant) return;
      queueMicrotask(() => this._syncWaiting());
      if (typeof IntersectionObserver === "function") {
        this._inView = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry.isIntersecting) this._run();
          else this._park(entry.boundingClientRect.width === 0 && entry.boundingClientRect.height === 0);
        }, { rootMargin: "64px" });
        this._inView.observe(this);
      }
      if (typeof ResizeObserver === "function") {
        this._resized = new ResizeObserver(() => this._redrawIfResized());
        this._resized.observe(this);
      }
      this._run();
    }
    disconnectedCallback() {
      clearTimeout(this._waitingTimer);
      this._unobserve();
      this._stop();
    }
    _run() {
      this._running = true;
      runDecryptLoop(this);
    }
    _stop() {
      this._running = false;
      stopDecryptLoop(this);
    }
    _unobserve() {
      this._inView?.disconnect();
      this._resized?.disconnect();
      this._inView = this._resized = null;
    }
    /**
     * Whatever resizes the frame (a section's height tween, a zoom) may run
     * after this frame's draw. Draw again at the new size before the browser
     * paints, or the image shows along the edge the glyphs have not reached.
     */
    _redrawIfResized() {
      if (!this._running || !this.painted) return;
      const box = this.getBoundingClientRect();
      if (Math.abs(box.width - this._boxWidth) < 0.5 && Math.abs(box.height - this._boxHeight) < 0.5) return;
      this._settled = false;
      this.drawFrame(this.drawnAt);
    }
    /** True while the cover is up but its glyphs have not been drawn yet. */
    get pending() {
      return !this.dormant && !this.painted;
    }
    /** Show the full cipher and keep it scrambling until reveal(). */
    hold() {
      if (this.state === "reveal") return;
      this.state = "hold";
      if (this.waiting.hidden && !this.painted && !this._pictureStays()) this.waiting.hidden = false;
    }
    /** Start the wipe now, or as soon as the frame has a decoded image to show. */
    reveal() {
      if (this.dormant || !this.painted && this.waiting.hidden) {
        this._finish();
        return;
      }
      if (this.state === "reveal") return;
      this.state = "reveal";
      this.start = 0;
    }
    /**
     * Whether what is under the cover can stay in view until the glyphs are up:
     * a finished picture the cipher is being laid over, as when an image is
     * being edited. Not a blurred preview or a section still to be cropped, and
     * not an image waiting to be wiped in, which nobody has seen yet.
     */
    _pictureStays() {
      const frame2 = this.parentElement;
      if (this.state !== "hold" || !frame2) return false;
      const { partial, partialReveal, sectionPending } = frame2.dataset;
      return partial !== "true" && !partialReveal && sectionPending !== "true" && this._source().final;
    }
    /** Before its first glyphs the cover shows the waiting field, unless the picture under it stays. */
    _syncWaiting() {
      if (this.painted || this.dormant) return;
      const hide = this._pictureStays();
      if (this.waiting.hidden !== hide) this.waiting.hidden = hide;
    }
    _clear() {
      if (!this.ctx) return;
      if (typeof this.ctx.transferFromImageBitmap === "function") this.ctx.transferFromImageBitmap(null);
      else this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    /** The cover comes off. It is gone by the time anyone hears about it. */
    _finish() {
      this.remove();
      this.dispatchEvent(new CustomEvent("decrypt-stage", { detail: { stage: "wipe-complete" } }));
      this.dispatchEvent(new CustomEvent("decrypt-done"));
    }
    /**
     * Glyphs cannot be drawn (WebGL is gone, or the image will not load as a
     * texture). Leave the frame showing its own image, as it does where the
     * effect is unsupported, rather than a cover that never changes.
     */
    _stepAside() {
      if (this.state === "reveal") {
        this._finish();
        return;
      }
      this.dormant = true;
      this.painted = false;
      this._unobserve();
      this._stop();
      this.dataset.aside = "true";
      clearTimeout(this._waitingTimer);
      this._waitingTimer = setTimeout(() => {
        this.hidden = true;
        this._clear();
      }, FADE_MS + 40);
      this.dispatchEvent(new CustomEvent("decrypt-stage", { detail: { stage: "unavailable" } }));
    }
    /** Out of view: stop drawing until the reveal is back. */
    _park(boxHidden) {
      this._stop();
      this._settled = false;
      if (!this.painted) return;
      if (boxHidden) {
        this.painted = false;
        clearTimeout(this._waitingTimer);
        this.canvas.style.opacity = "0";
        this._clear();
        this._syncWaiting();
        return;
      }
      this.canvas.style.width = `${this._spanX * 100}%`;
      this.canvas.style.height = `${this._spanY * 100}%`;
      this._cssWidth = this._cssHeight = 0;
    }
    // The backdrop follows the canvas theme, which itself follows the system
    // unless the app is set otherwise.
    _dark() {
      const theme = this.getRootNode()?.host?.getAttribute?.("data-theme");
      if (theme === "dark" || theme === "light") return theme === "dark";
      return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    }
    _syncTone() {
      const tone = this._dark() ? "dark" : "light";
      if (this.waiting.dataset.tone !== tone) this.waiting.dataset.tone = tone;
      return tone === "dark";
    }
    /**
     * The frame's image to draw as glyphs: its final once that has loaded, else
     * its partial. While neither is loaded (a newer partial or the final is on
     * its way) the element is still what the glyphs are framed by.
     */
    _source() {
      const frame2 = this.parentElement;
      const final = frame2?.querySelector(".stackFrameFinal");
      const partial = frame2?.querySelector(".stackFramePartial");
      const loaded = (image) => !!image && image.complete && image.naturalWidth > 0;
      if (loaded(final) && final.getAttribute("src")) return { image: final, final: true, loaded: true, broken: false };
      if (loaded(partial)) return { image: partial, final: false, loaded: true, broken: false };
      const broken = !!final?.getAttribute("src") && final.complete && final.naturalWidth === 0;
      return { image: partial || final || null, final: false, loaded: false, broken };
    }
    /**
     * Draw this frame's glyphs. budget, from the shared loop, is the drawing
     * time the frame has left: a reveal that already has glyphs up skips the
     * frame once it is spent.
     */
    drawFrame(now, budget = null) {
      if (!this.isConnected || !this.ctx || this.dormant) return;
      const beat = Math.floor(now / HOLD_FRAME_MS + this.seed);
      if (this.state === "hold" && this.painted) {
        if (this._settled && beat === this._beat) return;
        if (budget && budget.left <= 0) return;
      }
      const renderer = decryptRenderer();
      if (!renderer) {
        this._stepAside();
        return;
      }
      const box = this.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      const dark = this._syncTone();
      const source = this._source();
      let shown = this.shown;
      let finalUp = false;
      if (source.loaded) {
        const image2 = source.image;
        const key = image2.currentSrc || image2.src;
        if (renderer.textureReady(key, image2)) {
          shown = { key, naturalWidth: image2.naturalWidth, naturalHeight: image2.naturalHeight, final: source.final };
          finalUp = source.final;
        } else if (renderer.textureFailed(key)) {
          if (!shown) {
            this._stepAside();
            return;
          }
          if (source.final) {
            shown = { ...shown, final: true };
            finalUp = true;
          }
        }
      } else if (source.broken && this.state === "reveal") {
        this._finish();
        return;
      }
      if (!shown) return;
      this.shown = shown;
      const final = shown.final;
      const options = DECRYPT_OPTIONS;
      let front = -1;
      if (this.state === "reveal" && (finalUp || this.start)) {
        if (!this.start) this.start = now;
        const t = (now - this.start) / Math.max(100, options.duration);
        const jagRoom = options.jag * 0.07;
        front = -jagRoom + decryptEase(t) * (1 + options.edge + jagRoom * 2);
        if (t >= 1) {
          this._finish();
          return;
        }
      }
      if (this.painted && budget && budget.left <= 0) return;
      const began = budget ? performance.now() : 0;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        MAX_PIXEL_RATIO,
        MAX_DIMENSION / Math.max(box.width, box.height)
      );
      const width = Math.max(1, Math.ceil(box.width * ratio - 0.01));
      const height = Math.max(1, Math.ceil(box.height * ratio - 0.01));
      const image = source.image;
      const imageBox = image ? image.getBoundingClientRect() : box;
      const fit = image ? getComputedStyle(image).objectFit : "cover";
      const content = fitContentRect(
        { x: imageBox.left - box.left, y: imageBox.top - box.top, width: imageBox.width, height: imageBox.height },
        shown.naturalWidth,
        shown.naturalHeight,
        fit
      );
      const unit = box.width;
      const next = { key: shown.key, rect: { x: content.x / unit, y: content.y / unit, width: content.width / unit, height: content.height / unit } };
      const settled = final && this.parentElement?.dataset.sectionPending !== "true";
      let morph = 1;
      if (this.morphStart) {
        morph = (now - this.morphStart) / Math.max(1, this.morphDuration);
        if (morph >= 1) this.morphStart = 0;
      }
      if (decryptSourceChanged(this.last, next, !!this.morphStart && !(settled && !this.morphFinal))) {
        const duration = settled ? options.finalMorph : options.morph;
        if (duration > 0) {
          this.prev = this.morphStart ? this.prev : this.last;
          this.morphStart = now;
          this.morphDuration = duration;
          this.morphFinal = settled;
          morph = 0;
        }
      }
      this.last = next;
      const toPx = (rect) => ({ x: rect.x * unit * ratio, y: rect.y * unit * ratio, width: rect.width * unit * ratio, height: rect.height * unit * ratio });
      if (!renderer.offscreen && (this.canvas.width !== width || this.canvas.height !== height)) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
      const drawn = renderer.render(this.ctx, width, height, {
        textureKey: shown.key,
        prev: this.morphStart && this.prev ? { key: this.prev.key, rect: toPx(this.prev.rect) } : null,
        morph,
        dark,
        morphWipe: this.morphFinal,
        imageRect: toPx(next.rect),
        front,
        time: now / 1e3,
        seed: this.seed,
        pixelRatio: ratio
      });
      if (budget) budget.left -= performance.now() - began;
      if (!drawn) return;
      this.drawnAt = now;
      this._beat = beat;
      this._settled = front === -1 && !this.morphStart;
      this._boxWidth = box.width;
      this._boxHeight = box.height;
      const local = (this.offsetWidth || box.width) / box.width;
      const cssWidth = renderer.offscreen ? drawn.bufferWidth / ratio * local : this.offsetWidth;
      const cssHeight = renderer.offscreen ? drawn.bufferHeight / ratio * local : this.offsetHeight;
      if (this._cssWidth !== cssWidth || this._cssHeight !== cssHeight) {
        this._cssWidth = cssWidth;
        this._cssHeight = cssHeight;
        this.canvas.style.width = `${cssWidth}px`;
        this.canvas.style.height = `${cssHeight}px`;
      }
      this._spanX = renderer.offscreen ? drawn.bufferWidth / width : 1;
      this._spanY = renderer.offscreen ? drawn.bufferHeight / height : 1;
      if (!this.painted) {
        this.painted = true;
        this.canvas.style.opacity = "1";
        clearTimeout(this._waitingTimer);
        this._waitingTimer = setTimeout(() => {
          this.waiting.hidden = true;
        }, FADE_MS + 40);
      }
      const stage = !final ? "partial-painted" : settled ? "cropped-final-painted" : "uncropped-final-painted";
      if (this._lastStage !== stage) {
        this._lastStage = stage;
        this.dispatchEvent(new CustomEvent("decrypt-stage", { detail: { stage } }));
      }
    }
  };
  if (!customElements.get("diffui-decrypt-reveal")) customElements.define("diffui-decrypt-reveal", DiffuiDecryptReveal);

  // ../../diffui-linen/frontend/landing/components/visible-activity.js
  var VisibleActivity = class {
    constructor(host, onVisible = () => {
    }, target = host) {
      this.host = host;
      this.target = target;
      this.onVisible = onVisible;
      this.active = false;
      this._elapsed = 0;
      this._jobs = /* @__PURE__ */ new Set();
      this._visibilityChanged = () => this._sync();
      if (host.shadowRoot) {
        const style = document.createElement("style");
        style.textContent = ":host([data-activity-paused]) *, :host([data-activity-paused]) *::before, :host([data-activity-paused]) *::after { animation-play-state: paused !important; }";
        host.shadowRoot.appendChild(style);
      }
    }
    connect() {
      if (this._observer) return;
      this.host.toggleAttribute("data-activity-paused", true);
      this._intersecting = false;
      this._observer = new IntersectionObserver(([entry]) => {
        this._intersecting = entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0;
        this._sync();
      });
      this._observer.observe(this.target);
      document.addEventListener("visibilitychange", this._visibilityChanged);
    }
    /** Re-check visibility now. Call after the target's size or position was
     *  changed by script: a target that first reported a zero-area intersection
     *  can grow into view without the observer firing again. */
    refresh() {
      if (!this._observer) return;
      this._observer.unobserve(this.target);
      this._observer.observe(this.target);
    }
    disconnect() {
      this._observer?.disconnect();
      this._observer = null;
      this._intersecting = false;
      document.removeEventListener("visibilitychange", this._visibilityChanged);
      this._sync();
    }
    now() {
      return this._elapsed + (this.active ? performance.now() - this._startedAt : 0);
    }
    _sync() {
      const active2 = this.host.isConnected && this._intersecting && !document.hidden;
      if (active2 === this.active) return;
      this._elapsed = this.now();
      this.active = active2;
      this.host.toggleAttribute("data-activity-paused", !active2);
      if (active2) this._startedAt = performance.now();
      for (const job of this._jobs) {
        if (active2) this._schedule(job);
        else this._cancel(job);
      }
      if (active2) this.onVisible();
    }
    setTimeout(callback, delay = 0) {
      const job = { callback, due: this.now() + delay, frame: false, id: null };
      this._jobs.add(job);
      this._schedule(job);
      return job;
    }
    clearTimeout(job) {
      if (!job) return;
      this._cancel(job);
      this._jobs.delete(job);
    }
    wait(delay) {
      return new Promise((resolve) => this.setTimeout(resolve, delay));
    }
    requestAnimationFrame(callback) {
      const job = { callback, frame: true, id: null };
      this._jobs.add(job);
      this._schedule(job);
      return job;
    }
    _cancel(job) {
      if (job.id === null) return;
      if (job.frame) cancelAnimationFrame(job.id);
      else clearTimeout(job.id);
      job.id = null;
    }
    _schedule(job) {
      if (!this.active || job.id !== null) return;
      const run = () => {
        job.id = null;
        if (!this.active) return;
        this._jobs.delete(job);
        job.callback(this.now());
      };
      job.id = job.frame ? requestAnimationFrame(run) : setTimeout(run, Math.max(0, job.due - this.now()));
    }
  };

  // ../../diffui-linen/frontend/landing/components/diffui-landing-canvas-image-stack.js
  var SWITCH_MS = 220;
  var template = document.createElement("template");
  template.innerHTML = `
  <style>
    :host {
      display: block;
      width: 100%;
      flex: 0 0 auto;
      pointer-events: none;
      --stack-plane: #11151a;
      --stack-rim: rgba(255, 255, 255, 0.22);
      --stack-shadow: 0 10px 20px rgba(0, 0, 0, 0.24);
      --canvas-bg: #0d1014;
      --canvas-text-faint: rgba(255, 255, 255, 0.48);
    }

    :host([data-theme="light"]) {
      --stack-plane: #f2efe9;
      --stack-rim: rgba(26, 28, 30, 0.26);
      --stack-shadow: 0 10px 20px rgba(26, 28, 30, 0.14);
      --canvas-bg: #f2efe9;
      --canvas-text-faint: rgba(26, 28, 30, 0.58);
    }

    .wrap {
      position: absolute;
      inset: 0;
    }

    .nodeStack {
      position: absolute;
      inset: 0;
      overflow: hidden;
      border-radius: var(--radius-sm, 4px);
      box-shadow: var(--stack-shadow);
    }

    .nodeStack[hidden] {
      display: none;
    }

    :host([data-comparison="true"]) .wrap {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    :host([data-comparison="true"]) .nodeStack {
      position: relative;
      inset: auto;
      width: min(100%, 356px);
      aspect-ratio: 16 / 9;
    }

    .stackFrame {
      position: absolute;
      inset: 0;
      border-radius: var(--radius-sm, 4px);
      background: var(--stack-plane);
      box-sizing: border-box;
      pointer-events: none;
      transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease;
    }

    .stackFrame::after {
      content: "";
      position: absolute;
      inset: 0;
      border: 1px solid var(--stack-rim);
      border-radius: inherit;
      pointer-events: none;
      z-index: 5;
    }

    .stackFrameMedia {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      overflow: hidden;
    }

    .stackFrameLayer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      object-position: top center;
    }

    .stackFrameFinal:not([src]),
    .stackFrame[data-final-ready="true"] .stackFramePartial {
      visibility: hidden;
    }

    .stackFrameFinal {
      z-index: 2;
    }

    /* Carousel positions, as in the editor: 0 is the shown option, -1 / 1 sit
       one width off to the left / right, "enter" fades a first image in. */
    .stackFrame[data-layer="0"] {
      z-index: 2;
      transform: translateX(0);
    }

    .stackFrame[data-layer="-1"] {
      z-index: 1;
      transform: translateX(-100%);
    }

    .stackFrame[data-layer="1"] {
      z-index: 1;
      transform: translateX(100%);
    }

    .stackFrame[data-layer="enter"] {
      z-index: 2;
      opacity: 0;
    }

    .stackFrame[data-layer="hidden"] {
      z-index: 0;
      opacity: 0;
      transition: none;
    }
  </style>
  <div class="wrap">
    <div class="nodeStack" id="stack"></div>
  </div>
`;
  var DiffuiLandingCanvasImageStack = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template.content.cloneNode(true));
      this._stack = this.shadowRoot.getElementById("stack");
      this._images = [];
      this._slots = [];
      this._activeIndex = 0;
      this._dock = null;
      this._comparisonFrame = null;
      this._activity = new VisibleActivity(this, void 0, this.shadowRoot.querySelector(".wrap"));
    }
    connectedCallback() {
      this._activity.connect();
    }
    disconnectedCallback() {
      this._activity.disconnect();
    }
    _isComparisonMode() {
      return this.hasAttribute("data-comparison");
    }
    set images(urls) {
      if (!Array.isArray(urls)) return;
      if (urls.length === this._images.length && urls.every((url, index) => url === this._images[index])) return;
      this._images = urls.slice();
      this.reset();
    }
    get images() {
      return this._images.slice();
    }
    /** The options as the dock shows them: what each one has to show, and its state. */
    get options() {
      return this._slots.map((slot) => ({
        status: slot.status,
        url: slot.status === "ready" ? slot.url : slot.partialUrl || ""
      }));
    }
    get activeIndex() {
      return this._activeIndex;
    }
    get slotCount() {
      return this._slots.length;
    }
    /** Width over height of the shown design, for sizing dock thumbnails. */
    get aspect() {
      const rect = this._stack?.getBoundingClientRect();
      return rect && rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
    }
    /** The dock that currently shows this stack's thumbnails, set by the dock. */
    set dock(dock) {
      this._dock = dock || null;
    }
    get dock() {
      return this._dock;
    }
    getDotElement(index) {
      return this._dock?.thumb(index) || null;
    }
    reset() {
      this._slots = [];
      this._activeIndex = 0;
      this._comparisonFrame = null;
      this._stack?.replaceChildren();
      if (this._stack) this._stack.hidden = false;
      this._emit("slots");
    }
    /** Comparison-section loop: one new design decodes over the last. */
    reveal(index) {
      if (!Number.isFinite(index) || index < 0 || index >= this._images.length || !this._stack) return;
      const url = this._images[index];
      if (!url) return;
      const previous = this._comparisonFrame;
      const frame2 = this._createFrame(index);
      frame2.dataset.layer = "0";
      this._stack.appendChild(frame2);
      this._comparisonFrame = frame2;
      const finalImg = frame2.querySelector(".stackFrameFinal");
      const settle = () => {
        frame2.dataset.finalReady = "true";
        for (const old of this._stack.querySelectorAll(".stackFrame")) {
          if (old !== frame2 && old !== previous) old.remove();
        }
      };
      finalImg.addEventListener("load", settle, { once: true });
      finalImg.src = url;
      const reveal = this._decryptFor(frame2);
      reveal?.addEventListener("decrypt-done", () => {
        if (previous?.isConnected && this._comparisonFrame !== previous) previous.remove();
      }, { once: true });
      reveal?.reveal();
    }
    startGeneration(count, imageUrls = []) {
      if (!this._stack) return;
      this._stack.replaceChildren();
      this._stack.hidden = true;
      this._slots = Array.from({ length: count }, (_, index) => ({
        index,
        url: imageUrls[index] || "",
        partialUrl: "",
        status: "loading",
        armed: true,
        frame: null
      }));
      this._activeIndex = 0;
      this._emit("slots");
    }
    /** Options that already exist (an opened file): shown plainly, no decode. */
    showReady(urls, activeIndex = 0) {
      this.startGeneration(urls.length, urls);
      this._activeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, urls.length - 1));
      this._slots.forEach((slot) => {
        slot.armed = false;
        this.revealFinal(slot.index, slot.url);
        slot.frame.dataset.layer = slot.index === this._activeIndex ? "0" : "hidden";
      });
      this._emit("active", this._activeIndex);
    }
    revealPartial(index, url) {
      const slot = this._slots[index];
      if (!slot || !url) return;
      slot.partialUrl = url;
      if (slot.status === "loading") slot.status = "partial";
      const frame2 = this._ensureFrame(slot);
      const partialImg = frame2.querySelector(".stackFramePartial");
      if (partialImg.getAttribute("src") !== url) partialImg.src = url;
      this._syncDecrypt(slot);
      this._emit("slot", index);
    }
    revealFinal(index, url) {
      const slot = this._slots[index];
      if (!slot || !url) return;
      slot.url = url;
      slot.status = "ready";
      const frame2 = this._ensureFrame(slot);
      const finalImg = frame2.querySelector(".stackFrameFinal");
      const ready = () => {
        frame2.dataset.finalReady = "true";
      };
      if (finalImg.getAttribute("src") !== url) {
        finalImg.addEventListener("load", ready, { once: true });
        finalImg.src = url;
      } else if (finalImg.complete) {
        ready();
      }
      this._syncDecrypt(slot);
      this._emit("slot", index);
    }
    /** Show option `index`, sliding it in from the side it sits on. */
    selectIndex(index, { direction } = {}) {
      if (!Number.isFinite(index) || index < 0 || index >= this._slots.length) return;
      const next = this._slots[index];
      if (!next?.frame) return;
      const prevIndex = this._activeIndex;
      if (prevIndex === index) return;
      const prev = this._slots[prevIndex];
      const dir = direction === 1 || direction === -1 ? direction : index > prevIndex ? 1 : -1;
      this._activeIndex = index;
      if (prev?.frame) {
        this._syncDecrypt(prev);
        prev.frame.dataset.layer = dir > 0 ? "-1" : "1";
        const leaving = prev.frame;
        this._activity.setTimeout(() => {
          if (leaving.dataset.layer !== "0") leaving.dataset.layer = "hidden";
        }, SWITCH_MS);
      }
      const frame2 = next.frame;
      frame2.style.transition = "none";
      frame2.dataset.layer = dir > 0 ? "1" : "-1";
      void frame2.offsetWidth;
      frame2.style.removeProperty("transition");
      frame2.dataset.layer = "0";
      this._syncDecrypt(next);
      this._emit("active", index);
    }
    _emit(type, index = -1) {
      this.dispatchEvent(new CustomEvent("stack-change", { detail: { type, index }, bubbles: true, composed: true }));
    }
    _ensureFrame(slot) {
      if (slot.frame) return slot.frame;
      const frame2 = this._createFrame(slot.index);
      slot.frame = frame2;
      this._stack.hidden = false;
      this._stack.appendChild(frame2);
      if (slot.index === this._activeIndex) {
        frame2.dataset.layer = "enter";
        this._activity.requestAnimationFrame(() => {
          this._activity.requestAnimationFrame(() => {
            if (frame2.isConnected && slot.index === this._activeIndex) frame2.dataset.layer = "0";
          });
        });
      } else {
        frame2.dataset.layer = "hidden";
      }
      return frame2;
    }
    _createFrame(index) {
      const frame2 = document.createElement("div");
      frame2.className = "stackFrame";
      frame2.dataset.slotIndex = String(index);
      const media = document.createElement("div");
      media.className = "stackFrameMedia";
      const partialImg = document.createElement("img");
      partialImg.className = "stackFrameLayer stackFramePartial";
      partialImg.alt = "";
      partialImg.decoding = "async";
      partialImg.setAttribute("aria-hidden", "true");
      const finalImg = document.createElement("img");
      finalImg.className = "stackFrameLayer stackFrameFinal";
      finalImg.alt = "";
      finalImg.decoding = "async";
      media.append(partialImg, finalImg);
      frame2.append(media);
      return frame2;
    }
    _decryptFor(frame2, create = true) {
      let reveal = frame2.querySelector(":scope > diffui-decrypt-reveal");
      if (!reveal && create) {
        reveal = document.createElement("diffui-decrypt-reveal");
        frame2.appendChild(reveal);
      }
      return reveal;
    }
    /**
     * As in the editor: only the shown option decodes. While it generates it
     * holds as glyphs over its partial; its final wipes in once. An option that
     * finishes out of sight just shows its image when picked later.
     */
    _syncDecrypt(slot) {
      const frame2 = slot.frame;
      if (!frame2) return;
      const shown = slot.index === this._activeIndex;
      if (!shown) {
        this._decryptFor(frame2, false)?.remove();
        if (slot.status === "ready") slot.armed = false;
        return;
      }
      if (!slot.armed) return;
      if (slot.status === "partial") {
        this._decryptFor(frame2)?.hold();
        return;
      }
      if (slot.status === "ready") {
        slot.armed = false;
        this._decryptFor(frame2)?.reveal();
      }
    }
  };
  if (!customElements.get("diffui-landing-canvas-image-stack")) {
    customElements.define("diffui-landing-canvas-image-stack", DiffuiLandingCanvasImageStack);
  }

  // ../../diffui-linen/frontend/landing/components/diffui-landing-canvas-prompt-node.js
  var template2 = document.createElement("template");
  template2.innerHTML = `
  <style>
    :host {
      display: block;
      position: absolute;
      top: 0;
      left: 0;
      will-change: transform;
      --node-stage-width: 280px;
      --node-stage-height: 158px;
      --node-header-height: 28px;
      --node-input-gap: 8px;
      --node-output-gap: 8px;
      pointer-events: none;
    }

    .promptBox {
      position: relative;
      display: grid;
      grid-template-columns: var(--node-stage-width, 1fr);
      grid-template-rows: var(--node-stage-height, 1fr);
      box-sizing: border-box;
    }

    .promptBox[data-selected="true"] .nodeHeader {
      border-color: rgba(255,255,255,0.22);
      background: linear-gradient(90deg, rgba(255, 106, 0, 0.20) 0%, rgba(255, 204, 0, 0.20) 100%) var(--bg, #0b0d10);
      box-shadow: 1px 1px 0 0 rgba(255, 106, 0, 0.30), 0 4px 4px 0 rgba(0, 0, 0, 0.25);
    }

    .nodeHeader {
      position: absolute;
      left: 0;
      bottom: calc(100% + 6px);
      display: flex;
      align-items: center;
      min-width: 0;
      width: var(--node-stage-width, 100%);
      height: var(--node-header-height, 16px);
      border: 1px solid transparent;
      border-radius: var(--radius-sm, 4px) var(--radius-sm, 4px) 0 0;
      background: transparent;
      box-sizing: border-box;
      transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
    }

    .nodeTitle {
      flex: 1;
      min-width: 0;
      text-overflow: ellipsis;
      white-space: nowrap;
      padding: 0 14px;
      color: rgba(255,255,255,0.86);
      font-size: 13px;
      line-height: 1;
      font-family: var(--font, system-ui, sans-serif);
    }

    :host([data-theme="light"]) .nodeTitle {
      color: #1a1c1e;
    }

    /* The editor's selected-node actions: delete, duplicate, more. */
    .nodeHeaderActions {
      display: none;
      align-items: center;
      gap: 2px;
      padding-right: 4px;
      color: rgba(255,255,255,0.72);
    }

    :host([data-theme="light"]) .nodeHeaderActions {
      color: rgba(26,28,30,0.72);
    }

    .promptBox[data-selected="true"] .nodeHeaderActions {
      display: flex;
    }

    .nodeHeaderActions span {
      width: 22px;
      height: 22px;
      display: inline-grid;
      place-items: center;
    }

    .nodeHeaderActions svg {
      width: 14px;
      height: 14px;
    }

    /* A section hangs under the design it continues: no header of its own,
       and gold rails down its sides while it is selected. */
    .promptBox[data-section="true"] .nodeHeader {
      display: none;
    }

    .promptBox[data-section="true"][data-selected="true"] .nodeStage::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: -3px;
      right: -3px;
      border-left: 2px solid #d4a640;
      border-right: 2px solid #d4a640;
      pointer-events: none;
      z-index: 9;
    }

    :host([data-theme="light"]) .promptBox[data-section="true"][data-selected="true"] .nodeStage::after {
      border-color: #b1852f;
    }

    /* The editor's add-section pill: hangs under the last section of a design. */
    .sectionHandle {
      position: absolute;
      left: 50%;
      top: calc(100% + 8px);
      display: none;
      transform: translateX(-50%);
      z-index: 12;
    }

    .promptBox[data-section-handle="true"] .sectionHandle {
      display: block;
    }

    .sectionHandleButton {
      width: 60px;
      height: 11px;
      display: grid;
      place-items: center;
      border: 1px solid rgba(255,255,255,0.22);
      border-radius: 999px;
      background: rgba(7,9,12,0.78);
      color: rgba(255,255,255,0.72);
      box-sizing: border-box;
      transition: border-color 160ms ease, background 160ms ease, color 160ms ease;
    }

    :host([data-theme="light"]) .sectionHandleButton {
      border-color: rgba(0,0,0,0.12);
      background: #eceef1;
      color: rgba(80,85,95,0.7);
    }

    .sectionHandleButton svg {
      width: 7px;
      height: 7px;
    }

    .sectionHandleLabel {
      position: absolute;
      top: 17px;
      left: 50%;
      transform: translateX(-50%);
      white-space: nowrap;
      color: rgba(255,255,255,0.62);
      font: 12px/1.3 var(--font, system-ui, sans-serif);
      opacity: 0;
      transition: opacity 120ms ease;
    }

    :host([data-theme="light"]) .sectionHandleLabel {
      color: rgba(26,28,30,0.62);
    }

    .promptBox[data-section-handle-hot="true"] .sectionHandleButton {
      border-color: #d4a640;
      background: #d4a640;
      color: #1a1c1e;
    }

    .promptBox[data-section-handle-hot="true"] .sectionHandleLabel {
      opacity: 1;
    }

    .promptEditor:has(.promptSuggestions[data-visible="true"]) textarea {
      bottom: 70px;
    }

    .promptSuggestions {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: 38px;
      display: none;
      justify-content: center;
      flex-wrap: wrap;
      gap: 6px;
      pointer-events: none;
    }

    .promptSuggestions[data-visible="true"] {
      display: flex;
    }

    .promptSuggestion {
      padding: 4px 9px;
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 999px;
      color: rgba(255,255,255,0.62);
      font-size: 11px;
      line-height: 1.2;
      white-space: nowrap;
      transition: border-color 160ms ease, color 160ms ease, background 160ms ease;
    }

    :host([data-theme="light"]) .promptSuggestion {
      border-color: rgba(26,28,30,0.14);
      color: rgba(26,28,30,0.62);
    }

    .promptSuggestion[data-active="true"] {
      border-color: #d4a640;
      color: #d4a640;
      background: rgba(212,166,64,0.1);
    }

    :host([data-theme="light"]) .promptSuggestion[data-active="true"] {
      border-color: #b1852f;
      color: #8a6526;
      background: rgba(177,133,47,0.1);
    }

    :host([data-theme="light"]) .promptBox[data-selected="true"] .nodeHeader {
      border-color: rgba(173, 120, 0, 0.40);
      background: linear-gradient(90deg, rgba(204, 154, 19, 0.55) 0%, rgba(232, 197, 107, 0.49) 100%) var(--bg, #f8f6f2);
      box-shadow: 1px 1px 0 0 rgba(255, 189, 240, 0.47), 0 4px 4px 0 rgb(82 56 0 / 19%);
    }

    :host([data-theme="light"]) .promptBox[data-selected="true"] .nodeTitle {
      color: #1a1c1e;
      text-shadow: -1px -1px 0 rgba(255, 255, 255, 0.25);
    }

    .nodeInput {
      position: absolute;
      top: 0;
      right: calc(100% + var(--node-input-gap, 0px));
      height: var(--node-stage-height, 100%);
      width: var(--node-input-width, 0px);
      border: 1px solid transparent;
      border-radius: var(--radius-sm, 4px) 0 0 var(--radius-sm, 4px);
      background: transparent;
      box-sizing: border-box;
      opacity: 0;
      transition: opacity 160ms ease;
    }

    .promptBox[data-input-visible="true"] .nodeInput {
      opacity: 1;
      width: 11px;
    }

    .nodeInputHandle,
    .nodeOutputHandle {
      position: absolute;
      display: grid;
      place-items: center;
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(7,9,12,0.78);
      color: rgba(255,255,255,0.72);
      box-sizing: border-box;
      opacity: 0;
      transition: opacity 120ms ease, border-color 160ms ease, background 160ms ease;
    }

    .nodeInputHandle {
      left: -8px;
      top: 50%;
      width: 11px;
      height: 60px;
      border-radius: 999px;
      transform: translateY(-50%);
    }

    .nodeOutput {
      position: absolute;
      top: 0;
      left: 100%;
      height: var(--node-stage-height, 100%);
      width: 0;
    }

    .nodeOutputHandle {
      position: absolute;
      left: var(--node-output-gap, 8px);
      top: 50%;
      width: 11px;
      height: 60px;
      border-radius: 999px;
      transform: translateY(-50%);
    }

    .promptBox[data-input-visible="true"] .nodeInputHandle,
    .promptBox[data-output-visible="true"] .nodeOutputHandle {
      opacity: 1;
    }

    .nodeInputHandle svg,
    .nodeOutputHandle svg {
      width: 5px;
      height: 7px;
      transform: translateX(1px);
    }

    .nodeInputHandle path,
    .nodeOutputHandle path {
      stroke: currentColor;
    }

    :host([data-theme="light"]) .nodeInputHandle,
    :host([data-theme="light"]) .nodeOutputHandle {
      border-color: rgba(0, 0, 0, 0.08);
      background: #eceef1;
      color: rgba(80, 85, 95, 0.5);
    }

    .nodeStage {
      box-shadow: var(--node-emission-shadow, none);
      grid-column: 1;
      grid-row: 1;
      position: relative;
      width: var(--node-stage-width, 100%);
      height: var(--node-stage-height, 100%);
      min-width: 0;
      min-height: 0;
      overflow: visible;
      border-radius: var(--radius-sm, 4px);
    }

    .promptEditor {
      position: absolute;
      inset: 0;
      border: 1px solid rgba(212,166,64,0.55);
      border-radius: var(--radius-sm, 4px);
      background: rgba(12,15,20,0.88);
      box-sizing: border-box;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,0.04);
    }

    .promptEditor[hidden] {
      display: none;
    }

    :host([data-theme="light"]) .promptEditor {
      background: rgba(255, 255, 255, 0.94);
      border-color: rgba(180, 130, 40, 0.45);
    }

    textarea {
      position: absolute;
      top: 10px;
      right: 10px;
      bottom: 42px;
      left: 10px;
      width: auto;
      height: auto;
      box-sizing: border-box;
      resize: none;
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: var(--radius-m, 8px);
      outline: 0;
      background: rgba(12,15,20,0.88);
      color: var(--text, #e8eaed);
      font: inherit;
      font-size: 13px;
      line-height: 1.35;
      padding: 10px;
    }

    :host([data-theme="light"]) textarea {
      background: rgba(248, 249, 251, 0.96);
      color: #14161c;
      border-color: rgba(0, 0, 0, 0.1);
    }

    .promptActions {
      position: absolute;
      left: 10px;
      right: 10px;
      bottom: 8px;
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }

    .promptBrandControl {
      position: relative;
      display: none;
      min-width: 60px;
      margin-right: auto;
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
      font-size: 10px;
      color: var(--muted, #9aa6b2);
      z-index: 8;
    }

    .promptBrandControl[data-visible="true"] {
      display: block;
    }

    .promptBrandButton {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      min-width: 60px;
      max-width: 190px;
      height: 26px;
      padding: 0 8px;
      border: 0;
      border-radius: var(--radius-sm, 4px);
      background: transparent;
      color: var(--muted, #9aa6b2);
      font: inherit;
      font-family: inherit;
      font-size: 10px;
      cursor: pointer;
    }

    .promptBrandButton:hover,
    .promptBrandControl[data-open="true"] .promptBrandButton {
      background: rgba(255,255,255,0.045);
      color: #d4a640;
    }

    :host([data-theme="light"]) .promptBrandButton:hover,
    :host([data-theme="light"]) .promptBrandControl[data-open="true"] .promptBrandButton {
      background: rgba(26,28,30,0.05);
      color: #9b7130;
    }

    .promptBrandLogo {
      width: 22px;
      height: 22px;
      flex: 0 0 22px;
      display: grid;
      place-items: center;
      border-radius: var(--radius-sm, 4px);
      background: rgba(255,255,255,0.04);
      color: rgba(255,255,255,0.42);
      overflow: hidden;
      font-size: 10px;
      line-height: 1;
    }

    :host([data-theme="light"]) .promptBrandLogo {
      background: rgba(26,28,30,0.05);
      color: rgba(26,28,30,0.4);
    }

    .promptBrandLogo img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: contain;
    }

    .promptBrandLogo[data-empty="true"] {
      display: none;
    }

    .promptBrandName {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: left;
    }

    .promptBrandMenu {
      position: absolute;
      left: 0;
      bottom: calc(100% + 5px);
      z-index: 20;
      width: 250px;
      padding: 10px 0;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: var(--radius-m, 8px);
      background: rgba(13,15,19,0.96);
      box-shadow: 0 16px 42px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.04);
    }

    :host([data-theme="light"]) .promptBrandMenu {
      border-color: rgba(26,28,30,0.12);
      background: rgba(255,255,255,0.98);
      box-shadow: 0 16px 42px rgba(40,30,10,0.14);
    }

    .promptBrandMenu[hidden] {
      display: none;
    }

    .promptBrandOption {
      display: grid;
      grid-template-columns: 22px minmax(0, 1fr) 14px;
      align-items: center;
      gap: 9px;
      width: 100%;
      height: 34px;
      padding: 0 12px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: rgba(255,255,255,0.78);
      font: inherit;
      font-size: 11px;
      text-align: left;
      cursor: pointer;
    }

    :host([data-theme="light"]) .promptBrandOption {
      color: rgba(26,28,30,0.78);
    }

    .promptBrandOption[data-has-logo="false"] {
      grid-template-columns: minmax(0, 1fr) 14px;
    }

    .promptBrandOption:hover,
    .promptBrandOption[data-selected="true"] {
      color: #d4a640;
      background: rgba(212,166,64,0.08);
    }

    :host([data-theme="light"]) .promptBrandOption:hover,
    :host([data-theme="light"]) .promptBrandOption[data-selected="true"] {
      color: #9b7130;
      background: rgba(155,113,48,0.1);
    }

    .promptBrandOption[data-selected="true"] {
      background: rgba(212,166,64,0.12);
    }

    .promptBrandOption .promptResolutionName {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .promptBrandOption .promptResolutionMark {
      justify-self: end;
      display: flex;
      align-items: center;
      opacity: 1;
    }

    .promptBrandOption:not([data-selected="true"]) .promptResolutionMark {
      opacity: 0;
    }

    .promptBox[data-click-prompt-state="typing"] textarea {
      display: block;
      bottom: 10px;
    }

    .promptBox[data-click-prompt-state="typing"] .promptActions {
      display: none;
    }

    .generateWrap {
      position: relative;
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      z-index: 6;
    }

    .plungerSlide {
      position: relative;
      display: inline-flex;
      align-items: center;
      will-change: transform;
    }

    .generateBtn {
      position: relative;
      z-index: 2;
      height: 26px;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: var(--radius-sm, 4px);
      background: linear-gradient(rgba(255,255,255,0.045), rgba(255,255,255,0.045)) var(--bg, #0b0d10);
      color: var(--text, #e8eaed);
      /* 6px + 1px bar + 2px gap + 1px bar + 6px before label */
      padding: 0 9px 0 16px;
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
      box-shadow: 0 3px 24px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      font-family: var(--font, system-ui, sans-serif);
    }

    .generateBtn::before,
    .generateBtn::after {
      content: "";
      position: absolute;
      top: 50%;
      width: 1px;
      height: 10px;
      margin-top: -5px;
      border-radius: 999px;
      background: rgba(255,255,255,0.12);
      pointer-events: none;
    }

    .generateBtn::before {
      left: 6px;
    }

    .generateBtn::after {
      left: 9px;
    }

    .generateWrap[data-plunging="true"] .generateBtn {
      border-color: rgba(212,166,64,0.55);
      background: linear-gradient(rgba(212,166,64,0.18), rgba(212,166,64,0.18)) var(--bg, #0b0d10);
      color: #fff;
      cursor: grabbing;
    }

    .generateWrap[data-plunging="true"] .generateBtn::before,
    .generateWrap[data-plunging="true"] .generateBtn::after {
      background: rgba(255, 204, 80, 0.95);
      box-shadow: 0 0 6px rgba(255,170,40,0.45);
    }

    .plungerBars {
      position: absolute;
      left: 100%;
      top: 50%;
      transform: translateY(-50%);
      margin-left: 4px;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 4px;
      height: 22px;
      pointer-events: none;
    }

    .plungerBar {
      width: 4px;
      height: 22px;
      border-radius: 999px;
      background: linear-gradient(180deg, #ffcc00, #ff8a00);
      box-shadow: 0 0 8px rgba(255,170,40,0.45);
      transform: scaleY(0);
      transform-origin: center center;
      transition: transform 140ms cubic-bezier(.34, 1.56, .64, 1);
    }

    .plungerBar[data-grown="true"] {
      transform: scaleY(1);
    }

    diffui-landing-canvas-image-stack {
      position: absolute;
      inset: 0;
      display: none;
      pointer-events: auto;
    }

    diffui-landing-canvas-image-stack[data-visible="true"] {
      display: block;
    }

    .nodeLoading {
      position: absolute;
      inset: 0;
      z-index: 8;
      display: grid;
      place-items: center;
      border-radius: var(--radius-sm, 4px);
      color: rgba(255,255,255,0.58);
      font-size: 12px;
      background: rgba(12,15,20,0.72);
      font-family: var(--font, system-ui, sans-serif);
    }

    .nodeLoading[hidden] {
      display: none;
    }

    :host([data-theme="light"]) .nodeLoading {
      color: rgba(20, 22, 28, 0.58);
      background: rgba(255, 255, 255, 0.82);
    }

    .promptBox[data-generating="true"] .generateBtn {
      border-color: rgba(212,166,64,0.55);
      background: linear-gradient(rgba(212,166,64,0.18), rgba(212,166,64,0.18)) var(--bg, #0b0d10);
      color: #fff;
    }

    :host([data-theme="light"]) .promptBox[data-generating="true"] .generateBtn {
      color: #a8aeb8;
    }

    :host([data-theme="light"]) .generateWrap[data-plunging="true"] .generateBtn {
      border-color: rgba(173, 120, 0, 0.55);
      background: linear-gradient(90deg, rgba(204, 154, 19, 0.65) 0%, rgba(232, 197, 107, 0.58) 100%) var(--bg, #f8f6f2);
      color: #1a1c1e;
      text-shadow: -1px -1px 0 rgba(255, 255, 255, 0.25);
    }
  </style>
  <div class="promptBox" id="box" data-selected="false" data-has-image="false" data-generating="false" data-output-visible="false" data-input-visible="false">
    <div class="nodeHeader">
      <div class="nodeTitle" id="title">Prompt</div>
      <div class="nodeHeaderActions" aria-hidden="true">
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></span>
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span>
        <span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/></svg></span>
      </div>
    </div>
    <div class="nodeInput">
      <div class="nodeInputHandle" id="inputHandle" aria-hidden="true">
        <svg width="5" height="7" viewBox="0 0 5 7" fill="none" aria-hidden="true">
          <path d="M0.353554 0.353516L3.35355 3.35352L0.353554 6.35352" stroke="currentColor"></path>
        </svg>
      </div>
    </div>
    <div class="nodeStage">
      <div class="promptEditor" id="editor">
        <textarea id="textarea" readonly aria-label="Prompt"></textarea>
        <div class="promptSuggestions" id="suggestions" aria-hidden="true"></div>
        <div class="promptActions">
          <div class="promptBrandControl" id="brandControl" data-visible="false" data-open="false">
            <button class="promptBrandButton" id="brandButton" type="button" tabindex="-1" aria-label="Brand" aria-haspopup="listbox" aria-expanded="false">
              <span class="promptBrandLogo" id="brandLogo" data-empty="true"></span>
              <span class="promptBrandName" id="brandName">No brand</span>
            </button>
            <div class="promptBrandMenu" id="brandMenu" role="listbox" hidden></div>
          </div>
          <div class="generateWrap" id="generateWrap">
            <div class="plungerSlide" id="plungerSlide">
              <button class="generateBtn" id="generateBtn" type="button" tabindex="-1">Generate</button>
              <div class="plungerBars" id="plungerBars"></div>
            </div>
          </div>
        </div>
      </div>
      <diffui-landing-canvas-image-stack id="imageStack"></diffui-landing-canvas-image-stack>
      <div class="nodeLoading" id="loading" hidden>Generating...</div>
      <div class="sectionHandle" aria-hidden="true">
        <div class="sectionHandleButton" id="sectionHandle">
          <svg viewBox="0 0 8 8" fill="none"><path d="M4 0.5v7M0.5 4h7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
        </div>
        <span class="sectionHandleLabel">Add section</span>
      </div>
    </div>
    <div class="nodeOutput">
      <div class="nodeOutputHandle" id="outputHandle" aria-hidden="true">
        <svg width="5" height="7" viewBox="0 0 5 7" fill="none" aria-hidden="true">
          <path d="M0.353554 0.353516L3.35355 3.35352L0.353554 6.35352" stroke="currentColor"></path>
        </svg>
      </div>
    </div>
  </div>
`;
  var DiffuiLandingCanvasPromptNode = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template2.content.cloneNode(true));
      this._box = this.shadowRoot.getElementById("box");
      this._title = this.shadowRoot.getElementById("title");
      this._editor = this.shadowRoot.getElementById("editor");
      this._textarea = this.shadowRoot.getElementById("textarea");
      this._generateWrap = this.shadowRoot.getElementById("generateWrap");
      this._generateBtn = this.shadowRoot.getElementById("generateBtn");
      this._plungerSlide = this.shadowRoot.getElementById("plungerSlide");
      this._plungerBars = this.shadowRoot.getElementById("plungerBars");
      this._brandControl = this.shadowRoot.getElementById("brandControl");
      this._brandButton = this.shadowRoot.getElementById("brandButton");
      this._brandLogo = this.shadowRoot.getElementById("brandLogo");
      this._brandName = this.shadowRoot.getElementById("brandName");
      this._brandMenu = this.shadowRoot.getElementById("brandMenu");
      this._imageStack = this.shadowRoot.getElementById("imageStack");
      this._loading = this.shadowRoot.getElementById("loading");
      this._outputHandle = this.shadowRoot.getElementById("outputHandle");
      this._inputHandle = this.shadowRoot.getElementById("inputHandle");
      this._suggestions = this.shadowRoot.getElementById("suggestions");
      this._sectionHandle = this.shadowRoot.getElementById("sectionHandle");
      this._genTimers = [];
      this._typeTimer = 0;
      this._brands = [];
      this._selectedBrandId = "";
      this._activity = new VisibleActivity(this);
    }
    disconnectedCallback() {
      this._activity.disconnect();
    }
    connectedCallback() {
      this._activity.connect();
      this._syncChildTheme();
    }
    attributeChangedCallback(name) {
      if (name === "data-theme") this._syncChildTheme();
    }
    static get observedAttributes() {
      return ["data-theme"];
    }
    _syncChildTheme() {
      const theme = this.getAttribute("data-theme");
      if (theme && this._imageStack) this._imageStack.setAttribute("data-theme", theme);
    }
    set title(value) {
      if (this._title) this._title.textContent = value || "Prompt";
    }
    setSelected(selected) {
      const next = selected ? "true" : "false";
      if (!this._box || this._box.dataset.selected === next) return;
      this._box.dataset.selected = next;
      this.dispatchEvent(new CustomEvent("landing-node-select", { bubbles: true, composed: true }));
    }
    get selected() {
      return this._box?.dataset.selected === "true";
    }
    /** Show this node as a section continuing the design above it. */
    setSection(section, placeholder = "Describe the next section of this page...") {
      if (!this._box) return;
      this._box.dataset.section = section ? "true" : "false";
      if (this._textarea) this._textarea.placeholder = section ? placeholder : "";
    }
    /** The add-section pill under this design; `hot` is its hover state. */
    setSectionHandle(visible, hot = false) {
      if (!this._box) return;
      this._box.dataset.sectionHandle = visible ? "true" : "false";
      this._box.dataset.sectionHandleHot = visible && hot ? "true" : "false";
    }
    /** The suggestion chips the editor offers under an empty prompt. */
    setSuggestions(labels = []) {
      if (!this._suggestions) return;
      this._suggestions.replaceChildren(...labels.map((label) => {
        const chip = document.createElement("span");
        chip.className = "promptSuggestion";
        chip.textContent = label;
        return chip;
      }));
      this._suggestions.dataset.visible = labels.length ? "true" : "false";
    }
    /** Highlight one suggestion chip, as a hover or click would. */
    setActiveSuggestion(index) {
      [...this._suggestions?.children || []].forEach((chip, i) => {
        chip.dataset.active = i === index ? "true" : "false";
      });
    }
    setInputVisible(visible) {
      if (this._box) this._box.dataset.inputVisible = visible ? "true" : "false";
    }
    setOutputVisible(visible) {
      if (this._box) this._box.dataset.outputVisible = visible ? "true" : "false";
    }
    setPrompt(text) {
      if (this._textarea) this._textarea.value = text || "";
    }
    setBrandPickerVisible(visible) {
      if (!this._brandControl) return;
      this._brandControl.dataset.visible = visible ? "true" : "false";
      if (!visible) this.closeBrandMenu();
    }
    setBrandOptions(brands) {
      this._brands = Array.isArray(brands) ? brands : [];
      this._rebuildBrandMenu();
      this._syncBrandButton();
    }
    setSelectedBrand(id) {
      this._selectedBrandId = String(id || "");
      this._syncBrandButton();
      this._syncBrandMenuSelection();
    }
    openBrandMenu() {
      if (!this._brandControl || this._brandControl.dataset.visible !== "true") return;
      this._brandControl.dataset.open = "true";
      if (this._brandButton) this._brandButton.setAttribute("aria-expanded", "true");
      if (this._brandMenu) this._brandMenu.hidden = false;
    }
    closeBrandMenu() {
      if (!this._brandControl) return;
      this._brandControl.dataset.open = "false";
      if (this._brandButton) this._brandButton.setAttribute("aria-expanded", "false");
      if (this._brandMenu) this._brandMenu.hidden = true;
    }
    _rebuildBrandMenu() {
      if (!this._brandMenu) return;
      this._brandMenu.replaceChildren();
      const options = [{ id: "", name: "No brand", logoUrl: "" }, ...this._brands];
      for (const brand of options) {
        const id = String(brand.id || "");
        const label = String(brand.name || "Brand").trim() || "Brand";
        const logoUrl = String(brand.logoUrl || brand.logo_url || "");
        const option = document.createElement("button");
        option.type = "button";
        option.className = "promptBrandOption";
        option.dataset.value = id;
        option.dataset.hasLogo = logoUrl ? "true" : "false";
        option.setAttribute("role", "option");
        option.tabIndex = -1;
        const logo = document.createElement("span");
        logo.className = "promptBrandLogo";
        this._patchBrandLogo(logo, logoUrl);
        const name = document.createElement("span");
        name.className = "promptResolutionName";
        name.textContent = label;
        const mark = document.createElement("span");
        mark.className = "promptResolutionMark";
        mark.innerHTML = '<svg width="9" height="7" viewBox="0 0 9 7" fill="none" aria-hidden="true"><path d="M0.353553 3.35355L2.85355 5.85355L8.35355 0.353546" stroke="currentColor"/></svg>';
        if (logoUrl) option.append(logo, name, mark);
        else option.append(name, mark);
        this._brandMenu.appendChild(option);
      }
      this._syncBrandMenuSelection();
    }
    _patchBrandLogo(container, logoUrl) {
      if (!container) return;
      const url = String(logoUrl || "").trim();
      if (!url) {
        container.dataset.empty = "true";
        container.replaceChildren();
        return;
      }
      container.dataset.empty = "false";
      let img = container.querySelector("img");
      if (!img) {
        container.replaceChildren();
        img = document.createElement("img");
        img.alt = "";
        container.appendChild(img);
      }
      if (img.getAttribute("src") !== url) img.src = url;
    }
    _syncBrandButton() {
      const selected = this._brands.find((brand) => String(brand.id || "") === this._selectedBrandId) || null;
      const label = selected ? String(selected.name || "Brand").trim() || "Brand" : "No brand";
      const logoUrl = selected ? String(selected.logoUrl || selected.logo_url || "") : "";
      if (this._brandName) this._brandName.textContent = label;
      this._patchBrandLogo(this._brandLogo, logoUrl);
    }
    _syncBrandMenuSelection() {
      this._brandMenu?.querySelectorAll(".promptBrandOption").forEach((option) => {
        const selected = (option.dataset.value || "") === this._selectedBrandId;
        option.dataset.selected = selected ? "true" : "false";
        option.setAttribute("aria-selected", selected ? "true" : "false");
      });
    }
    setClickPromptState(state) {
      if (!this._box) return;
      const next = String(state || "");
      if (next) this._box.dataset.clickPromptState = next;
      else delete this._box.dataset.clickPromptState;
      if (next === "detecting") {
        if (this._editor) this._editor.hidden = true;
        if (this._imageStack) this._imageStack.dataset.visible = "false";
        if (this._loading) {
          this._loading.textContent = "Thinking...";
          this._loading.hidden = false;
        }
        this._box.dataset.hasImage = "false";
        this._box.dataset.generating = "false";
        return;
      }
      if (this._editor) this._editor.hidden = false;
      if (this._imageStack) this._imageStack.dataset.visible = "false";
      if (this._loading) this._loading.hidden = true;
      this._box.dataset.hasImage = "false";
      this._box.dataset.generating = "false";
    }
    typePrompt(text, cps = 28) {
      return new Promise((resolve) => {
        if (!this._textarea) {
          resolve();
          return;
        }
        this._textarea.value = "";
        if (this._suggestions) this._suggestions.dataset.visible = "false";
        const chars = String(text || "");
        let i = 0;
        const step = () => {
          if (i >= chars.length) {
            resolve();
            return;
          }
          this._textarea.value += chars[i];
          i += 1;
          this._typeTimer = this._activity.setTimeout(step, 1e3 / cps);
        };
        step();
      });
    }
    setPlungerCount(count) {
      if (!this._plungerBars || !this._generateBtn) return;
      const n = Math.max(0, Math.min(8, count));
      while (this._plungerBars.children.length > n) {
        this._plungerBars.lastElementChild?.remove();
      }
      while (this._plungerBars.children.length < n) {
        const bar = document.createElement("div");
        bar.className = "plungerBar";
        this._plungerBars.appendChild(bar);
        this._activity.requestAnimationFrame(() => {
          bar.dataset.grown = "true";
        });
      }
      if (n <= 0) {
        this._generateBtn.textContent = "Generate";
        if (this._generateWrap) delete this._generateWrap.dataset.plunging;
      } else {
        this._generateBtn.textContent = `Generate ${n} ${n === 1 ? "design" : "designs"}`;
        if (this._generateWrap) this._generateWrap.dataset.plunging = "true";
      }
    }
    setPlungerPull(px) {
      if (this._plungerSlide) {
        this._plungerSlide.style.transform = px ? `translateX(${-px}px)` : "";
      }
    }
    resetPlunger() {
      this.setPlungerPull(0);
      this.setPlungerCount(0);
    }
    showEditor() {
      if (this._editor) this._editor.hidden = false;
      if (this._imageStack) this._imageStack.dataset.visible = "false";
      if (this._loading) this._loading.hidden = true;
      if (this._box) {
        this._box.dataset.hasImage = "false";
        this._box.dataset.generating = "false";
      }
    }
    showStack() {
      if (this._editor) this._editor.hidden = true;
      if (this._imageStack) this._imageStack.dataset.visible = "true";
      if (this._loading) this._loading.hidden = true;
      if (this._box) {
        this._box.dataset.hasImage = "true";
        this._box.dataset.generating = "false";
      }
    }
    setGenerating(active2) {
      if (!this._box) return;
      this._box.dataset.generating = active2 ? "true" : "false";
      if (active2) {
        if (this._editor) this._editor.hidden = false;
        if (this._loading) {
          this._loading.textContent = "Generating...";
          this._loading.hidden = false;
        }
        if (this._imageStack) this._imageStack.dataset.visible = "true";
        if (this._box) this._box.dataset.hasImage = "false";
      }
    }
    startGeneration(count, imageUrls, {
      partialMs = 3e3,
      partialStagger = 420,
      finalDelayAfterPartial = 2e3,
      finalStagger = 300,
      jitterPartial = 0,
      jitterFinal = 0,
      partialUrls = null
    } = {}) {
      this.setGenerating(true);
      this._clearGenTimers();
      this._imageStack?.startGeneration(count, imageUrls);
      let partialCount = 0;
      let finalCount = 0;
      const partials = Array.isArray(partialUrls) ? partialUrls : imageUrls;
      for (let i = 0; i < count; i += 1) {
        const url = imageUrls[i] || "";
        const partialUrl = partials[i] || url;
        const pDelay = partialMs + i * partialStagger + (jitterPartial ? Math.random() * jitterPartial : 0);
        const fDelay = pDelay + finalDelayAfterPartial + i * finalStagger + (jitterFinal ? Math.random() * jitterFinal : 0);
        this._genTimers.push(
          this._activity.setTimeout(() => {
            this._imageStack?.revealPartial(i, partialUrl);
            partialCount += 1;
            if (partialCount === 1) {
              if (this._loading) this._loading.hidden = true;
              if (this._editor) this._editor.hidden = true;
              if (this._box) this._box.dataset.hasImage = "true";
            }
          }, pDelay)
        );
        this._genTimers.push(
          this._activity.setTimeout(() => {
            this._imageStack?.revealFinal(i, url);
            finalCount += 1;
            if (finalCount >= count) {
              this.setGenerating(false);
            }
          }, fDelay)
        );
      }
    }
    selectStackIndex(index) {
      this._imageStack?.selectIndex(index);
    }
    get imageStack() {
      return this._imageStack;
    }
    getAnchor(name) {
      const map = {
        generate: this._generateBtn,
        output: this._outputHandle,
        input: this._inputHandle,
        brand: this._brandButton,
        "section-add": this._sectionHandle
      };
      if (name.startsWith("brand-option-")) {
        const value = name.slice("brand-option-".length);
        return this._brandMenu?.querySelector(`.promptBrandOption[data-value="${CSS.escape(value)}"]`) || null;
      }
      if (name.startsWith("suggestion-")) {
        return this._suggestions?.children[Number(name.slice("suggestion-".length))] || null;
      }
      if (name.startsWith("dot-")) {
        const idx = Number(name.slice(4));
        return this._imageStack?.getDotElement(idx);
      }
      return map[name] || null;
    }
    /** Returns center point relative to a container element. */
    getAnchorPoint(name, container) {
      const el = this.getAnchor(name);
      if (!el || !container) return null;
      const er = el.getBoundingClientRect();
      const cr = container.getBoundingClientRect();
      return {
        x: er.left + er.width / 2 - cr.left,
        y: er.top + er.height / 2 - cr.top
      };
    }
    _clearGenTimers() {
      this._genTimers.forEach((t) => this._activity.clearTimeout(t));
      this._genTimers = [];
    }
  };
  if (!customElements.get("diffui-landing-canvas-prompt-node")) {
    customElements.define("diffui-landing-canvas-prompt-node", DiffuiLandingCanvasPromptNode);
  }

  // ../../diffui-linen/frontend/landing/components/diffui-landing-canvas-stack-dock.js
  var THUMB_HEIGHT = 34;
  var MAX_THUMB_WIDTH = 64;
  var PLUS_ICON = `
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none">
    <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>
`;
  var template3 = document.createElement("template");
  template3.innerHTML = `
  <style>
    :host {
      position: absolute;
      left: 50%;
      bottom: 14px;
      z-index: 40;
      display: block;
      max-width: calc(100% - 48px);
      opacity: 0;
      visibility: hidden;
      transform: translate(-50%, 8px);
      pointer-events: none;
      transition: opacity 160ms ease, transform 160ms ease, visibility 0s linear 160ms;
      --dock-panel: rgba(10, 12, 16, 0.96);
      --dock-rim: rgba(255, 255, 255, 0.12);
      --dock-rim-strong: rgba(255, 255, 255, 0.22);
      --dock-chip: rgba(255, 255, 255, 0.08);
      --dock-shadow: 0 16px 46px rgba(0, 0, 0, 0.38);
      --dock-accent: #ffc533;
      --dock-sweep: rgba(255, 255, 255, 0.16);
    }

    :host([data-theme="light"]) {
      --dock-panel: rgba(252, 251, 248, 0.98);
      --dock-rim: rgba(26, 28, 30, 0.14);
      --dock-rim-strong: rgba(26, 28, 30, 0.26);
      --dock-chip: rgba(26, 28, 30, 0.06);
      --dock-shadow: 0 16px 46px rgba(26, 28, 30, 0.16);
      --dock-accent: #b1852f;
      --dock-sweep: rgba(255, 255, 255, 0.7);
    }

    :host([data-open="true"]) {
      opacity: 1;
      visibility: visible;
      transform: translate(-50%, 0);
      transition-delay: 0s;
    }

    .bar {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px;
      border: 1px solid var(--dock-rim);
      border-radius: 11px;
      background: var(--dock-panel);
      box-shadow: var(--dock-shadow);
      box-sizing: border-box;
    }

    .thumbs {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
      overflow: hidden;
      padding: 2px;
    }

    .thumb {
      pointer-events: auto;
      cursor: pointer;
      position: relative;
      flex: 0 0 auto;
      width: min(14vw, var(--thumb-width, 60px));
      height: ${THUMB_HEIGHT}px;
      padding: 0;
      border: 1px solid var(--dock-rim-strong);
      border-radius: 5px;
      background: var(--dock-chip);
      box-sizing: border-box;
      overflow: hidden;
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }

    .thumb img {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
    }

    .thumb img:not([src]) {
      display: none;
    }

    .thumb[data-active="true"] {
      border-color: var(--dock-accent);
      box-shadow: 0 0 0 1px var(--dock-accent);
    }

    .thumb[data-status="loading"]::after,
    .thumb[data-status="partial"]::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(110deg, transparent 20%, var(--dock-sweep) 50%, transparent 80%);
      background-size: 200% 100%;
      animation: dockShimmer 1.5s linear infinite;
    }

    .add {
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      width: 31px;
      height: 31px;
      border: 1px solid rgba(173, 120, 0, 0.45);
      border-radius: 6px;
      background: linear-gradient(90deg, rgba(204, 154, 19, 0.65) 0%, rgba(232, 197, 107, 0.58) 100%);
      color: #1a1c1e;
      box-shadow: 1px 1px 0 0 #d7c0d278, 0 2px 3px 0 rgb(82 56 0 / 15%);
    }

    @keyframes dockShimmer {
      from { background-position: 200% 0; }
      to { background-position: -200% 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .thumb::after { animation: none !important; }
    }
  </style>
  <div class="bar">
    <div class="thumbs" id="thumbs"></div>
    
  </div>
`;
  var DiffuiLandingCanvasStackDock = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template3.content.cloneNode(true));
      this._thumbs = this.shadowRoot.getElementById("thumbs");
      this._stack = null;
      this._onStackChange = (event) => this._patch(event.detail || {});
    }
    disconnectedCallback() {
      this._release();
    }
    /** Mirror `stack`'s options and fade in. */
    attach(stack) {
      if (!stack) return;
      if (this._stack !== stack) {
        this._release();
        this._stack = stack;
        stack.dock = this;
        stack.addEventListener("stack-change", this._onStackChange);
        this._rebuild();
      }
      if (this.dataset.open !== "true") this.dataset.open = "true";
    }
    close() {
      if (this.dataset.open !== "false") this.dataset.open = "false";
    }
    /** Close and let go of the stack, e.g. when a demo resets. */
    clear() {
      this.close();
      this._release();
      this._thumbs.replaceChildren();
    }
    get stack() {
      return this._stack;
    }
    thumb(index) {
      return this._thumbs.querySelector(`.thumb[data-index="${index}"]`);
    }
    _release() {
      if (!this._stack) return;
      this._stack.removeEventListener("stack-change", this._onStackChange);
      if (this._stack.dock === this) this._stack.dock = null;
      this._stack = null;
    }
    _patch({ type, index }) {
      if (!this._stack) return;
      if (type === "slots") this._rebuild();
      else if (type === "slot") this._syncThumb(index);
      else if (type === "active") this._syncActive();
    }
    _rebuild() {
      const stack = this._stack;
      const width = Math.round(Math.min(MAX_THUMB_WIDTH, THUMB_HEIGHT * (stack?.aspect || 16 / 9)));
      this.style.setProperty("--thumb-width", `${width}px`);
      const options = stack?.options || [];
      this._thumbs.replaceChildren(...options.map((_, index) => {
        const thumb = document.createElement("button");
        thumb.type="button";
        thumb.setAttribute("aria-label", "Design option " + (index + 1));
        thumb.addEventListener("click", () => {
          stack.manual = true;
          stack.selectIndex(index);
        });
        thumb.className = "thumb";
        thumb.dataset.index = String(index);
        const image = document.createElement("img");
        image.alt = "";
        image.decoding = "async";
        thumb.appendChild(image);
        return thumb;
      }));
      options.forEach((_, index) => this._syncThumb(index));
      this._syncActive();
    }
    _syncThumb(index) {
      const thumb = this.thumb(index);
      const option = this._stack?.options?.[index];
      if (!thumb || !option) return;
      if (thumb.dataset.status !== option.status) thumb.dataset.status = option.status;
      const image = thumb.firstElementChild;
      if (option.url && image.getAttribute("src") !== option.url) image.src = option.url;
    }
    _syncActive() {
      const active2 = this._stack?.activeIndex ?? -1;
      for (const thumb of this._thumbs.children) {
        const on = Number(thumb.dataset.index) === active2 ? "true" : "false";
        thumb.setAttribute("aria-pressed",on);
        if (thumb.dataset.active !== on) thumb.dataset.active = on;
      }
    }
  };
  if (!customElements.get("diffui-landing-canvas-stack-dock")) {
    customElements.define("diffui-landing-canvas-stack-dock", DiffuiLandingCanvasStackDock);
  }

  // ../../diffui-linen/frontend/landing/components/diffui-landing-canvas-hero.js
  var JAZZ_ASSET = (name) => `./${name}.webp`;
  var JAZZ_PARTIAL = (name) => `./${name}p.webp`;
  var ROOT_PROMPT = "Create a website for a city jazz festival. It should feel expressive, rhythmic, and easy to scan. It should feature the festival lineup.";
  var LINEUP_PROMPT = "Create the lineup page for the jazz festival";
  var SCHEDULE_PROMPT = "Show me the festival schedule page";
  var ROOT_IMAGES = [1, 2, 3, 4, 5].map((n) => JAZZ_ASSET(`jazz_initial_${n}`));
  var ROOT_PARTIALS = [1, 2, 3, 4, 5].map((n) => JAZZ_PARTIAL(`jazz_initial_${n}`));
  var LINEUP_IMAGES = [1, 2, 3].map((n) => JAZZ_ASSET(`jazz_lineup_${n}`));
  var LINEUP_PARTIALS = [1, 2, 3].map((n) => JAZZ_PARTIAL(`jazz_lineup_${n}`));
  var SCHEDULE_IMAGES = [1, 2, 3].map((n) => JAZZ_ASSET(`jazz_schedule_${n}`));
  var SCHEDULE_PARTIALS = [1, 2, 3].map((n) => JAZZ_PARTIAL(`jazz_schedule_${n}`));
  var NODE_LAYOUT = {
    root: { x: 40, y: 60, w: 280, h: 158 },
    pricing: { x: 380, y: 40, w: 260, h: 146 },
    about: { x: 380, y: 240, w: 260, h: 146 }
  };
  var HEADER_CHROME = 36;
  var DOCK_RESERVE = 62;
  var STACK_BAR_CHROME = 8;
  var OUTPUT_CHROME = 28;
  var INPUT_CHROME = 16;
  function layoutBounds(layout) {
    return {
      x: layout.x - INPUT_CHROME,
      y: layout.y - HEADER_CHROME,
      width: layout.w + INPUT_CHROME + OUTPUT_CHROME,
      height: layout.h + HEADER_CHROME + STACK_BAR_CHROME
    };
  }
  function combinedBounds(layouts) {
    const boxes = layouts.map(layoutBounds);
    const x = Math.min(...boxes.map((b) => b.x));
    const y = Math.min(...boxes.map((b) => b.y));
    const x2 = Math.max(...boxes.map((b) => b.x + b.width));
    const y2 = Math.max(...boxes.map((b) => b.y + b.height));
    return { x, y, width: x2 - x, height: y2 - y };
  }
  var template4 = document.createElement("template");
  template4.innerHTML = `
  <style>
    :host {
      display: block;
      width: 100%;
    }

    .heroStage {
      position: relative;
      width: 100%;
      aspect-ratio: 1.53 / 1;
      border: none;
      border-radius: 0;
      background: transparent;
      /* Clip the demo to its stage, but leave room for floating UI shadows
         (the option strip sits near the bottom edge). */
      overflow: clip;
      overflow-clip-margin: 48px;
      pointer-events: none;
    }

    :host([data-theme="light"]) .heroStage {
      background: transparent;
    }

    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    .nodeLayer {
      position: absolute;
      inset: 0;
      overflow: clip;
      overflow-clip-margin: 48px;
      pointer-events: auto;
    }

    .demoCursor {
      position: absolute;
      top: 0;
      left: 0;
      width: 24px;
      height: 24px;
      margin: -2px 0 0 -2px;
      pointer-events: none;
      z-index: 100;
      opacity: 0;
      transition: opacity 200ms ease;
      will-change: transform;
    }

    .demoCursor[data-visible="true"] {
      opacity: 1;
    }

    .demoCursor img {
      width: 100%;
      height: 100%;
      display: block;
    }
  </style>
  <div class="heroStage" id="stage">
    <canvas id="canvas"></canvas>
    <div class="nodeLayer" id="nodeLayer"></div>
    <diffui-landing-canvas-stack-dock id="stackDock"></diffui-landing-canvas-stack-dock>
    <div class="demoCursor" id="cursor" aria-hidden="true">
      <img src="./canvas-cursor-pointer.png" alt="" />
    </div>
  </div>
`;
  function optionFinalMs(index, {
    partialMs = 3e3,
    partialStagger = 420,
    finalDelayAfterPartial = 2e3,
    finalStagger = 300
  } = {}) {
    const pDelay = partialMs + index * partialStagger;
    return pDelay + finalDelayAfterPartial + index * finalStagger;
  }
  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  var DiffuiLandingCanvasHero = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.shadowRoot.appendChild(template4.content.cloneNode(true));
      this._stage = this.shadowRoot.getElementById("stage");
      this._canvas = this.shadowRoot.getElementById("canvas");
      this._nodeLayer = this.shadowRoot.getElementById("nodeLayer");
      this._cursor = this.shadowRoot.getElementById("cursor");
      this._dock = this.shadowRoot.getElementById("stackDock");
      this._onNodeChange = () => this._syncDock();
      this._ctx = this._canvas?.getContext("2d");
      this._nodes = /* @__PURE__ */ new Map();
      this._layouts = /* @__PURE__ */ new Map();
      this._edges = [];
      this._running = false;
      this._started = false;
      this._abort = false;
      this._viewport = { x: 0, y: 0, scale: 1 };
      this._viewMode = "single";
      this._cursorPos = { x: 0, y: 0 };
      this._portDrag = null;
      this._resizeObserver = null;
      this._mobileMq = null;
      this._mobileMqHandler = null;
      this._activity = new VisibleActivity(this, () => this.start());
    }
    connectedCallback() {
      this._activity.connect();
      this._syncScale();
      this._resizeObserver = new ResizeObserver(() => this._syncScale());
      if (this._stage) this._resizeObserver.observe(this._stage);
      this._resizeObserver.observe(this);
      this._mobileMq = window.matchMedia("(max-width: 760px)");
      this._mobileMqHandler = () => this._syncScale();
      this._mobileMq.addEventListener("change", this._mobileMqHandler);
      this._nodeLayer?.addEventListener("landing-node-select", this._onNodeChange);
      this._nodeLayer?.addEventListener("stack-change", this._onNodeChange);
      this._syncNodeThemes();
      this._draw();
    }
    disconnectedCallback() {
      this._activity.disconnect();
      this._resizeObserver?.disconnect();
      if (this._mobileMq && this._mobileMqHandler) {
        this._mobileMq.removeEventListener("change", this._mobileMqHandler);
      }
      this._mobileMq = null;
      this._mobileMqHandler = null;
      this._nodeLayer?.removeEventListener("landing-node-select", this._onNodeChange);
      this._nodeLayer?.removeEventListener("stack-change", this._onNodeChange);
    }
    /**
     * As in the editor, the dock shows the option thumbnails of the one selected
     * node that has options; any other selection fades it out.
     */
    _syncDock() {
      if (!this._dock) return;
      const selected = [...this._nodes.values()].filter((node) => node.selected);
      const stack = selected.length === 1 ? selected[0].imageStack : null;
      if (stack?.slotCount) this._dock.attach(stack);
      else this._dock.close();
    }
    static get observedAttributes() {
      return ["data-theme"];
    }
    attributeChangedCallback(name) {
      if (name === "data-theme") this._syncNodeThemes();
    }
    _syncNodeThemes() {
      const theme = this.getAttribute("data-theme");
      if (!theme) return;
      this._nodes.forEach((node) => node.setAttribute("data-theme", theme));
      this._dock?.setAttribute("data-theme", theme);
    }
    /** One persistent emitter per node, including its empty prompt/loading state. */
    getNodeLightSources() {
      const sources = [];
      this._nodes.forEach((node, id) => {
        const rect = node.getBoundingClientRect();
        if (rect.width && rect.height) sources.push({ id, rect });
      });
      return sources;
    }
    async start() {
      if (this._started || this._running) return;
      this._started = true;
      this._running = true;
      this._abort = false;
      try {
        await this._runScript();
      } finally {
        this._running = false;
      }
    }
    _syncScale() {
      if (!this._stage) return;
      const sw = this._stage.clientWidth;
      const sh = this._stage.clientHeight;
      const layouts = this._viewportLayouts();
      const bounds = layouts.length === 1 ? layoutBounds(layouts[0]) : combinedBounds(layouts);
      this._viewport = this._computeFitViewport(bounds, this._viewportPadding());
      this._applyViewport();
      if (this._canvas) {
        const dpr = window.devicePixelRatio || 1;
        this._canvas.width = Math.floor(sw * dpr);
        this._canvas.height = Math.floor(sh * dpr);
        this._canvas.style.width = `${sw}px`;
        this._canvas.style.height = `${sh}px`;
        this._ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      this._draw();
    }
    _viewportLayouts() {
      if (this._viewMode === "single") return [NODE_LAYOUT.root];
      return [NODE_LAYOUT.root, NODE_LAYOUT.pricing, NODE_LAYOUT.about];
    }
    _viewportPadding() {
      return this._viewMode === "single" ? 0.045 : 0.05;
    }
    /** Maps layout stage coords to on-screen coords (accounts for external CSS scale on :host). */
    _getStageDisplayScale() {
      if (!this._stage) return { scaleX: 1, scaleY: 1 };
      const layoutW = this._stage.clientWidth || 1;
      const layoutH = this._stage.clientHeight || 1;
      const rect = this._stage.getBoundingClientRect();
      return {
        scaleX: rect.width / layoutW,
        scaleY: rect.height / layoutH
      };
    }
    _displayToLayout(x, y) {
      const { scaleX, scaleY } = this._getStageDisplayScale();
      return {
        x: x / scaleX,
        y: y / scaleY
      };
    }
    _getAnchorPointLayout(node, anchorName) {
      const pt = node.getAnchorPoint(anchorName, this._stage);
      if (!pt) return null;
      return this._displayToLayout(pt.x, pt.y);
    }
    _computeFitViewport(bounds, padding = 0.08) {
      const sw = this._stage?.clientWidth || 1;
      const sh = this._stage?.clientHeight || 1;
      const padX = sw * padding;
      const padY = sh * padding;
      const reserve = Math.min(DOCK_RESERVE, sh * 0.23);
      const usableH = sh - reserve;
      const scale = Math.min(
        (sw - 2 * padX) / bounds.width,
        (usableH - 2 * padY) / bounds.height
      );
      return {
        x: (sw - bounds.width * scale) / 2 - bounds.x * scale,
        y: (usableH - bounds.height * scale) / 2 - bounds.y * scale,
        scale
      };
    }
    _applyViewport() {
      this._layouts.forEach((layout, id) => {
        const node = this._nodes.get(id);
        if (node) this._applyNodeGeometry(node, layout);
      });
    }
    _applyNodeGeometry(node, layout) {
      const vp = this._viewport;
      const s = vp.scale;
      node.style.transform = `translate3d(${layout.x * s + vp.x}px, ${layout.y * s + vp.y}px, 0)`;
      node.style.setProperty("--node-stage-width", `${layout.w * s}px`);
      node.style.setProperty("--node-stage-height", `${layout.h * s}px`);
    }
    async _animateViewport(target, duration = 900) {
      const start = { ...this._viewport };
      const startTs = this._activity.now();
      return new Promise((resolve) => {
        const tick2 = (now) => {
          if (this._abort) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - startTs) / duration);
          const e = easeInOut(t);
          this._viewport = {
            x: start.x + (target.x - start.x) * e,
            y: start.y + (target.y - start.y) * e,
            scale: start.scale + (target.scale - start.scale) * e
          };
          this._applyViewport();
          this._draw();
          if (t < 1) this._activity.requestAnimationFrame(tick2);
          else resolve();
        };
        this._activity.requestAnimationFrame(tick2);
      });
    }
    async _zoomToAllNodes() {
      this._viewMode = "all";
      const target = this._computeFitViewport(
        combinedBounds([NODE_LAYOUT.root, NODE_LAYOUT.pricing, NODE_LAYOUT.about]),
        this._viewportPadding()
      );
      await this._animateViewport(target, 900);
    }
    _draw() {
      if (!this._ctx || !this._canvas) return;
      const w = this._stage?.clientWidth || 0;
      const h = this._stage?.clientHeight || 0;
      this._ctx.clearRect(0, 0, w, h);
      this._drawEdges(this._ctx);
      if (this._portDrag) this._drawPortDrag(this._ctx);
    }
    _drawGrid(ctx, width, height) {
      const vp = this._viewport;
      const step = Math.max(4, 16 * vp.scale);
      const isLight = this.getAttribute("data-theme") === "light";
      ctx.save();
      ctx.strokeStyle = isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let x = vp.x % step; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = vp.y % step; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    _worldToScreen(wx, wy) {
      const vp = this._viewport;
      return {
        x: wx * vp.scale + vp.x,
        y: wy * vp.scale + vp.y
      };
    }
    _screenToWorld(sx, sy) {
      const vp = this._viewport;
      return {
        x: (sx - vp.x) / vp.scale,
        y: (sy - vp.y) / vp.scale
      };
    }
    _portDragPreviewLayout(inputWorld, template5) {
      const gap = 18 / this._viewport.scale;
      return {
        x: inputWorld.x + gap,
        y: inputWorld.y - template5.h / 2,
        w: template5.w,
        h: template5.h
      };
    }
    _targetInputWorld(layout) {
      const gap = 18 / this._viewport.scale;
      return {
        x: layout.x - gap,
        y: layout.y + layout.h / 2
      };
    }
    _drawPortPreview(ctx, layout) {
      const p = this._worldToScreen(layout.x, layout.y);
      const w = layout.w * this._viewport.scale;
      const h = layout.h * this._viewport.scale;
      ctx.save();
      ctx.strokeStyle = "rgba(212,166,64,0.92)";
      ctx.fillStyle = "rgba(212,166,64,0.06)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 6]);
      ctx.fillRect(p.x, p.y, w, h);
      ctx.strokeRect(p.x, p.y, w, h);
      ctx.restore();
    }
    _drawBezierWire(ctx, fromPt, toPt, color = "rgba(212,166,64,0.72)") {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      strokeNoodle(ctx, fromPt, toPt);
      ctx.restore();
    }
    _drawPortDrag(ctx) {
      const drag = this._portDrag;
      if (!drag) return;
      const from = this._nodes.get(drag.fromId);
      if (!from) return;
      if (drag.preview) this._drawPortPreview(ctx, drag.preview);
      const fromPt = from.getAnchorPoint("output", this._stage);
      if (!fromPt) return;
      const fromLayout = this._displayToLayout(fromPt.x, fromPt.y);
      const endLayout = drag.wireEndScreen || fromLayout;
      this._drawBezierWire(ctx, fromLayout, endLayout, "#d4a640");
    }
    _drawEdges(ctx) {
      ctx.save();
      this._edges.forEach((edge) => {
        const from = this._nodes.get(edge.from);
        const to = this._nodes.get(edge.to);
        if (!from || !to) return;
        const fromPt = from.getAnchorPoint("output", this._stage);
        const toPt = to.getAnchorPoint("input", this._stage);
        if (!fromPt || !toPt) return;
        this._drawBezierWire(
          ctx,
          this._displayToLayout(fromPt.x, fromPt.y),
          this._displayToLayout(toPt.x, toPt.y)
        );
      });
      ctx.restore();
    }
    _createNode(id, layout, title) {
      const node = document.createElement("diffui-landing-canvas-prompt-node");
      node.id = id;
      node.title = title;
      const theme = this.getAttribute("data-theme");
      if (theme) node.setAttribute("data-theme", theme);
      this._layouts.set(id, layout);
      this._nodeLayer?.appendChild(node);
      this._nodes.set(id, node);
      // The landing page plays a scripted tour. Let readers explore the
      // actual page stacks with a pointer, keyboard or touch as well.
      node.style.pointerEvents = "auto";
      node.style.cursor = "pointer";
      node.tabIndex = 0;
      node.setAttribute("aria-label", "Select " + (id === "root" ? "homepage" : title));
      const select = () => {
        if (!node.imageStack.slotCount) return;
        for (const other of this._nodes.values()) other.setSelected(other === node);
      };
      node.addEventListener("click",select);
      node.addEventListener("keydown",e=>{
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select();
        }
      });
      this._applyNodeGeometry(node, layout);
      return node;
    }
    _addEdge(fromId, toId) {
      this._edges.push({ from: fromId, to: toId });
      this._draw();
    }
    _showCursor() {
      if (this._cursor) this._cursor.dataset.visible = "true";
    }
    _hideCursor() {
      if (this._cursor) this._cursor.dataset.visible = "false";
    }
    _setCursorPos(x, y) {
      this._cursorPos = { x, y };
      if (this._cursor) {
        const clicking = this._cursor.dataset.clicking === "true";
        const scale = clicking ? 0.88 : 1;
        this._cursor.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      }
    }
    async _moveCursorToPoint(x, y, duration = 500) {
      this._showCursor();
      const start = { ...this._cursorPos };
      const startTs = this._activity.now();
      return new Promise((resolve) => {
        const tick2 = (now) => {
          if (this._abort) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - startTs) / duration);
          const e = easeInOut(t);
          this._setCursorPos(start.x + (x - start.x) * e, start.y + (y - start.y) * e);
          if (t < 1) this._activity.requestAnimationFrame(tick2);
          else resolve();
        };
        this._activity.requestAnimationFrame(tick2);
      });
    }
    async _moveCursorToAnchor(node, anchorName, duration = 500) {
      const pt = this._getAnchorPointLayout(node, anchorName);
      if (!pt) return;
      await this._moveCursorToPoint(pt.x, pt.y, duration);
    }
    async _clickCursor() {
      if (!this._cursor) return;
      this._cursor.dataset.clicking = "true";
      this._setCursorPos(this._cursorPos.x, this._cursorPos.y);
      await this._activity.wait(120);
      delete this._cursor.dataset.clicking;
      this._setCursorPos(this._cursorPos.x, this._cursorPos.y);
      await this._activity.wait(80);
    }
    async _dragCursor(fromX, fromY, toX, toY, duration, onProgress) {
      this._showCursor();
      const startTs = this._activity.now();
      return new Promise((resolve) => {
        const tick2 = (now) => {
          if (this._abort) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - startTs) / duration);
          const e = easeInOut(t);
          const x = fromX + (toX - fromX) * e;
          const y = fromY + (toY - fromY) * e;
          this._setCursorPos(x, y);
          onProgress?.(t, e);
          if (t < 1) this._activity.requestAnimationFrame(tick2);
          else resolve();
        };
        this._activity.requestAnimationFrame(tick2);
      });
    }
    async _dragSpawnNode(fromNode, targetLayout, duration = 700) {
      const outPt = this._getAnchorPointLayout(fromNode, "output");
      if (!outPt) return;
      const endInput = this._targetInputWorld(targetLayout);
      const endScreen = this._worldToScreen(endInput.x, endInput.y);
      const startInput = this._screenToWorld(outPt.x, outPt.y);
      await this._moveCursorToAnchor(fromNode, "output", 400);
      this._portDrag = {
        fromId: fromNode.id,
        preview: this._portDragPreviewLayout(startInput, targetLayout),
        wireEndScreen: { ...outPt }
      };
      this._draw();
      await this._dragCursor(outPt.x, outPt.y, endScreen.x, endScreen.y, duration, (_t, e) => {
        const x = outPt.x + (endScreen.x - outPt.x) * e;
        const y = outPt.y + (endScreen.y - outPt.y) * e;
        const inputWorld = this._screenToWorld(x, y);
        this._portDrag = {
          fromId: fromNode.id,
          preview: this._portDragPreviewLayout(inputWorld, targetLayout),
          wireEndScreen: { x, y }
        };
        this._draw();
      });
      this._portDrag = null;
      this._draw();
    }
    async _runScript() {
      this._viewMode = "single";
      this._syncScale();
      const root = this._createNode("root", NODE_LAYOUT.root, "Prompt");
      root.setSelected(true);
      root.setOutputVisible(true);
      const rootCenter = this._worldToScreen(
        NODE_LAYOUT.root.x + NODE_LAYOUT.root.w / 2,
        NODE_LAYOUT.root.y + NODE_LAYOUT.root.h / 2
      );
      this._setCursorPos(rootCenter.x + 40, rootCenter.y + 20);
      await this._activity.wait(400);
      await root.typePrompt(ROOT_PROMPT, 32);
      await this._activity.wait(300);
      await this._moveCursorToAnchor(root, "generate", 450);
      const genPt = this._getAnchorPointLayout(root, "generate");
      if (genPt) {
        await this._dragCursor(genPt.x, genPt.y, genPt.x - 44, genPt.y, 600, (_t, e) => {
          const count = Math.min(5, Math.max(0, Math.floor(e * 6)));
          root.setPlungerCount(count);
          root.setPlungerPull(Math.min(44, e * 44));
        });
        root.setPlungerCount(5);
        root.setPlungerPull(44);
        await this._activity.wait(150);
        root.resetPlunger();
      }
      const rootGen = { partialMs: 3e3, partialUrls: ROOT_PARTIALS };
      root.startGeneration(5, ROOT_IMAGES, rootGen);
      await this._activity.wait(optionFinalMs(1, rootGen));
      const dotTour = [1, 2, 3, 4, 3];
      for (const idx of dotTour) {
        await this._moveCursorToAnchor(root, `dot-${idx}`, 350);
        await this._clickCursor();
        if (!root.imageStack.manual) root.selectStackIndex(idx);
        await this._activity.wait(400);
      }
      await this._zoomToAllNodes();
      await this._activity.wait(200);
      await this._dragSpawnNode(root, NODE_LAYOUT.pricing);
      const pricing = this._createNode("pricing", NODE_LAYOUT.pricing, "Lineup page");
      pricing.setSelected(true);
      pricing.setInputVisible(true);
      pricing.setOutputVisible(true);
      root.setSelected(false);
      this._addEdge("root", "pricing");
      await this._activity.wait(300);
      await pricing.typePrompt(LINEUP_PROMPT, 32);
      await this._activity.wait(200);
      await this._moveCursorToAnchor(pricing, "generate", 350);
      await this._clickCursor();
      pricing.startGeneration(3, LINEUP_IMAGES, {
        partialUrls: LINEUP_PARTIALS,
        partialMs: 3e3,
        jitterPartial: 400,
        jitterFinal: 600
      });
      await this._dragSpawnNode(root, NODE_LAYOUT.about);
      const about = this._createNode("about", NODE_LAYOUT.about, "Schedule page");
      about.setSelected(true);
      about.setInputVisible(true);
      root.setSelected(false);
      pricing.setSelected(false);
      this._addEdge("root", "about");
      await this._activity.wait(300);
      await about.typePrompt(SCHEDULE_PROMPT, 32);
      await this._activity.wait(200);
      about.startGeneration(3, SCHEDULE_IMAGES, {
        partialUrls: SCHEDULE_PARTIALS,
        partialMs: 3e3,
        jitterPartial: 400,
        jitterFinal: 600
      });
      await this._activity.wait(7200);
      this._hideCursor();
    }
  };
  if (!customElements.get("diffui-landing-canvas-hero")) {
    customElements.define("diffui-landing-canvas-hero", DiffuiLandingCanvasHero);
  }
})();
