type EntryModule = { mount: () => void };

const rawMode = import.meta.env.VITE_APP_MODE;
const mode = rawMode ?? "preview";

function renderFatal(message: string) {
  const root = document.getElementById("root");
  if (!root) return;
  root.innerHTML = "";
  const box = document.createElement("div");
  box.className = "splash";
  const title = document.createElement("h1");
  title.textContent = "Portal tidak dapat dimuat";
  const detail = document.createElement("p");
  detail.setAttribute("role", "alert");
  detail.textContent = message;
  box.append(title, detail);
  root.append(box);
}

async function bootstrap() {
  if (mode !== "preview" && mode !== "production") {
    renderFatal(`VITE_APP_MODE tidak dikenal: "${mode}". Gunakan "preview" atau "production".`);
    return;
  }

  const entry: EntryModule =
    mode === "production"
      ? await import("./main.prod")
      : await import("./main.preview");

  entry.mount();

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    const register = () => {
      void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
        console.warn("Service worker gagal didaftarkan:", error);
      });
    };
    // Entry modules load asynchronously after a dynamic import, so the load
    // event may already have fired by the time we get here.
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  renderFatal(
    error instanceof Error ? error.message : "Terjadi kesalahan saat memuat aplikasi.",
  );
});
