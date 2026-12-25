// @vitest-environment jsdom
import { ANA, GUEST, logIn, server, show } from "@/testing/screen";
import { act, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { useLevel } from "./unlocks";

function Level() {
  return <p>nível {useLevel() ?? "livre"}</p>;
}

it("follows whoever is logged in, and an answer about the one before is dropped", async () => {
  let answerGuest: (value: unknown) => void = () => {};
  server.on("GET /progress", () => new Promise((resolve) => (answerGuest = resolve)));
  await logIn(GUEST);
  show(<Level />);
  server.on("GET /progress", { level: 7 });
  await act(() => logIn({ ...ANA, has_organizador: true }));
  expect(await screen.findByText("nível 7")).toBeDefined();
  await act(async () => answerGuest({ level: 0 }));
  expect(screen.getByText("nível 7")).toBeDefined();
});
