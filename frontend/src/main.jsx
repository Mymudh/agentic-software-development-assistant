import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

/* ---------- Fit page to the screen ----------
   The design looks right at ~1700px wide. On smaller viewports
   (laptops, or Windows display scaling of 125-150%) the whole page
   is scaled down proportionally, so it looks the same everywhere. */
const DESIGN_WIDTH = 1700; // width the layout was designed for
const MIN_WIDTH = 1101;    // below this, the normal tablet/mobile layout is used
const MIN_ZOOM = 0.65;     // never shrink below this

function fitToScreen() {
  const root = document.documentElement;

  root.style.zoom = ""; // measure the real viewport first
  const width = window.innerWidth;

  if (width >= MIN_WIDTH && width < DESIGN_WIDTH) {
    const zoom = Math.max(MIN_ZOOM, (width - 20) / DESIGN_WIDTH);
    root.style.zoom = String(zoom);
  }
}

fitToScreen();
window.addEventListener("resize", fitToScreen);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);