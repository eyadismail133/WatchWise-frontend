// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerWebMcpTools } from "./webmcp";

type Tool = { name: string; execute: (input: Record<string, unknown>) => Promise<{ content: { text: string }[] }> };

afterEach(() => {
  delete (navigator as { modelContext?: unknown }).modelContext;
  vi.unstubAllGlobals();
});

describe("registerWebMcpTools", () => {
  it("does nothing in browsers without WebMCP", () => {
    expect(registerWebMcpTools()).toBe(false);
  });

  it("offers a search tool that returns title links from the public API", async () => {
    let tools: Tool[] = [];
    (navigator as { modelContext?: unknown }).modelContext = {
      provideContext: (context: { tools: Tool[] }) => {
        tools = context.tools;
      },
    };
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () =>
      new Response(
        JSON.stringify({
          result: { data: { json: { results: [{ id: 550, title: "Fight Club", mediaType: "movie", releaseDate: "1999-10-15", rating: 8.4 }] } } },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(registerWebMcpTools()).toBe(true);
    expect(tools.map((t) => t.name)).toEqual(["search_titles", "get_trending"]);

    const result = await tools[0].execute({ query: "fight club", mediaType: "movie" });
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/trpc/movie.searchTitles?input=");
    expect(result.content[0].text).toContain("Fight Club (movie, 1999, rating 8.4)");
    expect(result.content[0].text).toContain("/title/movie/550");
  });
});
