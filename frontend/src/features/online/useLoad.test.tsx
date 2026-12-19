// @vitest-environment jsdom
import "@/testing/screen";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/http";
import { useLoad } from "./useLoad";

describe("useLoad", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("keeps the last good answer through a failed refresh", async () => {
    const load = vi.fn().mockResolvedValueOnce("first").mockRejectedValueOnce(new ApiError(0, "OFFLINE"));
    load.mockResolvedValue("third");
    const { result, unmount } = renderHook(() => useLoad<string>(load, 1000));
    expect(result.current).toMatchObject({ data: null, error: null });
    await pass(0);
    expect(result.current).toMatchObject({ data: "first", error: null });
    await pass(1000);
    expect(result.current.data).toBe("first");
    expect(result.current.error).toContain("não respondeu");
    await pass(1000);
    expect(result.current).toMatchObject({ data: "third", error: null });
    unmount();
    await pass(5000);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("rests while the tab is hidden", async () => {
    const load = vi.fn().mockResolvedValue("x");
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    renderHook(() => useLoad(load, 1000));
    await pass(3000);
    expect(load).toHaveBeenCalledTimes(1);
    hidden.mockRestore();
    await pass(1000);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
