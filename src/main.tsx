import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
// Imported for its side effects: it applies the saved theme and keeps following the system.
import "./store/theme.store";
import { AppProviders } from "./providers/AppProviders";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>
);
