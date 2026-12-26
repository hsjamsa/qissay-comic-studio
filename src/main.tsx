import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource/noto-nastaliq-urdu/arabic-400.css";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Application root was not found.");

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
