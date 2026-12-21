/* ==========================================================
   Vapour text — Tesli's own take on the "vapour text" idea:
   a headline drawn on canvas that lifts off like steam from a cup,
   left to right, then condenses the next line out of the mist.

   VapourText.mount(h1) uses the h1's .vapour-text spans as the lines
   (their text stays in the DOM for screen readers and translation).
   Returns { show(index), relayout(), destroy() }.
   ========================================================== */
(function () {
  "use strict";

  const GAP = 2;          // css px between sampled particles
  const OUT_MS = 1000;    // steam lifting off
  const IN_MS = 950;      // next line condensing
  const WIPE_MS = 320;    // left-to-right spread of the start times

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  function mount(h1) {
    if (!h1) return null;
    const spans = Array.from(h1.querySelectorAll(".vapour-text"));
    if (!spans.length) return null;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = document.createElement("canvas");
    canvas.className = "vapour-canvas";
    canvas.setAttribute("aria-hidden", "true");
    h1.appendChild(canvas);
    h1.classList.add("is-vapour");
    const ctx = canvas.getContext("2d");

    let W = 0, H = 0, dpr = 1, font = "", color = "#000", lh = 40, fontPx = 40;
    let layouts = [];       // per line: { lines:[], top }
    let samples = [];       // per line: cached particle targets
    let current = 0;        // index shown at rest
    let target = 0;         // index we are heading to
    let phase = "idle";     // idle | out | in
    let from = 0;           // index being vaporised
    let t0 = 0, raf = 0, parts = [];

    /* ---------- measuring ---------- */
    function wrap(text, maxW) {
      const words = text.split(/\s+/).filter(Boolean);
      const lines = [];
      let line = "";
      words.forEach((w) => {
        const test = line ? line + " " + w : w;
        if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = w; }
        else line = test;
      });
      if (line) lines.push(line);
      return lines.length ? lines : [""];
    }

    function relayout() {
      const cs = getComputedStyle(h1);
      fontPx = parseFloat(cs.fontSize) || 40;
      lh = parseFloat(cs.lineHeight) || fontPx * 1.15;
      font = `${cs.fontStyle} ${cs.fontWeight} ${fontPx}px ${cs.fontFamily}`;
      color = cs.color;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(10, h1.clientWidth);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = font;
      const raw = spans.map((s) => wrap(s.textContent.trim(), W));
      const maxLines = Math.max(...raw.map((l) => l.length));
      H = Math.ceil(maxLines * lh + fontPx * 0.25);
      layouts = raw.map((lines) => ({ lines, top: ((maxLines - lines.length) * lh) / 2 }));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      samples = [];
      cancelAnimationFrame(raf);
      phase = "idle";
      current = target;
      drawCrisp(current, 1);
    }

    function textAt(c, i) {
      const L = layouts[i];
      if (!L) return;
      c.font = font;
      c.textAlign = "center";
      c.textBaseline = "middle";
      L.lines.forEach((line, n) => c.fillText(line, W / 2, L.top + n * lh + lh / 2 + fontPx * 0.06));
    }

    function drawCrisp(i, alpha, clipFrom) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (alpha === 1 && clipFrom == null) ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (clipFrom != null) { ctx.beginPath(); ctx.rect(clipFrom, 0, W - clipFrom, H); ctx.clip(); }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      textAt(ctx, i);
      ctx.restore();
    }

    // sample the line into particle targets (cached until the next relayout)
    function sample(i) {
      if (samples[i]) return samples[i];
      const off = document.createElement("canvas");
      off.width = canvas.width; off.height = canvas.height;
      const c = off.getContext("2d", { willReadFrequently: true });
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#000";
      textAt(c, i);
      const data = c.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(1, Math.round(GAP * dpr));
      const pts = [];
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (data[(y * off.width + x) * 4 + 3] > 110) pts.push(x / dpr, y / dpr);
        }
      }
      samples[i] = pts;
      return pts;
    }

    /* ---------- particles ---------- */
    function buildOut(i) {
      const pts = sample(i), out = [];
      for (let k = 0; k < pts.length; k += 2) {
        const x = pts[k], y = pts[k + 1];
        out.push({ x, y, d: (x / W) * WIPE_MS + rnd(0, 120), vx: rnd(0.25, 1.1), vy: -rnd(0.45, 1.35), ph: rnd(0, 6.28) });
      }
      return out;
    }
    function buildIn(i) {
      const pts = sample(i), out = [];
      for (let k = 0; k < pts.length; k += 2) {
        const x = pts[k], y = pts[k + 1];
        out.push({ x, y, d: (x / W) * WIPE_MS + rnd(0, 140), ox: -rnd(0.15, 0.9), oy: rnd(0.25, 0.9), ph: rnd(0, 6.28) });
      }
      return out;
    }

    function frame(now) {
      const el = now - t0;
      const spread = fontPx * 1.5;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = color;

      if (phase === "out") {
        // the part of the line the steam hasn't reached yet stays crisp
        const front = ((el - 60) / WIPE_MS) * W;
        if (front < W) drawCrisp(from, 1, Math.max(0, front));
        ctx.fillStyle = color;
        const life = OUT_MS - WIPE_MS - 120;
        for (const p of parts) {
          const t = clamp((el - p.d) / life, 0, 1);
          if (t <= 0) { if (p.x < front) { ctx.globalAlpha = 1; ctx.fillRect(p.x, p.y, GAP, GAP); } continue; }
          if (t >= 1) continue;
          const e = t * t;
          const x = p.x + p.vx * e * spread + Math.sin(p.ph + t * 7) * 5 * t;
          const y = p.y + p.vy * e * spread;
          const s = GAP * (1 + t * 1.6);
          ctx.globalAlpha = Math.pow(1 - t, 1.6) * 0.9;
          ctx.fillRect(x, y, s, s);
        }
        ctx.globalAlpha = 1;
        if (el >= OUT_MS) { phase = "in"; t0 = now; parts = buildIn(target); parts.__idx = target; }
      } else if (phase === "in") {
        const g = clamp(el / IN_MS, 0, 1);
        const crisp = clamp((g - 0.72) / 0.28, 0, 1);
        const life = IN_MS - WIPE_MS - 140;
        for (const p of parts) {
          const t = clamp((el - p.d) / life, 0, 1);
          if (t <= 0) continue;
          const e = 1 - Math.pow(1 - t, 3);
          const x = p.x + p.ox * spread * (1 - e) + Math.sin(p.ph + t * 6) * 4 * (1 - t);
          const y = p.y + p.oy * spread * 0.6 * (1 - e);
          ctx.globalAlpha = e * (1 - crisp * 0.95);
          ctx.fillRect(x, y, GAP, GAP);
        }
        ctx.globalAlpha = 1;
        if (crisp > 0) drawCrisp(target, crisp, 0);
        if (el >= IN_MS) { phase = "idle"; current = target; parts = []; drawCrisp(current, 1); return; }
      }
      raf = requestAnimationFrame(frame);
    }

    function show(i) {
      i = clamp(i | 0, 0, spans.length - 1);
      if (i === target) return;
      target = i;
      if (reduce.matches || !layouts.length) {
        cancelAnimationFrame(raf); phase = "idle"; current = i; drawCrisp(i, 1); return;
      }
      if (phase === "out") return;                 // the next condense picks up the new target
      from = phase === "in" ? parts.__idx : current;
      cancelAnimationFrame(raf);
      phase = "out"; t0 = performance.now(); parts = buildOut(from);
      raf = requestAnimationFrame(frame);
    }

    /* ---------- keep in step with fonts, size, theme and language ---------- */
    let pend = 0;
    const later = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(relayout); };
    const ro = "ResizeObserver" in window ? new ResizeObserver(later) : null;
    if (ro) ro.observe(h1); else window.addEventListener("resize", later);
    const mo = new MutationObserver(later);
    spans.forEach((s) => mo.observe(s, { childList: true, characterData: true, subtree: true }));
    // the page fades its colours over ~0.5 s, so read the ink again once that has finished
    const afterFade = () => { setTimeout(later, 40); setTimeout(later, 650); };
    const themeMo = new MutationObserver(afterFade);
    themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "lang"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMq = afterFade;
    mq.addEventListener ? mq.addEventListener("change", onMq) : mq.addListener(onMq);
    if (document.fonts) { document.fonts.ready.then(later); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", later); }

    relayout();

    return {
      show,
      relayout,
      destroy() {
        cancelAnimationFrame(raf); ro && ro.disconnect(); mo.disconnect(); themeMo.disconnect();
        canvas.remove(); h1.classList.remove("is-vapour");
      },
    };
  }

  window.VapourText = { mount };
})();
