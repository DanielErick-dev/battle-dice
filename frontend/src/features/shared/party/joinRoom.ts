import {
  joinPartyOnChannel,
  RemoteGameClient,
  WebSocketTransport,
  type JoinRequest,
  type RemoteGameClientOptions,
} from "@/game/application/party";
import { roomSocketUrl } from "@/lib/api/url";

/** A GameClient for a room: on the FastAPI server when there is one, else on the TV's own browser or relay. */
export function joinRoom(room: string, request: JoinRequest, options?: RemoteGameClientOptions): RemoteGameClient {
  const url = roomSocketUrl(room);
  return url
    ? new RemoteGameClient(() => new WebSocketTransport(url), request, options)
    : joinPartyOnChannel(room, request, options);
}
