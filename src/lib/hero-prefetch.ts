// index.html starts the home hero's trending request before the app's
// JavaScript has loaded (see the inline script there). The tRPC link hands
// that in-flight response to React Query instead of sending a second request.

interface HeroPrefetch {
  url: string;
  response: Promise<Response>;
}

declare global {
  interface Window {
    __wwHeroPrefetch?: HeroPrefetch;
  }
}

/** Returns the prefetched response once, when the URL matches exactly. */
export function takeHeroPrefetch(url: string): Promise<Response> | undefined {
  const prefetch = typeof window === "undefined" ? undefined : window.__wwHeroPrefetch;
  if (!prefetch || prefetch.url !== url) return undefined;
  delete window.__wwHeroPrefetch;
  return prefetch.response;
}
