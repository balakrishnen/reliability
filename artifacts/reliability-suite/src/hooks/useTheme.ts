import { useState, useEffect } from "react";

export function useTheme() {
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem("reliasuite-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("reliasuite-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("reliasuite-theme", "light");
    }
  }, [isDark]);

  return { isDark, toggle: () => setIsDark(d => !d) };
}
