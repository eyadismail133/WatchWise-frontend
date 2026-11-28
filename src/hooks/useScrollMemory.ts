import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";

const STORAGE_KEY = "watchwise:scroll";
const MAX_ENTRIES = 50;
/** How long to keep trying while lazy pages and queries grow the document. */
const RESTORE_TIMEOUT_MS = 2500;

type Positions = Record<string, number>;

function read(): Positions {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Positions) : {};
  } catch {
    return {};
  }
}

function write(positions: Positions) {
  try {
    const keys = Object.keys(positions);
    // Keep the newest entries only; insertion order is history order.
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) delete positions[k];
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // Storage full or blocked: fall back to scrolling to the top.
  }
}

/** Scroll to `y`, retrying until the page is tall enough or the user scrolls themselves. */
export function restoreScroll(y: number, timeoutMs = RESTORE_TIMEOUT_MS) {
  const started = performance.now();
  let cancelled = false;
  const cancel = () => {
    cancelled = true;
  };
  window.addEventListener("wheel", cancel, { once: true, passive: true });
  window.addEventListener("touchstart", cancel, { once: true, passive: true });
  window.addEventListener("keydown", cancel, { once: true });

  const done = () => {
    window.removeEventListener("wheel", cancel);
    window.removeEventListener("touchstart", cancel);
    window.removeEventListener("keydown", cancel);
  };

  const step = () => {
    if (cancelled) return done();
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.min(y, Math.max(0, maxY)), left: 0, behavior: "instant" });
    if (maxY >= y || performance.now() - started > timeoutMs) return done();
    requestAnimationFrame(step);
  };
  step();
}

/**
 * Remembers the scroll position of each history entry. A new page (link,
 * push) starts at the top; Back/Forward returns to where you were.
 * Returns the callback for AnimatePresence's onExitComplete, which runs once
 * the old page has left and the new one is mounting.
 */
export function useScrollMemory() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef<Positions>({});
  const activeKey = useRef(location.key);
  const activePath = useRef(location.pathname);
  const transitioning = useRef(false);

  useEffect(() => {
    positions.current = read();
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  // Record the active entry's position as the user scrolls.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (transitioning.current || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (transitioning.current) return;
        positions.current[activeKey.current] = window.scrollY;
      });
    };
    const persist = () => write(positions.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", persist);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", persist);
      cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    if (location.key === activeKey.current) return;
    // Freeze the old entry's position before the exit animation or scroll reset changes it.
    positions.current[activeKey.current] = window.scrollY;
    write(positions.current);

    if (location.pathname === activePath.current) {
      // Same page, new URL (filters, tabs): no page transition, keep the scroll.
      activeKey.current = location.key;
      positions.current[location.key] = window.scrollY;
      return;
    }
    transitioning.current = true;
  }, [location.key, location.pathname]);

  return useCallback(() => {
    activeKey.current = location.key;
    activePath.current = location.pathname;
    transitioning.current = false;
    const saved = positions.current[location.key];
    if (navigationType === "POP" && typeof saved === "number" && saved > 0) {
      restoreScroll(saved);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [location.key, location.pathname, navigationType]);
}
