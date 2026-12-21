/* ==========================================================
   Hero chapters — Tesli's own take on a scroll-triggered hero.
   The section grows to ~3 screens; its stage sticks under the header
   while you scroll, and every third of the way it moves to the next
   chapter: the photo cross-fades, the kicker and lead swap, and the
   headline lifts off as steam (VapourText) into the next line.
   A gilt I / II / III rail shows where you are and jumps on click.
   Without JS the hero is simply chapter I, as before.
   ========================================================== */
(function () {
  "use strict";

  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function mount(section) {
    if (!section || section.classList.contains("is-chapters")) return null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const header = document.querySelector(".site-header");

    // wrap everything in a sticky stage
    const stage = document.createElement("div");
    stage.className = "hero-stage";
    while (section.firstChild) stage.appendChild(section.firstChild);
    section.appendChild(stage);
    section.classList.add("is-chapters");

    const layers = $$(".hero-layer", stage);
    const kickers = $$(".hero-kickers .kicker", stage);
    const leads = $$(".hero-leads .lead", stage);
    const titles = $$(".vapour-text", stage);
    const nav = stage.querySelector(".hero-progress");
    const buttons = nav ? $$("button", nav) : [];
    const fill = stage.querySelector(".hero-progress-fill");
    const n = Math.max(layers.length, titles.length, 1);
    const vapour = window.VapourText ? VapourText.mount(stage.querySelector(".vapour-title")) : null;

    if (nav) nav.hidden = false;
    layers.forEach((img) => { img.loading = "eager"; });   // all three are needed soon

    let chapter = -1;
    function setChapter(i) {
      if (i === chapter) return;
      chapter = i;
      const mark = (list) => list.forEach((el, k) => {
        el.classList.toggle("is-on", k === i);
        if (list !== layers) k === i ? el.removeAttribute("aria-hidden") : el.setAttribute("aria-hidden", "true");
      });
      mark(layers); mark(kickers); mark(leads); mark(titles);
      buttons.forEach((b, k) => {
        b.classList.toggle("is-on", k === i);
        k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
      });
      section.dataset.chapter = String(i + 1);
      if (vapour) vapour.show(i);
    }

    function headerH() { return header ? header.offsetHeight : 0; }
    function range() { return Math.max(1, section.offsetHeight - stage.offsetHeight); }

    let ticking = false;
    function update() {
      ticking = false;
      const top = section.getBoundingClientRect().top - headerH();
      const p = clamp(-top / range(), 0, 1);
      section.style.setProperty("--p", p.toFixed(4));
      if (fill) fill.style.transform = `scaleY(${p})`;
      setChapter(Math.min(n - 1, Math.floor(p * n)));
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

    function setHeaderVar() {
      document.documentElement.style.setProperty("--header-h", headerH() + "px");
      onScroll();
    }

    buttons.forEach((b, k) => b.addEventListener("click", () => {
      const sectionTop = window.scrollY + section.getBoundingClientRect().top - headerH();
      const y = sectionTop + range() * ((k + 0.12) / n) + (k === 0 ? -range() * 0.12 : 0);
      window.scrollTo({ top: Math.max(0, y), behavior: reduce.matches ? "auto" : "smooth" });
    }));

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", setHeaderVar);
    setHeaderVar();
    update();

    return { setChapter, update };
  }

  window.HeroChapters = { mount };
  const el = document.querySelector("[data-hero-chapters]");
  if (el) window.HeroChapters.instance = mount(el);
})();
