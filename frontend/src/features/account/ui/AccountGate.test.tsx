// @vitest-environment jsdom
import { ANA, logIn, logOut, Refusal, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountForm } from "./AccountForm";
import { AccountGate } from "./AccountGate";

const door = <AccountGate>{(user) => <p>Olá, {user.name}</p>}</AccountGate>;

describe("AccountGate", () => {
  it("waits for the cookie, then asks who is playing", async () => {
    let answer = () => {};
    server.on("POST /auth/refresh", new Refusal("SESSION_EXPIRED", 401));
    const cookie = new Promise<void>((resolve) => (answer = resolve));
    vi.stubGlobal("fetch", async (...call: Parameters<typeof fetch>) => {
      await cookie;
      return server.fetch(...call);
    });
    show(door);
    expect(screen.getByText("Conectando…")).toBeDefined();
    answer();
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

  it("puts the Organizador first when the server has it, and no sign-up by e-mail", async () => {
    server.on("GET /auth/ways", { organizador: true });
    server.on("POST /auth/organizador", new Refusal("ORGANIZADOR_UNAVAILABLE", 503));
    const { user } = show(<AccountForm />);
    await user.click(await screen.findByRole("button", { name: "Entrar com o Organizador" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Organizador não respondeu");
    expect(screen.getAllByRole("tab").map(({ textContent }) => textContent)).toEqual(["Convidado", "Entrar"]);
  });

  it("is the plain form when the server can't say", async () => {
    server.on("GET /auth/ways", new Refusal("UNEXPECTED", 500));
    show(<AccountForm />);
    expect(await screen.findByRole("tab", { name: "Criar conta" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Entrar com o Organizador" })).toBeNull();
  });

  it("a guest needs only a name", async () => {
    server.on("POST /auth/guest", { access_token: "t", user: ANA });
    const onDone = vi.fn();
    const { user } = show(<AccountForm onDone={onDone} />);
    await user.type(await screen.findByLabelText("Nome na mesa"), "  Ana ");
    await user.click(screen.getByRole("button", { name: "Jogar agora" }));
    expect(server.sentTo("POST /auth/guest")).toEqual([{ name: "Ana" }]);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("leaves a wrong password's error behind on changing tabs", async () => {
    server.on("POST /auth/login", new Refusal("WRONG_CREDENTIALS", 401));
    const { user } = show(<AccountForm />);
    await user.click(await screen.findByRole("tab", { name: "Entrar" }));
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toBeDefined();
    await user.click(screen.getByRole("tab", { name: "Convidado" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("logs in, explaining a wrong password and letting it be tried again", async () => {
    server.on("POST /auth/login", new Refusal("WRONG_CREDENTIALS", 401));
    const onDone = vi.fn();
    const { user } = show(<AccountForm onDone={onDone} />);
    await user.click(await screen.findByRole("tab", { name: "Entrar" }));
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
    await user.type(await screen.findByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText(/^Senha/), "12345678");
    expect(screen.queryByRole("tablist")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(server.sentTo("POST /auth/register")).toEqual([
      { name: "Ana", email: "ana@example.com", password: "12345678" },
    ]);
  });
});
