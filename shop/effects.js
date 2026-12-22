// Tesli motion effects, plain JavaScript (no React or build step):
// 1. Vapour text   [data-vapor]          words dissolve into particles, the next word fades in
// 2. Scroll line   [data-scrollline]     a terracotta stroke that draws itself as you scroll
// 3. Elastic gallery .egal               photos stretch open with a springy ease (CSS + tap support)
// 4. Parallax      [data-speed]          layers move at different speeds while scrolling
// 5. GLSL hills    canvas[data-hills]    a moving wireframe landscape behind the top lettering
// All effects switch off for people who ask their system for reduced motion.
// app.js calls TesliFX.mount(viewElement) after every page render.
window.TesliFX = (() => {
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let parallax = [], lines = [], ticking = false;

  /* ---------- 1. vapour text ---------- */
  function vapor(el){
    const words = JSON.parse(el.dataset.vapor || "[]"); if (!words.length) return;
    const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); el.append(cv);
    const ctx = cv.getContext("2d", {willReadFrequently:true});
    const css = getComputedStyle(el);
    const color = css.color, family = css.fontFamily, weight = css.fontWeight || 500;
    const rgb = (color.match(/\d+/g) || [252,249,244]).slice(0,3).map(Number);
    let W = 0, H = 0, dpr = 1, i = 0, state = "fadeIn", t = 0, parts = [], box = null, img = null, raf = 0, visible = false, last = 0, fontPx = 60;

    function layout(){
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return;
      cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      img = ctx.createImageData(cv.width, cv.height);
      sample();
    }
    function fontFor(word){
      let px = Math.min(H*0.62, 150);
      ctx.font = `${weight} ${px*dpr}px ${family}`;
      const w = ctx.measureText(word).width / dpr;
      if (w > W*0.9) px *= W*0.9 / w;
      return px;
    }
    // draw the word once, read its pixels and turn them into particles
    function sample(){
      const word = words[i]; fontPx = fontFor(word);
      ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);
      ctx.font = `${weight} ${fontPx*dpr}px ${family}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color;
      ctx.fillText(word, cv.width/2, cv.height/2);
      const tw = ctx.measureText(word).width;
      box = {l:cv.width/2 - tw/2, w:tw};
      const d = ctx.getImageData(0,0,cv.width,cv.height).data, step = dpr > 1.5 ? 2 : 1;
      parts = [];
      for (let y = 0; y < cv.height; y += step) for (let x = 0; x < cv.width; x += step) {
        const a = d[(y*cv.width + x)*4 + 3];
        if (a > 40) parts.push({x, y, ox:x, a:a/255, vx:0, vy:0, on:false, quick:Math.random() < .3});
      }
      ctx.clearRect(0,0,cv.width,cv.height);
    }
    function text(alpha, clipFrom){
      ctx.save(); ctx.globalAlpha = alpha;
      if (clipFrom != null) { ctx.beginPath(); ctx.rect(clipFrom, 0, cv.width, cv.height); ctx.clip(); }
      ctx.font = `${weight} ${fontPx*dpr}px ${family}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color;
      ctx.fillText(words[i], cv.width/2, cv.height/2); ctx.restore();
    }
    function frame(now){
      raf = 0; if (!el.isConnected) return;
      const dt = Math.min(.05, (now - (last || now))/1000); last = now; t += dt;
      ctx.clearRect(0,0,cv.width,cv.height);
      if (state === "fadeIn") { text(Math.min(1, t/.8)); if (t >= .8) { state = "hold"; t = 0; } }
      else if (state === "hold") { text(1); if (t >= 1.4) { state = "vapor"; t = 0; } }
      else if (state === "vapor") {
        const p = Math.min(1, t/1.8), wave = box.l + box.w*p, spread = fontPx*dpr*.9;
        const buf = new Uint32Array(img.data.buffer); buf.fill(0);
        let alive = 0;
        for (const q of parts) {
          if (!q.on) { if (q.ox <= wave) { const an = Math.random()*Math.PI*2, s = (Math.random()+.4)*spread; q.on = true; q.vx = Math.cos(an)*s*.6 + spread*.5; q.vy = Math.sin(an)*s*.35 - spread*.15; } else { alive++; continue; } }
          q.vx += (Math.random()-.5)*spread*.8*dt*10; q.vy += (Math.random()-.5)*spread*.5*dt*10;
          q.x += q.vx*dt; q.y += q.vy*dt;
          q.a -= dt*(q.quick ? 2.4 : .75);
          if (q.a <= 0) continue; alive++;
          const x = q.x|0, y = q.y|0; if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) continue;
          buf[y*cv.width + x] = ((q.a*255)|0) << 24 | rgb[2] << 16 | rgb[1] << 8 | rgb[0];
        }
        ctx.putImageData(img, 0, 0);
        text(1, wave);
        if (p >= 1 && alive === 0 || t > 5) { i = (i + 1) % words.length; sample(); state = "fadeIn"; t = 0; }
      }
      if (visible) raf = requestAnimationFrame(frame);
    }
    function start(){ if (!el.isConnected) return document.removeEventListener("visibilitychange", start); if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    if (reduced()) { // calm version: words simply change every 3 seconds
      const swap = () => { if (!el.isConnected) return clearInterval(iv); layout(); ctx.clearRect(0,0,cv.width,cv.height); text(1); i = (i + 1) % words.length; };
      const iv = setInterval(swap, 3000); requestAnimationFrame(swap); return;
    }
    new ResizeObserver(() => { layout(); }).observe(el);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(el);
    document.addEventListener("visibilitychange", start);
    document.fonts?.ready.then(() => { if (el.isConnected) layout(); });
  }

  /* ---------- 5. GLSL hills: a wireframe landscape rolling towards you (WebGL) ---------- */
  function hills(cv){
    const gl = cv.getContext("webgl", {antialias:true, premultipliedAlpha:false}); if (!gl) return;
    const vs = `attribute vec2 p; uniform float t, aspect; varying float fog;
      float h(vec2 q){ return sin(q.x*1.1 + t*.35)*.38 + sin(q.y*1.5 - t*.25 + q.x*.6)*.3 + sin((q.x - q.y)*2.6 + t*.5)*.1; }
      void main(){
        float x = p.x*7.0, z = -1.0 - p.y*14.0;
        float y = h(vec2(x*.42, z*.42 - t*.55))*.95 - 1.35;
        fog = smoothstep(15.0, 2.5, -z) * smoothstep(7.5, 4.0, abs(x));
        gl_Position = vec4(x*2.0/aspect, y*2.0 + .28*(-z), 0.0, -z);
      }`;
    const fs = `precision mediump float; uniform vec3 c; varying float fog; void main(){ gl_FragColor = vec4(c, fog*.62); }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const NX = 110, NZ = 70, v = [], ix = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) v.push(i/(NX-1)*2 - 1, j/(NZ-1));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j*NX + i; if (i < NX-1) ix.push(k, k+1); if (j < NZ-1) ix.push(k, k+NX); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(pr, "t"), uA = gl.getUniformLocation(pr, "aspect");
    const rgb = (getComputedStyle(cv).color.match(/\d+/g) || [252,249,244]).slice(0,3).map(n => n/255);
    gl.uniform3f(gl.getUniformLocation(pr, "c"), ...rgb);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0,0,0,0);
    let raf = 0, visible = false, t0 = performance.now();
    function size(){ const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(cv.clientWidth*d); cv.height = Math.round(cv.clientHeight*d); gl.viewport(0, 0, cv.width, cv.height); }
    function draw(now){
      raf = 0; if (!cv.isConnected) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, (now - t0)/1000); gl.uniform1f(uA, cv.width/Math.max(1, cv.height));
      gl.drawElements(gl.LINES, ix.length, gl.UNSIGNED_SHORT, 0);
      if (visible && !reduced() && !document.hidden) raf = requestAnimationFrame(draw);
    }
    const go = () => { if (!raf && cv.isConnected) raf = requestAnimationFrame(draw); };
    new ResizeObserver(() => { size(); go(); }).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe(cv);
    document.addEventListener("visibilitychange", go);
  }

  /* ---------- 2 + 4. scroll line and parallax, one scroll handler ---------- */
  function onScroll(){
    ticking = false;
    const vh = innerHeight;
    for (const el of parallax) {
      if (!el.isConnected) continue;
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const off = (r.top + r.height/2 - vh/2) * Number(el.dataset.speed);
      el.style.transform = `translate3d(0,${off.toFixed(1)}px,0)${el.dataset.scale ? ` scale(${el.dataset.scale})` : ""}`;
    }
    for (const {wrap, path} of lines) {
      if (!wrap.isConnected) continue;
      const r = wrap.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh*.75 - r.top) / (r.height + vh*.1)));
      const len = .08 + p*.92;
      path.style.strokeDasharray = `${len} 1`;
    }
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener("scroll", req, {passive:true});
  addEventListener("resize", req);

  /* ---------- 3. elastic gallery: tap support for touch screens ---------- */
  document.addEventListener("click", e => {
    const p = e.target.closest(".egal figure"); if (!p) return;
    p.parentElement.querySelectorAll("figure").forEach(f => f.classList.toggle("on", f === p));
  });

  function mount(root){
    root.querySelectorAll("[data-hills]").forEach(hills);
    root.querySelectorAll("[data-vapor]").forEach(vapor);
    const still = reduced();
    parallax = still ? [] : [...root.querySelectorAll("[data-speed]")];
    lines = [...root.querySelectorAll("[data-scrollline]")].map(wrap => ({wrap, path:wrap.querySelector("path")}));
    if (still) lines.forEach(l => l.path.style.strokeDasharray = "1 0");
    onScroll();
  }
  return {mount};
})();
