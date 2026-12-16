// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import TasteProfile from "./TasteProfile";

const profileQuery = vi.fn();

// jsdom has no canvas; the radar chart skips drawing when there is no context.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

vi.mock("../providers/trpcClient", () => ({
  trpc: {
    movie: {
      getAiTasteProfile: { useQuery: (...a: unknown[]) => profileQuery(...a) },
      regenerateTasteProfile: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
    },
    useUtils: () => ({ movie: { getAiTasteProfile: { invalidate: vi.fn() } } }),
  },
}));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false, user: { id: 1, name: "Me" } }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <TasteProfile />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  profileQuery.mockReset();
});

describe("TasteProfile build errors", () => {
  it("does not retry a failed build on its own", () => {
    profileQuery.mockReturnValue({ isLoading: false, data: undefined, error: null });
    renderPage();
    expect(profileQuery).toHaveBeenCalledWith(undefined, expect.objectContaining({ retry: false }));
  });

  it("shows the backend's message when the build is refused by the limit", () => {
    profileQuery.mockReturnValue({
      isLoading: false,
      data: undefined,
      error: {
        message: "Your taste profile couldn't be built a moment ago. It will try again in about 6 minutes.",
        data: { code: "TOO_MANY_REQUESTS" },
      },
    });
    renderPage();
    expect(screen.getByRole("status").textContent).toBe(
      "Your taste profile couldn't be built a moment ago. It will try again in about 6 minutes.",
    );
  });

  it("shows a fixed message for other failures", () => {
    profileQuery.mockReturnValue({
      isLoading: false,
      data: undefined,
      error: { message: "connect ECONNREFUSED", data: { code: "INTERNAL_SERVER_ERROR" } },
    });
    renderPage();
    expect(screen.getByRole("status").textContent).toBe(
      "Your taste profile couldn't be built just now. It will try again in about 10 minutes.",
    );
  });

  it("shows no note when the profile loads", () => {
    profileQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        narrative: 70, visual: 60, emotional: 55, pacing: 40, era: 30, breadth: 20,
        topGenres: ["Crime"], topMoods: ["tense"], personality: "Night Owl", summary: "Saved summary.",
      },
    });
    renderPage();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("Night Owl")).toBeTruthy();
  });
});
