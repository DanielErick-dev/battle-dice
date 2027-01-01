// @vitest-environment jsdom
import { ANA, logIn, logOut, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CharactersScreen } from "@/features/codex/CharactersScreen";
import { CHARACTERS } from "@/features/characters";
import { preferences } from "@/features/settings/preferences";
import * as savedMatch from "@/features/shared/savedMatch";
import { HomeScreen } from "./HomeScreen";
import { MatchSetupScreen } from "./MatchSetupScreen";
import { SettingsScreen } from "./SettingsScreen";

// The 3D stage: only who is standing on it matters here.
vi.mock("../stage/LazyCharacterStage", () => ({
  LazyCharacterStage: ({ characterId, fallen }: { characterId: string; fallen?: boolean }) => (
    <p data-testid="stage">{fallen ? `${characterId} fallen` : characterId}</p>
  ),
}));

const onStage = () => screen.getByTestId("stage").textContent;
const href = (name: RegExp) => screen.getByRole("link", { name }).getAttribute("href");
const pick = (id: keyof typeof CHARACTERS) =>
  screen.getByRole("radio", { name: new RegExp(`${CHARACTERS[id].name}.*${CHARACTERS[id].epithet}`, "s") });

describe("HomeScreen", () => {
  it("shows the chosen character and where to go", () => {
    preferences.players.set("archer,morwen");
    show(<HomeScreen />);
    expect(onStage()).toBe("archer");
    expect(href(/^Jogar$/)).toBe("/jogar");
    expect(href(/Jogar online/)).toBe("/online");
    expect(screen.queryByRole("link", { name: /Continuar partida/ })).toBeNull();
  });

  it("shows Seraphiel in either form, and the choice of form to him alone", async () => {
    preferences.level.set(10);
    server.on("GET /progress", { level: 10 });
    preferences.players.set("seraphiel");
    const { user } = show(<HomeScreen />);
    await user.click(screen.getByRole("button", { name: "Anjo Caído" }));
    expect(onStage()).toBe("seraphiel fallen");
    expect(screen.getByText("Arrasto Infernal")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Anjo de Luz" }));
    expect(onStage()).toBe("seraphiel");
  });

  it("leads to the profile of whoever is playing, or to the way in", async () => {
    await logIn(ANA);
    const { unmount } = show(<HomeScreen />);
    expect(href(/Perfil de Ana/)).toBe("/perfil");
    unmount();
    await logOut();
    show(<HomeScreen />);
    expect(href(/^Entrar$/)).toBe("/perfil");
  });

  it("offers the match left halfway", () => {
    const setup = { boardId: "training", mapId: "island", characters: ["morwen"], bots: [], hourglass: true };
    const saved = { version: 1, setup, recording: {}, savedAt: 0 } as unknown as savedMatch.SavedMatch;
    const load = vi.spyOn(savedMatch, "loadSavedMatch").mockReturnValue(saved);
    show(<HomeScreen />);
    expect(href(/Continuar partida/)).toContain("retomar=1");
    load.mockRestore();
  });
});

describe("MatchSetupScreen", () => {
  const query = () => new URL(href(/Começar partida|Abrir a sala/)!, "http://x").searchParams;

  it("adds players as bots, picks for the one selected and removes them", async () => {
    preferences.players.set("morwen");
    const { user } = show(<MatchSetupScreen />);
    await user.click(screen.getByRole("button", { name: "Jogador" }));
    await user.click(pick("archer"));
    expect(query().get("jogadores")).toBe("morwen,archer");
    expect(query().get("bots")).toBe("2");
    expect(onStage()).toBe("archer");
    await user.click(screen.getByRole("button", { name: "Remover jogador 1" }));
    expect(query().get("jogadores")).toBe("archer");
    expect(preferences.players.get()).toBe("archer");
  });

  it("party mode opens a room where the seats wait for phones", async () => {
    preferences.players.set("morwen,archer");
    const { user } = show(<MatchSetupScreen />);
    await user.click(screen.getByRole("switch", { name: /Modo festa/ }));
    expect(href(/Abrir a sala/)).toMatch(/^\/mesa\?/);
    expect(query().get("bots")).toBeNull();
  });

  it("keeps locked characters out, saying which level opens them", async () => {
    preferences.players.set("seraphiel,alva");
    preferences.level.set(5);
    server.on("GET /progress", { level: 5 });
    show(<MatchSetupScreen />);
    expect(query().get("jogadores")).toBe("morwen,alva");
    const seraphiel = pick("seraphiel") as HTMLButtonElement;
    expect(seraphiel.disabled).toBe(true);
    expect(seraphiel.title).toBe("Abre no nível 10 do Organizador (agora: 5)");
    expect((pick("alva") as HTMLButtonElement).disabled).toBe(false);
  });

  it("opens a character as soon as the server tells of a new level", async () => {
    preferences.level.set(5);
    server.on("GET /progress", { level: 10 });
    show(<MatchSetupScreen />);
    await vi.waitFor(() => {
      // Asked again on coming back to the tab, in case another test's question was still in the air.
      document.dispatchEvent(new Event("visibilitychange"));
      expect((pick("seraphiel") as HTMLButtonElement).disabled).toBe(false);
    });
  });
});

describe("SettingsScreen", () => {
  it("every control changes its own preference", async () => {
    const { user } = show(<SettingsScreen />);
    await user.click(screen.getByRole("switch", { name: "Animações em 2×" }));
    await user.click(screen.getByRole("switch", { name: "Pular habilidades já vistas" }));
    await user.click(screen.getByRole("radio", { name: "Leve" }));
    await user.click(screen.getByRole("switch", { name: "Música e ambiente" }));
    expect(screen.getByRole<HTMLInputElement>("slider", { name: "Volume da música" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("slider", { name: "Volume dos efeitos" }).disabled).toBe(false);
    await user.click(screen.getByRole("switch", { name: "Efeitos sonoros" }));
    expect(screen.getByRole<HTMLInputElement>("slider", { name: "Volume dos efeitos" }).disabled).toBe(true);
    expect([
      preferences.doubleSpeed.get(),
      preferences.skipSeenAbilities.get(),
      preferences.effectsQuality.get(),
      preferences.music.get(),
      preferences.muted.get(),
    ]).toEqual([true, true, "low", false, true]);
  });
});

describe("CharactersScreen", () => {
  it("opens on the character asked for and walks through the tabs", async () => {
    const { user } = show(<CharactersScreen initial="seraphiel" />);
    expect(onStage()).toBe("seraphiel");
    await user.click(screen.getByRole("button", { name: "Anjo Caído" }));
    expect(onStage()).toBe("seraphiel fallen");
    await user.click(screen.getByRole("tab", { name: "Habilidade" }));
    expect(screen.getByText("Arrasto Infernal")).toBeDefined();
    expect(screen.getByRole("button", { name: "Anjo Caído" }).getAttribute("aria-pressed")).toBe("true");
    await user.click(screen.getByRole("tab", { name: "Dicas" }));
    expect(screen.getByRole("tabpanel").querySelectorAll("li").length).toBeGreaterThan(0);
  });

  it("shows a locked character, with the level that opens them", () => {
    preferences.level.set(2);
    server.on("GET /progress", { level: 2 });
    show(<CharactersScreen initial="alva" />);
    expect(screen.getByText(/Abre no nível 5 do Organizador \(agora: 2\)/)).toBeDefined();
  });

  it("falls back to a character that exists", () => {
    show(<CharactersScreen initial="nobody" />);
    expect(onStage()).toBe("zephyr");
  });
});
