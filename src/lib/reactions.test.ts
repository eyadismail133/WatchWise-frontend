import { describe, expect, it } from "vitest";
import { applyReaction } from "./reactions";

describe("applyReaction", () => {
  it("adds, switches and removes my reaction without touching others", () => {
    const start = { counts: { fire: 2 }, mine: null };
    const added = applyReaction(start, "love");
    expect(added).toEqual({ counts: { fire: 2, love: 1 }, mine: "love" });

    const switched = applyReaction(added, "fire");
    expect(switched).toEqual({ counts: { fire: 3 }, mine: "fire" });

    const cleared = applyReaction(switched, null);
    expect(cleared).toEqual({ counts: { fire: 2 }, mine: null });
  });

  it("drops reactions that reach zero", () => {
    expect(applyReaction({ counts: { sad: 1 }, mine: "sad" }, null)).toEqual({ counts: {}, mine: null });
  });
});
