// Generated from the backend's schemas by `npm run rest-types`: don't edit.

export interface BotPatch {
  character?: string | null;
  look?: string | null;
  team?: number | null;
}

export interface CharacterRecord {
  character: string;
  played: number;
  won: number;
}

export interface CompanionIn {
  character: string;
  look?: string | null;
  name: string;
}

export interface ConsentOut {
  url: string;
}

export type Emote = "wave" | "laugh" | "victory" | "defeat" | "kiss" | "refuse" | "signature";

export interface FriendIn {
  username: string;
}

export interface FriendOut {
  id: string;
  name: string;
  username: string | null;
  presence: Presence;
}

export interface FriendProfileOut {
  id: string;
  name: string;
  username: string | null;
  since: string;
  stats: StatsOut;
}

export interface FriendsOut {
  friends: FriendOut[];
  received: PersonOut[];
  sent: PersonOut[];
  invites: InviteOut[];
}

export interface GuestIn {
  name: string;
}

export interface InviteIn {
  friend_id: string;
}

export interface InviteOut {
  code: string;
  from_name: string;
}

export interface JoinIn {
  character: string;
  look?: string | null;
}

export type Json = Record<string, unknown>;

export interface LoginIn {
  email: string;
  password: string;
}

export interface MatchOut {
  id: string;
  board: string;
  map: string;
  finished_at: string;
  winner_id: string | null;
  players: MatchPlayerOut[];
}

export interface MatchPlayerOut {
  player_id: string;
  name: string;
  character: string;
  is_bot: boolean;
  team: number | null;
  is_me: boolean;
  won: boolean;
}

export interface OrganizadorIn {
  code: string;
  state: string;
}

export interface PartyIn {
  code?: string | null;
  board: string;
  map: string;
  characters: string[];
  bots?: number[];
  charged_abilities?: boolean;
  team_size?: 0 | 2 | 3;
}

export interface PartySeatIn {
  bot: boolean;
}

export interface PersonOut {
  id: string;
  name: string;
  username: string | null;
}

export type Presence = "online" | "playing" | "offline";

export interface ProgressOut {
  level: number | null;
}

export interface RankingEntry {
  name: string;
  played: number;
  won: number;
  is_me: boolean;
}

export interface RecordingOut {
  opening: Json;
  commands: Json[];
}

export interface RegisterIn {
  name: string;
  email: string;
  password: string;
}

export interface ReplayOut {
  match: MatchOut;
  recording: RecordingOut;
}

export interface RoomIn {
  board: string;
  map: string;
  character: string;
  look?: string | null;
  is_public?: boolean;
  hourglass?: boolean;
}

export type RoomKind = "online" | "party";

export interface RoomListing {
  code: string;
  board: string;
  map: string;
  host_name: string;
  characters: string[];
  max_players: number;
  team_size: number;
}

export interface RoomOut {
  code: string;
  kind: RoomKind;
  status: RoomStatus;
  board: string;
  map: string;
  is_public: boolean;
  hourglass: boolean;
  team_size: number;
  is_host: boolean;
  is_member: boolean;
  seats: SeatOut[];
}

export interface RoomPatch {
  board?: string | null;
  map?: string | null;
  is_public?: boolean | null;
  hourglass?: boolean | null;
  team_size?: 0 | 2 | 3 | null;
}

export type RoomStatus = "lobby" | "playing" | "closed";

export interface SeatOut {
  id: string;
  user_id: string | null;
  has_account: boolean;
  name: string | null;
  character: string;
  look: string | null;
  is_bot: boolean;
  is_host: boolean;
  is_me: boolean;
  is_mine: boolean;
  companion_of: string | null;
  ready: boolean;
  team: number | null;
  emote: Emote | null;
  emote_at: string | null;
}

export interface SeatPatch {
  character?: string | null;
  look?: string | null;
  team?: number | null;
  ready?: boolean | null;
  emote?: Emote | null;
}

export interface StatsOut {
  played: number;
  won: number;
  characters: CharacterRecord[];
}

export interface TokenOut {
  access_token: string;
  user: UserOut;
}

export interface UserOut {
  id: string;
  name: string;
  username: string | null;
  email: string | null;
  is_guest: boolean;
  has_organizador: boolean;
}

export interface UsernameIn {
  username: string;
}

export interface WaysIn {
  organizador: boolean;
}
