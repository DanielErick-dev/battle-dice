// @vitest-environment jsdom
import { ANA, logIn, logOut, Refusal, router, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as trip from "../trip";
import { ReturnScreen } from "./ReturnScreen";

vi.mock("next/navigation", () => ({ useRouter: () => router }));

const FINISH = "POST /auth/organizador/finish";
const back = (
  <StrictMode>
    <ReturnScreen code="c" state="s" />
  </StrictMode>
);

describe("ReturnScreen", () => {
  beforeEach(async () => {
    await logOut();
    window.sessionStorage.clear();
  });

  it("finishes the login once and goes back to where it started", async () => {
    window.sessionStorage.setItem("battle-dice:login-from", "/sala?codigo=ABCD");
    server.on(FINISH, { access_token: "t", user: ANA });
    show(back);
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/sala?codigo=ABCD"));
    expect(server.sentTo(FINISH)).toEqual([{ code: "c", state: "s" }]);
  });

  it("goes to the online page when nobody knows where it started", async () => {
    server.on(FINISH, { access_token: "t", user: ANA });
    show(back);
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/online"));
  });

  it("explains a login that took too long, and starts another", async () => {
    const leave = vi.spyOn(trip, "leaveFor").mockImplementation(() => {});
    server.on(FINISH, new Refusal("LOGIN_EXPIRED", 400)).on("POST /auth/organizador", { url: "http://there/" });
    const { user } = show(back);
    expect((await screen.findByRole("alert")).textContent).toContain("demorou demais");
    expect(router.replace).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await vi.waitFor(() => expect(leave).toHaveBeenCalledWith("http://there/"));
    leave.mockRestore();
  });

  it("asks the server nothing when the player said no over there", async () => {
    await logIn(ANA);
    show(<ReturnScreen state="s" refusal="access_denied" />);
    expect(screen.getByRole("alert").textContent).toContain("não autorizou");
    expect(server.sentTo(FINISH)).toEqual([]);
  });

  it("copes with an address that has no answer in it", () => {
    show(<ReturnScreen />);
    expect(screen.getByRole("alert").textContent).toContain("não foi concluído");
  });
});
