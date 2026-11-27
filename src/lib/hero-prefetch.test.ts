// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { takeHeroPrefetch } from "./hero-prefetch";

const url = "https://api.example.com/api/trpc/movie.trending?input=%7B%7D";

describe("takeHeroPrefetch", () => {
  afterEach(() => {
    delete window.__wwHeroPrefetch;
  });

  it("hands over the prefetched response once for the exact URL", async () => {
    const response = Promise.resolve(new Response("{}"));
    window.__wwHeroPrefetch = { url, response };

    expect(takeHeroPrefetch(`${url}&x=1`)).toBeUndefined();
    expect(takeHeroPrefetch(url)).toBe(response);
    expect(takeHeroPrefetch(url)).toBeUndefined();
  });

  it("does nothing when no prefetch was started", () => {
    expect(takeHeroPrefetch(url)).toBeUndefined();
  });
});
