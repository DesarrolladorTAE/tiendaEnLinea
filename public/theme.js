(() => {
  const key = "tlr-color-mode";
  const preference = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const eventName = "tlr-theme-change";
  let choice;
  try { choice = localStorage.getItem(key); } catch {}

  function apply() {
    const mode = choice === "dark" || choice === "light" ? choice : preference.matches ? "dark" : "light";
    if (root.dataset.theme === mode) return;
    root.dataset.theme = mode;
    window.dispatchEvent(new Event(eventName));
  }

  function toggle() {
    choice = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(key, choice); } catch {}
    apply();
  }

  window.addEventListener("tlr-toggle-theme", toggle);
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      choice = event.newValue;
      apply();
    }
  });
  preference.addEventListener("change", apply);
  apply();

  document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("root")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tlr-theme-toggle tlr-theme-floating";
    function updateLabel() {
      const dark = root.dataset.theme === "dark";
      button.textContent = dark ? "☀" : "☾";
      button.title = dark ? "Activar tema claro" : "Activar tema oscuro";
      button.setAttribute("aria-label", button.title);
    }
    button.addEventListener("click", toggle);
    window.addEventListener(eventName, updateLabel);
    updateLabel();
    document.body.appendChild(button);
  });
})();
