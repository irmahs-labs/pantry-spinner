import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./app";

// The fonts are served from the app itself, never from Google Fonts: Latin
// and Latin Extended (French's œ), in the weights the styles use.
import "@fontsource/fredoka/latin-400.css";
import "@fontsource/fredoka/latin-ext-400.css";
import "@fontsource/fredoka/latin-500.css";
import "@fontsource/fredoka/latin-ext-500.css";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/fredoka/latin-ext-600.css";
import "@fontsource/nunito-sans/latin-400.css";
import "@fontsource/nunito-sans/latin-ext-400.css";
import "@fontsource/nunito-sans/latin-700.css";
import "@fontsource/nunito-sans/latin-ext-700.css";
import "@fontsource/nunito-sans/latin-900.css";
import "@fontsource/nunito-sans/latin-ext-900.css";
import "./styles.css";

const root = document.querySelector("#root");

if (!root) {
  throw new Error("index.html has no #root element to render the app into.");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
