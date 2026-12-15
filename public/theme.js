(() => {
  const key = "tlr-color-mode";
  const root = document.documentElement;
  const eventName = "tlr-theme-change";
  let panelActive = false;
  let choice;
  try { choice = localStorage.getItem(key); } catch {}

  function apply() {
    // The initial loader renders before the panel mounts.
    root.dataset.loadingTheme = choice === "dark" ? "dark" : "light";
    const mode = panelActive && choice === "dark" ? "dark" : "light";
    if (root.dataset.theme === mode) return;
    root.dataset.theme = mode;
    window.dispatchEvent(new Event(eventName));
  }

  function toggle() {
    if (!panelActive) return;
    choice = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(key, choice); } catch {}
    apply();
  }

  window.addEventListener("tlr-toggle-theme", toggle);
  window.addEventListener("tlr-panel-theme", (event) => {
    panelActive = event.detail === true;
    apply();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      choice = event.newValue;
      apply();
    }
  });
  apply();
})();
