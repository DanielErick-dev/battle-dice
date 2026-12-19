// @vitest-environment jsdom
import { ANA, logIn, logOut, Refusal, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountForm } from "./AccountForm";
import { AccountGate } from "./AccountGate";

const door = <AccountGate>{(user) => <p>Olá, {user.name}</p>}</AccountGate>;

describe("AccountGate", () => {
  it("waits for the cookie, then asks who is playing", async () => {
    let answer: (value: Response) => void = () => {};
    vi.stubGlobal("fetch", () => new Promise<Response>((resolve) => (answer = resolve)));
    show(door);
    expect(screen.getByText("Conectando…")).toBeDefined();
    answer(Response.json({ code: "SESSION_EXPIRED" }, { status: 401 }));
    expect(await screen.findByRole("button", { name: "Jogar agora" })).toBeDefined();
  });

  it("lets whoever is logged in through", async () => {
    await logIn(ANA);
    show(door);
    expect(screen.getByText("Olá, Ana")).toBeDefined();
  });
});

describe("AccountForm", () => {
  beforeEach(logOut);

  it("a guest needs only a name", async () => {
    server.on("POST /auth/guest", { access_token: "t", user: ANA });
    const onDone = vi.fn();
    const { user } = show(<AccountForm onDone={onDone} />);
    expect(screen.queryByLabelText("Senha")).toBeNull();
    await user.type(screen.getByLabelText("Nome na mesa"), "  Ana ");
    await user.click(screen.getByRole("button", { name: "Jogar agora" }));
    expect(server.sentTo("POST /auth/guest")).toEqual([{ name: "Ana" }]);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("logs in, explaining a wrong password and letting it be tried again", async () => {
    server.on("POST /auth/login", new Refusal("WRONG_CREDENTIALS", 401));
    const onDone = vi.fn();
    const { user } = show(<AccountForm onDone={onDone} />);
    await user.click(screen.getByRole("tab", { name: "Entrar" }));
    expect(screen.queryByLabelText("Nome na mesa")).toBeNull();
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect((await screen.findByRole("alert")).textContent).toBe("E-mail ou senha incorretos.");
    expect(onDone).not.toHaveBeenCalled();
    server.on("POST /auth/login", { access_token: "t", user: ANA });
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(onDone).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("turns a guest into an account with their name filled in", async () => {
    server.on("POST /auth/register", { access_token: "t", user: ANA });
    const { user } = show(<AccountForm modes={["register"]} initialName="Ana" />);
    expect(screen.queryByRole("tablist")).toBeNull();
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText(/^Senha/), "12345678");
    await user.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(server.sentTo("POST /auth/register")).toEqual([
      { name: "Ana", email: "ana@example.com", password: "12345678" },
    ]);
  });
});
