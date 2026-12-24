/* ==========================================================
   Parallax scene — a plain-JS version of "Parallax Scrolling"
   by Osmo (https://www.osmo.supply/).
   Dusk over old Tbilisi, seen from the café balcony. As the page
   scrolls, the sky, the old town, the name and the balcony move at
   different speeds. Lenis smooths the mouse wheel for the whole page.
   Without JS, or with "reduce motion" on, the scene stands still.

   The original uses GSAP ScrollTrigger. It re-measures the page while
   it loads, which cut off the smooth jumps of the I / II / III buttons
   in the hero, so the position is read directly here instead.
   ========================================================== */
(function () {
  "use strict";

  // how far each layer lags behind the page, in % of its own height
  const LAG = { 1: 70, 2: 55, 3: 40, 4: 10 };   // sky, old town, the name, balcony

  const scene = document.querySelector("[data-parallax-layers]");
  if (!scene) return;
  const layers = Array.from(scene.querySelectorAll("[data-parallax-layer]"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lenis = null, ticking = false;

  function update() {
    ticking = false;
    const box = scene.getBoundingClientRect();
    // 0 when the scene's top meets the top of the window, 1 when it has scrolled out
    const p = reduce.matches ? 0 : Math.min(1, Math.max(0, -box.top / box.height));
    layers.forEach((el) => {
      el.style.transform = p ? `translate3d(0, ${(p * LAG[el.dataset.parallaxLayer]).toFixed(3)}%, 0)` : "";
    });
  }
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  function setMotion() {
    if (lenis) { lenis.destroy(); lenis = null; }
    if (!reduce.matches && window.Lenis) {
      lenis = new Lenis({
        autoRaf: true,
        // the page stays put while the cart or account drawer is open
        prevent: () => !!document.querySelector(".drawer.open")
      });
    }
    queue();
  }

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  reduce.addEventListener("change", setMotion);
  setMotion();
})();
