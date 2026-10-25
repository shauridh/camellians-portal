import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { DemoPortalProvider } from "./demo/DemoProvider";
import { ToastProvider } from "./components/ToastProvider";
import { PortalApp } from "./app/PortalApp";
import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";
import "./styles-modern.css";
import "./styles-glass.css";

export function mount() {
  const container = document.getElementById("root");
  if (!container) throw new Error("Elemen root tidak ditemukan.");
  createRoot(container).render(
    <StrictMode>
      <ToastProvider>
        <DemoPortalProvider>
          <BrowserRouter>
            <PortalApp />
          </BrowserRouter>
        </DemoPortalProvider>
      </ToastProvider>
    </StrictMode>,
  );
}
