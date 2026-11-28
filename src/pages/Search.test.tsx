// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import Search from "./Search";

const trendingCalls: { input: unknown; enabled: boolean }[] = [];
const peopleCalls: { enabled: boolean }[] = [];
const searchAllCalls: { input: { query: string }; enabled: boolean }[] = [];

vi.mock("../hooks/usePageMeta", () => ({ usePageMeta: () => {} }));
vi.mock("../components/MovieCard", () => ({ MovieCard: ({ title }: { title: { title: string } }) => <div>{title.title}</div> }));
vi.mock("../components/PersonCard", () => ({ PersonCard: ({ name }: { name: string }) => <div>{name}</div> }));
vi.mock("../providers/trpcClient", () => ({
  trpc: {
    movie: {
      trending: {
        useQuery: (input: { mediaType: string }, opts: { enabled: boolean }) => {
          trendingCalls.push({ input, enabled: opts.enabled });
          return { isLoading: false, isError: false, data: { results: [{ id: 1, title: `Trending ${input.mediaType}`, mediaType: "movie" }] } };
        },
      },
      trendingPeople: {
        useQuery: (_input: unknown, opts: { enabled: boolean }) => {
          peopleCalls.push({ enabled: opts.enabled });
          return { isLoading: false, isError: false, data: { results: [{ id: 9, name: "Popular Person", image: null, knownFor: [], knownForDepartment: "Acting" }] } };
        },
      },
      searchAll: {
        useQuery: (input: { query: string }, opts: { enabled: boolean }) => {
          searchAllCalls.push({ input, enabled: opts.enabled });
          return { isLoading: false, isError: false, data: { titles: [], people: [] } };
        },
      },
      searchTitles: { useQuery: () => ({ isLoading: true }) },
      searchPeople: { useQuery: () => ({ isLoading: true }) },
    },
  },
}));

/** Stands in for the navbar quick search: changes the URL while Search stays mounted. */
function NavigatorProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/search?q=arrival&tab=tv")}>
      external search
    </button>
  );
}

const renderSearch = (url = "/search") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <NavigatorProbe />
      <Routes>
        <Route path="/search" element={<Search />} />
      </Routes>
    </MemoryRouter>,
  );

describe("Search filters", () => {
  beforeEach(() => {
    trendingCalls.length = 0;
    peopleCalls.length = 0;
    searchAllCalls.length = 0;
    sessionStorage.clear();
    localStorage.clear();
  });
  afterEach(cleanup);

  it("applies the type filter to popular titles before anything is typed", () => {
    renderSearch();
    expect(screen.getByText("Popular right now")).not.toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: /TV/ }));
    expect(screen.getByText("Popular shows right now")).not.toBeNull();
    expect(trendingCalls.at(-1)).toEqual({ input: { timeWindow: "day", mediaType: "tv" }, enabled: true });
    expect(screen.getByText("Trending tv")).not.toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: /People/ }));
    expect(screen.getByText("Popular people right now")).not.toBeNull();
    expect(peopleCalls.at(-1)).toEqual({ enabled: true });
    expect(trendingCalls.at(-1)?.enabled).toBe(false);
    expect(screen.getByText("Popular Person")).not.toBeNull();
  });

  it("reads the filter from the URL and ignores unknown values", () => {
    renderSearch("/search?tab=movie");
    expect(screen.getByRole("tab", { name: /Movies/ }).getAttribute("aria-selected")).toBe("true");
    cleanup();
    renderSearch("/search?tab=bogus");
    expect(screen.getByRole("tab", { name: /All/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("follows a new query in the URL while the page stays open", () => {
    renderSearch("/search?q=dune");
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("dune");
    fireEvent.click(screen.getByRole("button", { name: "external search" }));
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("arrival");
    expect(screen.getByRole("tab", { name: /TV/ }).getAttribute("aria-selected")).toBe("true");
  });
});
