(function () {
  try {
    var t = localStorage.getItem("dont_get_rekt_theme");
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  } catch (e) {}
})();
