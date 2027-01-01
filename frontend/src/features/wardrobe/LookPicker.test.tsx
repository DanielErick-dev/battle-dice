// @vitest-environment jsdom
import { ANA, logIn, server, show } from "@/testing/screen";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { preferences } from "@/features/settings/preferences";
import { LookPicker } from "./LookPicker";

describe("LookPicker", () => {
  it("only tries a locked outfit on, and puts an open one on", async () => {
    await logIn(ANA);
    server.on("GET /me/stats", { played: 2, won: 0, characters: [{ character: "zarek", played: 2, won: 0 }] });
    const onTry = vi.fn();
    const onWear = vi.fn();
    const { user } = show(<LookPicker characterId="zarek" onTry={onTry} onWear={onWear} />);
    await waitFor(() => expect(screen.getAllByLabelText("Fechado")).toHaveLength(1));
    await user.click(screen.getByRole("radio", { name: /Vazio Boreal/ }));
    expect(onTry).toHaveBeenLastCalledWith("aurora");
    expect(screen.getByRole("status").textContent).toContain("vença 3 partidas");
    expect(preferences.looks.get()).toBe("");
    await user.click(screen.getByRole("radio", { name: /Cavaleiro Sangrento/ }));
    expect(onTry).toHaveBeenLastCalledWith(undefined);
    expect(onWear).toHaveBeenCalledWith("blood");
    expect(preferences.looks.get()).toBe("zarek:blood");
    await user.click(screen.getByRole("radio", { name: "Original" }));
    expect(onWear).toHaveBeenLastCalledWith(null);
  });
});
