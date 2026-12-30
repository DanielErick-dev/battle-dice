// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Board } from "@/game/domain/types";
import { EndOfMatch } from "./EndOfMatch";

vi.mock("../hud/ChampionScreen", () => ({
  ChampionScreen: ({ onStats, onBoard }: { onStats: () => void; onBoard: () => void }) => (
    <section aria-label="Campeão">
      <button onClick={onStats}>Prêmios e números</button>
      <button onClick={onBoard}>Ver o tabuleiro</button>
    </section>
  ),
}));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("goes from the board to the podium, and back and forth from there", () => {
  const onCover = vi.fn();
  render(<EndOfMatch board={{} as Board} stats={{}} players={[]} winnerId="p1" onCover={onCover} />);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const podium = () => screen.queryByRole("region", { name: "Campeão" });
  expect(podium()).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();

  act(() => vi.advanceTimersByTime(3000));
  expect(podium()).not.toBeNull();
  expect(onCover).toHaveBeenLastCalledWith(true);

  click("Prêmios e números");
  expect(screen.getByRole("region", { name: "Fim de partida" })).toBeDefined();
  click("Voltar ao pódio");
  expect(screen.queryByRole("region", { name: "Fim de partida" })).toBeNull();

  click("Ver o tabuleiro");
  expect(podium()).toBeNull();
  expect(onCover).toHaveBeenLastCalledWith(false);
  click("Voltar ao pódio");
  expect(podium()).not.toBeNull();
});

it("always shows a way out while looking at the board", () => {
  const onLeave = vi.fn();
  render(<EndOfMatch board={{} as Board} stats={{}} players={[]} winnerId="p1" onCover={vi.fn()} onLeave={onLeave} />);
  act(() => vi.advanceTimersByTime(3000));
  fireEvent.click(screen.getByRole("button", { name: "Ver o tabuleiro" }));
  fireEvent.click(screen.getByRole("button", { name: "Sair da sala" }));
  expect(onLeave).toHaveBeenCalledOnce();
});

it("goes to the menu where there is no room to leave", () => {
  render(<EndOfMatch board={{} as Board} stats={{}} players={[]} winnerId="p1" onCover={vi.fn()} />);
  act(() => vi.advanceTimersByTime(3000));
  fireEvent.click(screen.getByRole("button", { name: "Ver o tabuleiro" }));
  expect(screen.getByRole("link", { name: "Sair para o menu" })).toBeDefined();
});
