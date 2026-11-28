import { describe, expect, it } from "vitest";
import { describeSignal, namesSummary } from "./useFriends";

const u = (name: string) => ({ name, username: name.toLowerCase() });

describe("friend wording", () => {
  it("summarises one, two and many people by first name", () => {
    expect(namesSummary([u("Rana Adel")])).toBe("Rana");
    expect(namesSummary([u("Rana"), u("Omar")])).toBe("Rana and Omar");
    expect(namesSummary([u("Rana"), u("Omar"), u("Lina")])).toBe("Rana and 2 others");
    expect(namesSummary([])).toBe("");
  });

  it("describes the strongest signal first", () => {
    expect(describeSignal({ status: "watched", rating: 5, favorite: true })).toBe("loved it · 5/5");
    expect(describeSignal({ status: "watched", rating: 3, favorite: false })).toBe("watched it · 3/5");
    expect(describeSignal({ status: "want_to_watch", rating: null, favorite: false })).toBe("wants to watch it");
    expect(describeSignal({ status: null, rating: null, favorite: true })).toBe("has it in their favorites");
  });
});
