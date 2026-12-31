// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TURN_SECONDS } from "@/features/shared/config";
import { HourglassPanel, useHourglass } from "./Hourglass";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const onTimeout = vi.fn();
let tables = 0;

function Table({ turnKey = "1", running = true }: { turnKey?: string; running?: boolean }) {
  const sand = useHourglass({ enabled: true, running, turnKey, onTimeout });
  tables++;
  return <HourglassPanel sand={sand} running={running} pausesLeft={1} onPause={null} />;
}

const pass = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));

it("counts the turn down without rendering the table, stops with it and fills up on the next", () => {
  const { rerender } = render(<Table />);
  const before = tables;
  pass(20);
  expect(screen.getByText(`${TURN_SECONDS - 20}s`)).toBeTruthy();
  expect(tables).toBe(before);
  rerender(<Table running={false} />);
  pass(20);
  expect(screen.getByText(`${TURN_SECONDS - 20}s`)).toBeTruthy();
  rerender(<Table turnKey="2" />);
  expect(screen.getByText(`${TURN_SECONDS}s`)).toBeTruthy();
  expect(onTimeout).not.toHaveBeenCalled();
  pass(TURN_SECONDS + 5);
  expect(onTimeout).toHaveBeenCalledOnce();
});
