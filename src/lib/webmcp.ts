// WebMCP (https://webmachinelearning.github.io/webmcp/): lets AI agents running
// in the visitor's browser call a few read-only site tools instead of scraping
// the page. Does nothing in browsers without `navigator.modelContext`.
import { apiUrl } from "./api-url";

interface ToolResult {
  content: { type: "text"; text: string }[];
}

interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
}

interface ModelContext {
  registerTool?: (tool: WebMcpTool) => unknown;
  provideContext?: (context: { tools: WebMcpTool[] }) => unknown;
}

interface TitleSummary {
  id: number;
  title: string;
  mediaType?: string;
  releaseDate?: string | null;
  rating?: number;
  description?: string;
}

async function callPublicQuery(path: string, input: unknown): Promise<unknown> {
  const url = `${apiUrl}/api/trpc/${path}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`WatchWise API returned ${response.status}`);
  const body = (await response.json()) as { result?: { data?: { json?: unknown } } };
  return body.result?.data?.json;
}

function describe(results: TitleSummary[]): ToolResult {
  const origin = typeof location === "undefined" ? "" : location.origin;
  const lines = results.slice(0, 10).map((t) => {
    const type = t.mediaType === "tv" ? "tv" : "movie";
    const year = t.releaseDate?.slice(0, 4) ?? "n/a";
    return `- ${t.title} (${type}, ${year}, rating ${t.rating ?? "n/a"}): ${origin}/title/${type}/${t.id}`;
  });
  return { content: [{ type: "text", text: lines.length ? lines.join("\n") : "No titles found." }] };
}

const tools: WebMcpTool[] = [
  {
    name: "search_titles",
    description: "Search WatchWise for movies or TV shows by name. Returns up to 10 matches with links.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Title or keywords to search for" },
        mediaType: { type: "string", enum: ["movie", "tv"], description: "Movies or TV shows" },
      },
      required: ["query", "mediaType"],
    },
    async execute(input) {
      const data = (await callPublicQuery("movie.searchTitles", {
        query: String(input.query ?? ""),
        mediaType: input.mediaType === "tv" ? "tv" : "movie",
      })) as { results?: TitleSummary[] } | undefined;
      return describe(data?.results ?? []);
    },
  },
  {
    name: "get_trending",
    description: "List the movies and TV shows trending today or this week on WatchWise.",
    inputSchema: {
      type: "object",
      properties: {
        timeWindow: { type: "string", enum: ["day", "week"], description: "Trending today or this week" },
        mediaType: { type: "string", enum: ["all", "movie", "tv"] },
      },
    },
    async execute(input) {
      const data = (await callPublicQuery("movie.trending", {
        timeWindow: input.timeWindow === "week" ? "week" : "day",
        mediaType: input.mediaType === "movie" || input.mediaType === "tv" ? input.mediaType : "all",
      })) as { results?: TitleSummary[] } | undefined;
      return describe(data?.results ?? []);
    },
  },
];

export function registerWebMcpTools(): boolean {
  const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  if (!modelContext) return false;
  if (modelContext.provideContext) {
    modelContext.provideContext({ tools });
  } else if (modelContext.registerTool) {
    for (const tool of tools) modelContext.registerTool(tool);
  } else {
    return false;
  }
  return true;
}
