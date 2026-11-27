import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { MotionConfig } from "motion/react";
import "./index.css";
import { TRPCProvider } from "./providers/trpc";
import App from "./App.tsx";
import { registerWebMcpTools } from "./lib/webmcp";

// The toast host (sonner) loads after startup; see src/lib/toast.ts.
const Toaster = lazy(() => import("./components/ui/sonner").then((m) => ({ default: m.Toaster })));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <TRPCProvider>
        {/* Respect OS "reduce motion": transforms/layout animations switch off app-wide. */}
        <MotionConfig reducedMotion="user">
          <App />
          <Suspense fallback={null}>
            <Toaster />
          </Suspense>
        </MotionConfig>
      </TRPCProvider>
    </BrowserRouter>
  </StrictMode>,
);

// Fade out the boot splash once the app has painted. Fonts load asynchronously
// (display=swap), so wait for them only briefly: a long wait here delays the
// page's first visible content.
// The production build loads the app CSS without blocking render (see
// vite.config.ts); never reveal the app before that stylesheet is applied.
function appCssReady(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>("link[data-app-css]");
  if (!link) return Promise.resolve();
  return new Promise((resolve) => {
    let poll = 0;
    let cap = 0;
    const done = () => {
      clearInterval(poll);
      clearTimeout(cap);
      resolve();
    };
    const check = () => {
      if (link.rel === "stylesheet" && link.sheet) done();
    };
    poll = window.setInterval(check, 50);
    // Never keep the splash forever if the stylesheet fails.
    cap = window.setTimeout(done, 4000);
    link.addEventListener("load", () => setTimeout(check, 0));
    check();
  });
}

const boot = document.getElementById("boot");
if (boot) {
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  Promise.all([appCssReady(), Promise.race([fontsReady, new Promise((r) => setTimeout(r, 200))])]).then(() =>
    requestAnimationFrame(() => {
      boot.classList.add("hide");
      setTimeout(() => boot.remove(), 400);
    }),
  );
}

// Offer read-only site tools to in-browser AI agents (WebMCP), when supported.
registerWebMcpTools();
