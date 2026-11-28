// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ReactionBar } from "./ReactionBar";

const authState = { isAuthenticated: true };
const mutate = vi.fn();
const toastError = vi.fn();

vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ ...authState, user: null, isLoading: false }) }));
vi.mock("sonner", () => ({ toast: { error: (...a: unknown[]) => toastError(...a) } }));
vi.mock("../../providers/trpcClient", () => ({
  trpc: { activity: { react: { useMutation: () => ({ mutate, isPending: false }) } } },
}));

describe("ReactionBar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.isAuthenticated = true;
  });
  afterEach(cleanup);

  it("shows counts, updates instantly and toggles off on a second tap", () => {
    render(<ReactionBar activityId={7} initial={{ counts: { fire: 2 }, mine: null }} />);
    expect(screen.getByRole("button", { name: "Fire, 2" })).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Love" }));
    expect(mutate).toHaveBeenLastCalledWith({ activityId: 7, type: "love" }, expect.any(Object));
    const love = screen.getByRole("button", { name: "Love, 1" });
    expect(love.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(love);
    expect(mutate).toHaveBeenLastCalledWith({ activityId: 7, type: null }, expect.any(Object));
    expect(screen.getByRole("button", { name: "Love" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("rolls back when the server rejects the reaction", () => {
    mutate.mockImplementationOnce((_vars, opts: { onError: (e: Error) => void }) => opts.onError(new Error("Activity not found")));
    render(<ReactionBar activityId={7} initial={{ counts: {}, mine: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "Wow" }));
    expect(screen.getByRole("button", { name: "Wow" }).getAttribute("aria-pressed")).toBe("false");
    expect(toastError).toHaveBeenCalledWith("Activity not found");
  });

  it("asks signed-out visitors to sign in", () => {
    authState.isAuthenticated = false;
    render(<ReactionBar activityId={7} />);
    fireEvent.click(screen.getByRole("button", { name: "Fire" }));
    expect(toastError).toHaveBeenCalledWith("Sign in to react");
    expect(mutate).not.toHaveBeenCalled();
  });
});
