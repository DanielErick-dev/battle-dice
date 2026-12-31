import { ApiError } from "@/lib/api/http";

const TEXT: Readonly<Record<string, string>> = {
  OFFLINE: "O servidor não respondeu. Confira se ele está ligado e tente de novo.",
  ENGINE_UNAVAILABLE: "O servidor das regras está fora do ar. Tente de novo em instantes.",
  TOO_MANY_ATTEMPTS: "Muitas tentativas seguidas. Espere alguns minutos.",
  EMAIL_TAKEN: "Já existe uma conta com esse e-mail.",
  WRONG_CREDENTIALS: "E-mail ou senha incorretos.",
  LOGIN_EXPIRED: "O login demorou demais ou já foi usado. Tente de novo.",
  ORGANIZADOR_UNAVAILABLE: "O Organizador não respondeu. Tente de novo em instantes, ou jogue como convidado.",
  ORGANIZADOR_OFF: "O login com o Organizador está desligado neste servidor.",
  REGISTER_CLOSED: "As contas novas agora são pelo Organizador.",
  SESSION_EXPIRED: "Sua sessão acabou. Entre de novo.",
  UNAUTHORIZED: "Entre para continuar.",
  UNKNOWN_ROOM: "Essa sala não existe mais. Confira o código.",
  ROOM_FULL: "A sala está cheia.",
  MATCH_IN_PROGRESS: "A partida dessa sala já começou.",
  NOT_HOST: "Só quem criou a sala pode fazer isso.",
  NOT_IN_ROOM: "Você não está mais nesta sala.",
  NOT_ENOUGH_PLAYERS: "Faltam jogadores: chame alguém ou adicione um bot.",
  NOT_READY: "Ainda falta alguém marcar que está pronto.",
  UNEVEN_TEAMS: "Os times precisam estar completos e com o mesmo número de jogadores.",
  TEAM_FULL: "Esse time já está cheio.",
  UNKNOWN_TEAM: "Esse time não existe nesta sala.",
  CHARACTER_LOCKED: "Esse personagem ainda está bloqueado. Ele abre num nível mais alto do Organizador.",
  UNKNOWN_SEAT: "Esse jogador já saiu da sala.",
  ACCOUNT_NEEDED: "Convidado não pode fazer isso. Crie uma conta no perfil.",
  USERNAME_TAKEN: "Esse @ já é de outra pessoa.",
  UNKNOWN_USERNAME: "Ninguém usa esse @. Confira com a pessoa.",
  THAT_IS_YOU: "Esse @ é o seu.",
  UNKNOWN_REQUEST: "Esse pedido não existe mais.",
  NOT_FRIENDS: "Vocês não são mais amigos.",
  TOO_MANY_FRIENDS: "Sua lista de amigos está cheia.",
  RULES_CHANGED: "O jogo foi atualizado e a partida dessa sala acabou. Tente de novo.",
  UNKNOWN_MATCH: "Essa partida não foi encontrada.",
};

/** Any failure in words a player understands. */
export function errorText(error: unknown): string {
  return (error instanceof ApiError && TEXT[error.code]) || "Algo deu errado. Tente de novo.";
}
