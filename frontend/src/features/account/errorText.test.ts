import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/http";
import { errorText } from "./errorText";

describe("errorText", () => {
  it("explains the refusals the server is known to give", () => {
    expect(errorText(new ApiError(409, "ROOM_FULL"))).toBe("A sala está cheia.");
    expect(errorText(new ApiError(403, "CHARACTER_LOCKED"))).toContain("bloqueado");
    expect(errorText(new ApiError(0, "OFFLINE"))).toContain("não respondeu");
  });

  it("never shows a raw code or an exception's message", () => {
    const vague = "Algo deu errado. Tente de novo.";
    expect(errorText(new ApiError(500, "WHATEVER"))).toBe(vague);
    expect(errorText(new TypeError("x is undefined"))).toBe(vague);
    expect(errorText(null)).toBe(vague);
  });
});
