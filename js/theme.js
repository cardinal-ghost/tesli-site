// Day or night colours, chosen before the page is drawn. Shared by the café page's button.
(function () {
  try {
    var t = localStorage.getItem("tesli-theme");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
