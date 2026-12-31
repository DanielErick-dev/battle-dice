"use client";

import { Crown, LogOut, Play } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { session, type Account } from "@/features/account/session";
import { AccountForm } from "@/features/account/ui/AccountForm";
import { AccountGate } from "@/features/account/ui/AccountGate";
import { FORM } from "@/features/account/ui/formStyles";
import { OrganizadorButton } from "@/features/account/ui/OrganizadorButton";
import { useRequest } from "@/features/account/useRequest";
import { useWaysIn } from "@/features/account/waysIn";
import { CHARACTERS, parseCharacterList } from "@/features/characters";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { ColorDot } from "@/features/menu/ui/SetupControls";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { teamLook } from "@/features/shared/teams";
import { cn } from "@/lib/utils";
import { onlineApi, type PlayedMatch } from "../api";
import { FriendsPanel } from "../friends/FriendsPanel";
import { UsernameForm } from "../friends/UsernameForm";
import { useLoad } from "../useLoad";

/** The account: name, record per character, past online matches (with their replays) and the ranking. */
export function ProfileScreen() {
  return (
    <MenuPage title="Perfil" subtitle="Suas partidas online.">
      <AccountGate>{(user) => <Profile key={user.id} user={user} />}</AccountGate>
    </MenuPage>
  );
}

function Profile({ user }: { user: Account }) {
  const organizador = useWaysIn()?.organizador ?? false;
  return (
    <div className="flex flex-col gap-8">
      <NameForm user={user} />
      {!user.is_guest && <UsernameForm user={user} />}
      {user.is_guest && (
        <section aria-label="Criar conta" className="flex flex-col gap-3">
          <p className="text-sm text-zinc-300">
            Você está jogando como convidado: se limpar os dados do navegador, perde o acesso. Entre numa conta e as
            partidas que você já jogou vêm junto.
          </p>
          <AccountForm modes={["register", "login"]} initialName={user.name} />
        </section>
      )}
      {organizador && !user.is_guest && !user.has_organizador && (
        <section aria-label="Ligar ao Organizador" className={cn(FORM.card, "flex flex-col gap-3")}>
          <p className="text-sm text-zinc-300">
            Ligue esta conta ao Organizador: o histórico continua o mesmo, e o seu nível lá abre personagens aqui.
          </p>
          <OrganizadorButton label="Ligar ao Organizador" />
        </section>
      )}
      {!user.is_guest && <FriendsPanel user={user} />}
      {!(organizador && user.is_guest) && (
        <>
          <MyRecord />
          <History />
        </>
      )}
      <Ranking />
    </div>
  );
}

function NameForm({ user }: { user: Account }) {
  const [name, setName] = useState(user.name);
  const { busy, error, run } = useRequest();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => session.rename(name.trim()));
  };
  return (
    <form onSubmit={submit} className={cn(FORM.card, "flex flex-wrap items-end gap-3")}>
      <label className="flex min-w-48 flex-1 flex-col gap-1.5">
        <span className={FORM.label}>
          Nome na mesa{user.email && ` · ${user.email}`}
          {user.has_organizador && " · ligado ao Organizador"}
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={20}
          className={FORM.input}
        />
      </label>
      <button type="submit" disabled={busy || name.trim() === user.name} className={FORM.primary}>
        Salvar
      </button>
      {!user.is_guest && (
        <button type="button" disabled={busy} onClick={() => void run(session.logout)} className={FORM.secondary}>
          <LogOut className="size-4" /> Sair da conta
        </button>
      )}
      {error && (
        <p role="alert" className={cn(FORM.error, "w-full")}>
          {error}
        </p>
      )}
    </form>
  );
}

function CharacterName({ id }: { id: string }) {
  const [known] = parseCharacterList(id);
  const { name, color } = CHARACTERS[known];
  return (
    <span className="flex items-center gap-2">
      <ColorDot color={color} /> {name}
    </span>
  );
}

function MyRecord() {
  const { data, error } = useLoad(onlineApi.record);
  return (
    <section aria-labelledby="record-title" className="flex flex-col gap-3">
      <h2 id="record-title" className={FORM.heading}>
        Desempenho
      </h2>
      {error && <p className={FORM.error}>{error}</p>}
      {data && (
        <>
          <p className="text-lg font-bold">
            {data.won} {data.won === 1 ? "vitória" : "vitórias"} em {data.played}{" "}
            {data.played === 1 ? "partida" : "partidas"}
          </p>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {data.characters.map(({ character, played, won }) => (
              <li
                key={character}
                className="flex justify-between gap-3 rounded-xl bg-white/[0.04] px-4 py-2.5 ring-1 ring-white/10"
              >
                <CharacterName id={character} />
                <span className="text-zinc-300">
                  {won}/{played}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

const DATE = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

function History() {
  const { data: matches, error } = useLoad(onlineApi.matches);
  return (
    <section aria-labelledby="history-title" className="flex flex-col gap-3">
      <h2 id="history-title" className={FORM.heading}>
        Últimas partidas
      </h2>
      {error && <p className={FORM.error}>{error}</p>}
      {matches?.length === 0 && <p className="text-sm text-zinc-400">Nenhuma partida online terminada ainda.</p>}
      <ul className="flex flex-col gap-2">
        {matches?.map((match) => (
          <HistoryRow key={match.id} match={match} />
        ))}
      </ul>
    </section>
  );
}

function HistoryRow({ match }: { match: PlayedMatch }) {
  const won = match.players.some((player) => player.is_me && player.won);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10">
      <span className={cn("w-20 text-sm font-black uppercase", won ? "text-emerald-300" : "text-zinc-400")}>
        {won ? "Vitória" : "Derrota"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap gap-x-3 text-sm font-bold">
          {match.players.map((player) => (
            <span key={player.player_id} className="flex items-center gap-1">
              {player.won && <Crown aria-label="Venceu" className="size-3.5 text-amber-300" />}
              {player.team !== null && (
                <span
                  aria-hidden
                  title={teamLook(player.team)?.name}
                  className="size-2 rounded-full"
                  style={{ background: teamLook(player.team)?.color }}
                />
              )}
              {player.name}
            </span>
          ))}
        </span>
        <span className="text-xs text-zinc-400">
          {boardPresetFor(match.board).name} · {DATE.format(new Date(match.finished_at))}
        </span>
      </span>
      <Link
        href={`/replay?partida=${match.id}`}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/15 hover:bg-white/10"
      >
        <Play className="size-3.5" /> Assistir
      </Link>
    </li>
  );
}

function Ranking() {
  const { data: entries } = useLoad(onlineApi.ranking);
  if (!entries?.length) return null;
  return (
    <section aria-labelledby="ranking-title" className="flex flex-col gap-3">
      <h2 id="ranking-title" className={FORM.heading}>
        Ranking
      </h2>
      <p className="text-sm text-zinc-400">Conta partidas entre duas ou mais contas; contra bots é treino.</p>
      <ol className="flex flex-col gap-1.5 text-sm">
        {entries.map(({ name, played, won, is_me: isMe }, index) => (
          <li
            key={index}
            className={cn(
              "flex gap-4 rounded-xl px-4 py-2.5 ring-1",
              isMe ? "bg-amber-300/10 ring-amber-300/50" : "bg-white/[0.04] ring-white/10",
            )}
          >
            <span className="w-6 font-mono text-zinc-400">{index + 1}</span>
            <span className="flex-1 font-bold">{name}</span>
            <span className="text-zinc-300">
              {won} {won === 1 ? "vitória" : "vitórias"} em {played}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
