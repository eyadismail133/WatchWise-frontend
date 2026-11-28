// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SendToFriendDialog } from "./SendToFriendDialog";

const authState = { isAuthenticated: true };
const sendMock = vi.fn();
const toastError = vi.fn();
const recipientsData = {
  items: [
    { user: { id: 2, name: "Rana", username: "rana", image: null, avatar: null }, alreadySent: false },
    { user: { id: 3, name: "Omar", username: "omar", image: null, avatar: null }, alreadySent: true },
  ],
};

vi.mock("../../hooks/useAuth", () => ({ useAuth: () => ({ ...authState, user: null, isLoading: false }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: (...a: unknown[]) => toastError(...a) } }));
vi.mock("../../providers/trpcClient", () => ({
  trpc: {
    suggestion: {
      recipients: { useQuery: () => ({ data: recipientsData, isLoading: false, isError: false }) },
      send: { useMutation: () => ({ mutate: sendMock, isPending: false }) },
    },
    useUtils: () => ({ suggestion: { recipients: { invalidate: vi.fn() }, sent: { invalidate: vi.fn() } } }),
  },
}));

const renderDialog = () =>
  render(
    <MemoryRouter>
      <SendToFriendDialog tmdbId={42} mediaType="movie" titleName="Arrival" />
    </MemoryRouter>,
  );

describe("SendToFriendDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.isAuthenticated = true;
  });
  afterEach(cleanup);

  it("sends the chosen followers, the TMDB identity and a trimmed note", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Send to a friend" }));

    const send = screen.getByRole("button", { name: "Send" });
    expect(send.hasAttribute("disabled")).toBe(true);

    const rana = screen.getByRole("checkbox", { name: /Rana/ });
    fireEvent.click(rana);
    expect(rana.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/already sent/)).not.toBeNull();

    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "  so good  " } });
    fireEvent.click(screen.getByRole("button", { name: "Send to 1" }));
    expect(sendMock).toHaveBeenCalledWith({ tmdbId: 42, mediaType: "movie", recipientIds: [2], note: "so good" });
  });

  it("asks signed-out users to sign in instead of opening", () => {
    authState.isAuthenticated = false;
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Send to a friend" }));
    expect(toastError).toHaveBeenCalledWith("Sign in to send titles to friends");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
