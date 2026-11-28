// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { useHistoryState } from "./useHistoryState";

function Counter() {
  const [pages, setPages] = useHistoryState("pages", 1);
  return (
    <button type="button" onClick={() => setPages((p) => p + 1)}>
      pages {pages}
    </button>
  );
}

const makeRouter = () =>
  createMemoryRouter(
    [
      { path: "/list", element: <Counter /> },
      { path: "/detail", element: <p>detail</p> },
    ],
    { initialEntries: ["/list"] },
  );

describe("useHistoryState", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(cleanup);

  it("restores the value when you come back to the same history entry", async () => {
    const router = makeRouter();
    render(<RouterProvider router={router} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").textContent).toBe("pages 3");

    await act(() => router.navigate("/detail"));
    await act(() => router.navigate(-1));
    expect(screen.getByRole("button").textContent).toBe("pages 3");
  });

  it("starts fresh on a new visit to the same URL", async () => {
    const router = makeRouter();
    render(<RouterProvider router={router} />);
    fireEvent.click(screen.getByRole("button"));

    await act(() => router.navigate("/detail"));
    await act(() => router.navigate("/list"));
    expect(screen.getByRole("button").textContent).toBe("pages 1");
  });
});
