// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { UserCard } from "./UserCard";
import { profileHandle, profilePath } from "../lib/profile";

vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }) }));
vi.mock("./FollowButton", () => ({ FollowButton: () => null }));

describe("profile links", () => {
  afterEach(cleanup);

  it("uses the username, or user-<id> for people without one", () => {
    expect(profilePath({ id: 2, username: "rana" })).toBe("/u/rana");
    expect(profilePath({ id: 2, username: null })).toBe("/u/user-2");
    expect(profileHandle({ id: 7 })).toBe("user-7");
  });

  it("a user card without a username still opens that person's profile", () => {
    render(
      <MemoryRouter initialEntries={["/users"]}>
        <UserCard user={{ id: 2, name: "rana", username: null }} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link").getAttribute("href")).toBe("/u/user-2");
  });
});
