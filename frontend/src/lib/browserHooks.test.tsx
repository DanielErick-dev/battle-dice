// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiUrl, roomSocketUrl } from "./api/url";
import { useFullscreen } from "./useFullscreen";
import { useReducedMotion } from "./useReducedMotion";
import { useTurnState } from "./useTurnState";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("apiUrl", () => {
  it("is null without a server, the configured one, or this page's own machine", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(apiUrl()).toBeNull();
    expect(roomSocketUrl("ABCD")).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/");
    expect(apiUrl()).toBe("https://api.example.com");
    expect(roomSocketUrl(" abcd ")).toBe("wss://api.example.com/ws/salas/ABCD");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "auto");
    expect(apiUrl()).toBe(`${window.location.protocol}//${window.location.hostname}:8000`);
    vi.stubGlobal("location", { protocol: "https:", hostname: "link.example.com", origin: "https://link.example.com" });
    expect(apiUrl()).toBe("https://link.example.com");
    expect(roomSocketUrl("abcd")).toBe("wss://link.example.com/ws/salas/ABCD");
  });
});

describe("useTurnState", () => {
  it("starts over when the turn changes, so half-made choices don't carry on", () => {
    const { result, rerender } = renderHook(({ turn }) => useTurnState(0, turn), { initialProps: { turn: "ana" } });
    act(() => result.current[1](3));
    act(() => result.current[1]((before) => before + 1));
    expect(result.current[0]).toBe(4);
    rerender({ turn: "bia" });
    expect(result.current[0]).toBe(0);
    act(() => result.current[1]((before) => before + 1));
    expect(result.current[0]).toBe(1);
  });
});

describe("useReducedMotion", () => {
  it("follows the system's setting", () => {
    const media = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => media);
    const { result } = renderHook(useReducedMotion);
    expect(result.current).toBe(false);
    act(() => {
      media.matches = true;
      media.dispatchEvent(new Event("change"));
    });
    expect(result.current).toBe(true);
  });
});

describe("useFullscreen", () => {
  it("enters and leaves", () => {
    let element: Element | null = null;
    const change = (next: Element | null) => {
      element = next;
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    };
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => element });
    document.documentElement.requestFullscreen = () => change(document.documentElement);
    document.exitFullscreen = () => change(null);
    const { result } = renderHook(useFullscreen);
    expect(result.current.fullscreen).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.fullscreen).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.fullscreen).toBe(false);
  });
});
