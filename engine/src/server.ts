import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { RULES_VERSION } from "@/game/domain/core/rulesVersion";
import { apply, BadRequest, botCommand, catalog, newMatch, statusOf, timeoutCommand, viewsFor } from "./rules";

const PORT = Number(process.env.PORT ?? 4100);
const HOST = process.env.HOST ?? "127.0.0.1";
const MAX_BODY_BYTES = 16 * 1024 * 1024;

// Bodies come only from the FastAPI server, which validated whatever a player sent.
const ROUTES: Record<string, (body: any) => unknown> = {
  "GET /health": () => ({ ok: true, rules: RULES_VERSION }),
  "GET /catalog": catalog,
  "POST /matches": newMatch,
  "POST /apply": apply,
  "POST /project": ({ state, events = [], viewers }) => ({ views: viewsFor(state, events, viewers) }),
  "POST /status": ({ state }) => statusOf(state),
  "POST /bot": ({ state }) => ({ command: botCommand(state) }),
  "POST /timeout": ({ state }) => ({ command: timeoutCommand(state) }),
};

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new BadRequest("Body too large");
    chunks.push(chunk);
  }
  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new BadRequest("Invalid JSON");
  }
}

function reply(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const route = ROUTES[`${request.method} ${request.url}`];
  if (!route) return reply(response, 404, { error: "Unknown route" });
  const dealtUnder = request.headers["x-rules-version"];
  if (dealtUnder !== undefined && dealtUnder !== String(RULES_VERSION))
    return reply(response, 409, { error: "The match was dealt under other rules" });
  try {
    reply(response, 200, route(await readJson(request)));
  } catch (error) {
    if (error instanceof BadRequest) return reply(response, 400, { error: error.message });
    console.error(`[engine] ${request.method} ${request.url}`, error);
    reply(response, 500, { error: "Engine failure" });
  }
});

server.listen(PORT, HOST, () => console.log(`[engine] rules on http://${HOST}:${PORT}`));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.close(() => process.exit(0)));
