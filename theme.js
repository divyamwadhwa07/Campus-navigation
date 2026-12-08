(function () {
  "use strict";
  var root = document.documentElement;
  var toggle = document.getElementById("themeToggle");
  var panel = document.querySelector(".panel");
  var openButton = document.getElementById("openPanel");
  var closeButton = document.getElementById("closePanel");
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    var dark = theme === "dark";
    root.dataset.theme = theme;
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    toggle.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
    toggle.querySelector(".theme-label").textContent = dark ? "Light mode" : "Dark mode";
    metaTheme.setAttribute("content", dark ? "#171c1a" : "#f6f7f5");
    try { localStorage.setItem("campus-map-theme", theme); } catch (error) {}
  }

  var initialTheme = "light";
  try { initialTheme = localStorage.getItem("campus-map-theme") || "light"; } catch (error) {}
  applyTheme(initialTheme === "dark" ? "dark" : "light");
  toggle.addEventListener("click", function () {
    applyTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });

  openButton.addEventListener("click", function () {
    openButton.setAttribute("aria-expanded", "true");
  });
  closeButton.addEventListener("click", function () {
    openButton.setAttribute("aria-expanded", "false");
  });
  document.getElementById("homeLink").addEventListener("click", function () {
    if (window.matchMedia("(min-width: 761px)").matches) {
      panel.classList.remove("panel-open");
      openButton.setAttribute("aria-expanded", "false");
    }
  });
}());
