/**
 * The stand-in project over HTTP, to try accounts and sync in a browser or on the emulator without Docker.
 * Usage: bun run fake:cloud, and in apps/web/.env.local the address and any key that starts with sb_publishable_.
 * With --ask, a few fixed lines take the place of the AI model.
 * Everything is gone when it stops. The code of every email is 123456.
 */
import { createServer } from "node:http";
import { createFakeProject } from "./fakeProject";
import { scriptedModel } from "./scriptedModel";

const PORT = 54321;
const project = await createFakeProject({
  confirmEmail: process.argv.includes("--confirm"),
  askModel: process.argv.includes("--ask") ? scriptedModel : null,
});

createServer(async (incoming, outgoing) => {
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) headers.set(name, String(value));
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*, authorization",
    "access-control-allow-methods": "*",
    "access-control-expose-headers": "*",
  };
  if (incoming.method === "OPTIONS") {
    outgoing.writeHead(204, cors).end();
    return;
  }
  const answer = await project.fetch(`http://localhost:${PORT}${incoming.url}`, {
    method: incoming.method ?? "GET",
    headers,
    ...(chunks.length > 0 && { body: Buffer.concat(chunks) }),
  });
  outgoing.writeHead(answer.status, { ...Object.fromEntries(answer.headers), ...cors });
  outgoing.end(Buffer.from(await answer.arrayBuffer()));
}).listen(PORT);

process.stdout.write(`The stand-in project is at http://localhost:${PORT}\n`);
