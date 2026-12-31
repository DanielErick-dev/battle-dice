// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useStagePace } from "./StagePace";

it("a stage slowed down stays so through every render, and the next one starts there", () => {
  const { result, rerender } = renderHook(useStagePace);
  expect(result.current.step).toBe(0);
  act(() => result.current.slower());
  rerender();
  expect(result.current.step).toBe(1);
  expect(renderHook(useStagePace).result.current.step).toBe(1);
});
