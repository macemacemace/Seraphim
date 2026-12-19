import { useState } from "react";
import SunIcon from "../icons/SunIcon";
import MoonIcon from "../icons/MoonIcon";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(
    document.documentElement.dataset.theme || "light",
  );
  const [animate, setAnimate] = useState(false);

  function toggle() {
    const html = document.documentElement;
    html.classList.add("theme-fade");
    setTimeout(() => {
      html.classList.remove("theme-fade");
    }, 400);
    let next = "dark";
    if (theme === "dark") {
      next = "light";
    }
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
    setAnimate(true);
  }

  let label = "Switch to dark mode";
  if (theme === "dark") {
    label = "Switch to light mode";
  }

  let iconClass = "theme-icon";
  if (animate) {
    iconClass = "theme-icon rise";
  }
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <span key={theme} className={iconClass}>
        {theme === "dark" && <SunIcon />}
        {theme === "light" && <MoonIcon />}
      </span>
    </button>
  );
}
