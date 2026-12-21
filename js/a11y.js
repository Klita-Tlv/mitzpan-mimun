/* תפריט הנגישות. ההגדרות חלות עד רענון העמוד ולא נשמרות בדפדפן. */
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const panel = $("a11y"), open = $("a11y-open");
  const sizes = [90, 100, 115, 130, 150, 175, 200];
  let size = 1;

  const show = on => { panel.hidden = !on; open.setAttribute("aria-expanded", on); if (on) $("size-up").focus(); };
  const setSize = i => {
    size = Math.max(0, Math.min(sizes.length - 1, i));
    root.style.fontSize = sizes[size] + "%";
    $("size-now").textContent = sizes[size] + "%";
  };
  const label = b => { b.dataset.state = MIMUN.say(b.getAttribute("aria-pressed") === "true" ? MIMUN.text.on : MIMUN.text.off); };
  const setMode = (b, on) => { b.setAttribute("aria-pressed", on); label(b); root.classList.toggle(b.dataset.mode, on); };

  open.addEventListener("click", () => show(panel.hidden));
  $("a11y-close").addEventListener("click", () => { show(false); open.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { show(false); open.focus(); } });
  document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target) && !open.contains(e.target)) show(false); });
  $("size-up").addEventListener("click", () => setSize(size + 1));
  $("size-down").addEventListener("click", () => setSize(size - 1));
  const switches = document.querySelectorAll(".switch");
  MIMUN.refreshA11y = () => switches.forEach(label);
  switches.forEach(b => b.addEventListener("click", () => setMode(b, b.getAttribute("aria-pressed") !== "true")));
  $("a11y-reset").addEventListener("click", () => { setSize(1); switches.forEach(b => setMode(b, false)); });
}
