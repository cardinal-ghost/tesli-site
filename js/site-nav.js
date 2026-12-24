// The "More" sheet, and what the café page and the shop need to know about each other's cart.
window.SiteNav = (function () {
  "use strict";
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
  const count = (lines) => (Array.isArray(lines) ? lines : []).reduce((n, l) => n + (Number(l.qty) || 0), 0);

  const sheet = document.getElementById("more-sheet");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-more]")) { sheet.showModal(); return; }
    // close on ✕, on a link, and on the dark area around the sheet
    if (sheet.open && (e.target === sheet || e.target.closest("[data-more-close], .more-sheet a"))) sheet.close();
  });

  return {
    shopCartCount: () => count((read("tesli-shop") || {}).cart),
    cafeCartCount: () => count(read("tesli-cart"))
  };
})();
