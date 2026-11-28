// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { WatchProviders } from "./WatchProviders";

const provider = (id: number, name: string) => ({ id, name, logo: null, priority: id });

const base = {
  region: "US",
  link: "https://www.themoviedb.org/movie/1/watch?locale=US",
  stream: [provider(8, "Netflix")],
  rent: [provider(2, "Apple TV")],
  buy: [],
  free: [provider(73, "Tubi TV")],
};

afterEach(cleanup);

describe("WatchProviders", () => {
  it("lists free offers first as a highlighted Watch free group", () => {
    render(<WatchProviders providers={base} />);

    const groups = screen.getAllByTestId(/^provider-group-/);
    expect(groups.map((g) => g.dataset.testid)).toEqual([
      "provider-group-free",
      "provider-group-stream",
      "provider-group-rent",
    ]);
    expect(screen.getByText("Watch free")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Watch free on Tubi TV" })).toBeTruthy();
  });

  it("keeps the free group first in the compact hero strip", () => {
    render(<WatchProviders providers={base} compact />);

    expect(screen.getAllByTestId(/^provider-group-/)[0]?.dataset.testid).toBe("provider-group-free");
    expect(screen.queryByText(/library card/)).toBeNull();
  });

  it("omits the Watch free group when no free offer exists", () => {
    render(<WatchProviders providers={{ ...base, free: [] }} />);

    expect(screen.queryByTestId("provider-group-free")).toBeNull();
    expect(screen.queryByText("Watch free")).toBeNull();
    expect(screen.getByRole("link", { name: "Stream on Netflix" })).toBeTruthy();
  });
});
