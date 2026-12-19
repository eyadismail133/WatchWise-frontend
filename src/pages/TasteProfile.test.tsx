// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import TasteProfile from "./TasteProfile";

const profileQuery = vi.fn();
const toastError = vi.fn();

type MutationOptions = {
  onError: (error: { message: string; data?: { code?: string } }) => void;
};
let mutationOptions: MutationOptions | undefined;

vi.mock("sonner", () => ({ toast: { error: (m: string) => toastError(m), success: vi.fn() } }));

// jsdom has no canvas; the radar chart skips drawing when there is no context.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

vi.mock("../providers/trpcClient", () => ({
  trpc: {
    movie: {
      getAiTasteProfile: { useQuery: (...a: unknown[]) => profileQuery(...a) },
      regenerateTasteProfile: {
        useMutation: (options: MutationOptions) => {
          mutationOptions = options;
          return { mutate: vi.fn(), isPending: false };
        },
      },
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
  toastError.mockReset();
  mutationOptions = undefined;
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

describe("TasteProfile Regenerate errors", () => {
  const loaded = {
    isLoading: false,
    error: null,
    data: {
      narrative: 70, visual: 60, emotional: 55, pacing: 40, era: 30, breadth: 20,
      topGenres: ["Crime"], topMoods: ["tense"], personality: "Night Owl", summary: "Saved summary.",
    },
  };

  it("says the current profile is kept when Regenerate fails", () => {
    profileQuery.mockReturnValue(loaded);
    renderPage();
    mutationOptions!.onError({ message: "boom", data: { code: "INTERNAL_SERVER_ERROR" } });
    expect(toastError).toHaveBeenCalledWith("Couldn't regenerate just now. Your current profile is kept.");
  });

  it("shows the backend's message when Regenerate is refused by the limit", () => {
    profileQuery.mockReturnValue(loaded);
    renderPage();
    mutationOptions!.onError({
      message: "Your taste profile was just regenerated. Try again in 40 seconds.",
      data: { code: "TOO_MANY_REQUESTS" },
    });
    expect(toastError).toHaveBeenCalledWith("Your taste profile was just regenerated. Try again in 40 seconds.");
  });
});
