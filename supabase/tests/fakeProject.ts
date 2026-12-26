import type { PGlite, Transaction } from "@electric-sql/pglite";
import { type AskModel, handleAsk } from "../functions/ask/handleAsk.ts";
import { actAs, openTestDb } from "./openTestDb";

/** The code in every email. Nothing is sent. */
export const EMAIL_CODE = "123456";

type User = { id: string; email: string; password: string; confirmed: boolean };
type Reply = { status: number; body?: unknown };
/** A Supabase project in memory: the real SQL and access rules, behind the few requests that ListBud makes. */
export type FakeProject = { url: string; db: PGlite; fetch: typeof fetch };

const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const refuse = (status: number, code: string, message = code): Reply => ({ status, body: { code, message } });
const name = (text: string) => {
  if (!/^[a-z_]+$/.test(text)) throw new Error(`Not a name: ${text}`);
  return text;
};
const literal = (text: string) => `'${text.replaceAll("'", "''")}'`;

type Options = {
  confirmEmail?: boolean;
  /** Who answers in the Edge Function. Without one it is "not-ready", as in the real project today. */
  askModel?: AskModel | null;
};

export async function createFakeProject({ confirmEmail = false, askModel = null }: Options = {}): Promise<FakeProject> {
  const db = await openTestDb();
  const users = new Map<string, User>();

  const publicUser = ({ id, email, confirmed }: User) => ({
    id,
    aud: "authenticated",
    email,
    email_confirmed_at: confirmed ? "2026-01-01T00:00:00Z" : null,
    identities: [{ id }],
    app_metadata: {},
    user_metadata: {},
    created_at: "2026-01-01T00:00:00Z",
  });

  function session(user: User): Reply {
    const expires_at = Math.floor(Date.now() / 1000) + 3600;
    const payload = { sub: user.id, exp: expires_at, role: "authenticated", email: user.email };
    const access_token = `${base64({ alg: "none", typ: "JWT" })}.${base64(payload)}.${base64("fake")}`;
    return {
      status: 200,
      body: {
        access_token,
        token_type: "bearer",
        expires_in: 3600,
        expires_at,
        refresh_token: `refresh-${user.id}`,
        user: publicUser(user),
      },
    };
  }

  function userOf(request: Request): string | null {
    const token = request.headers.get("authorization")?.split(".")[1];
    return token ? (JSON.parse(Buffer.from(token, "base64url").toString()).sub ?? null) : null;
  }

  async function auth(path: string, url: URL, request: Request): Promise<Reply> {
    const input = request.method === "GET" ? {} : await request.json().catch(() => ({}));
    const email = String(input.email ?? "").toLowerCase();
    const user = users.get(email);
    switch (path) {
      case "signup": {
        if (user) return { status: 200, body: { ...publicUser(user), identities: [] } };
        const made = { id: crypto.randomUUID(), email, password: input.password, confirmed: !confirmEmail };
        users.set(email, made);
        await db.query("insert into auth.users (id) values ($1)", [made.id]);
        return confirmEmail ? { status: 200, body: publicUser(made) } : session(made);
      }
      case "token": {
        if (url.searchParams.get("grant_type") === "refresh_token") {
          const known = [...users.values()].find(({ id }) => input.refresh_token === `refresh-${id}`);
          return known ? session(known) : refuse(400, "refresh_token_not_found");
        }
        if (!user || user.password !== input.password) return refuse(400, "invalid_credentials");
        return user.confirmed ? session(user) : refuse(400, "email_not_confirmed");
      }
      case "verify":
        if (!user || input.token !== EMAIL_CODE) return refuse(403, "otp_expired");
        user.confirmed = true;
        return session(user);
      case "recover":
      case "resend":
        return { status: 200, body: {} };
      case "logout":
        return { status: 204 };
      case "user": {
        const me = [...users.values()].find(({ id }) => id === userOf(request));
        if (!me) return refuse(403, "session_not_found");
        if (input.password === me.password) return refuse(422, "same_password");
        if (input.password) me.password = input.password;
        return { status: 200, body: publicUser(me) };
      }
      default:
        return refuse(404, "not_found");
    }
  }

  /** The filters of a request, in the way PostgREST writes them: `rev=eq.3`. */
  function conditions(search: URLSearchParams): string {
    const operators: Record<string, string> = { eq: "=", gt: ">", gte: ">=", lt: "<", lte: "<=" };
    const one = (column: string, test: string): string => {
      const [, operator = "", value = ""] = /^([a-z]+)\.(.*)$/s.exec(test) ?? [];
      if (operator === "in") {
        const values = value
          .slice(1, -1)
          .split(",")
          .map((item) => literal(item.replaceAll('"', "")));
        return `${name(column)} in (${values.join(",")})`;
      }
      const sign = operators[operator];
      if (!sign) throw new Error(`Unknown filter: ${test}`);
      return `${name(column)} ${sign} ${literal(value.replace(/^"(.*)"$/, "$1"))}`;
    };
    /** `(a.gt."1",and(a.eq."1",b.gt."2"))`, as far as ListBud uses it: no comma or bracket inside a value. */
    const group = (text: string, sign: string): string => {
      const parts = text.slice(1, -1).match(/and\([^)]*\)|[^,]+/g) ?? [];
      const each = parts.map((part) => {
        if (part.startsWith("and(")) return group(part.slice(3), " and ");
        const dot = part.indexOf(".");
        return one(part.slice(0, dot), part.slice(dot + 1));
      });
      return `(${each.join(sign)})`;
    };
    const special = new Set(["select", "order", "limit", "offset", "columns", "on_conflict"]);
    const parts = [...search]
      .filter(([key]) => !special.has(key))
      .map(([column, test]) => (column === "or" ? group(test, " or ") : one(column, test)));
    return parts.length > 0 ? ` where ${parts.join(" and ")}` : "";
  }

  async function rest(path: string, { searchParams: search }: URL, request: Request): Promise<Reply> {
    const input = request.method === "GET" ? null : await request.json();
    const prefer = request.headers.get("prefer") ?? "";
    const columns = (search.get("select") ?? "*").split(",").map((column) => (column === "*" ? "*" : name(column)));

    const work = async (tx: Transaction): Promise<unknown> => {
      const json = async (sql: string, values: unknown[] = []) =>
        (await tx.query<{ body: unknown }>(sql, values)).rows[0]?.body;
      if (path.startsWith("rpc/")) {
        const names = Object.keys(input).map((key, index) => `${name(key)} => $${index + 1}`);
        return json(`select to_json(public.${name(path.slice(4))}(${names.join(", ")})) as body`, Object.values(input));
      }
      const table = `public.${name(path)}`;
      const where = conditions(search);
      const listed = (source: string) =>
        `with found as (${source}) select coalesce(json_agg(found), '[]') as body from found`;
      if (request.method === "GET") {
        const order = search
          .get("order")
          ?.split(",")
          .map((item) => item.split("."))
          .map(([column = "", direction]) => `${name(column)} ${direction === "desc" ? "desc" : "asc"}`);
        const sorted = order ? ` order by ${order.join(", ")}` : "";
        const limit = search.has("limit") ? ` limit ${Number(search.get("limit"))}` : "";
        return json(listed(`select ${columns.join(", ")} from ${table}${where}${sorted}${limit}`));
      }
      const wantsRows = prefer.includes("return=representation");
      const returning = wantsRows ? ` returning ${columns.join(", ")}` : "";
      const rows = [input].flat();
      const fields = Object.keys(rows[0]).map(name).join(", ");
      const values = `select ${fields} from json_populate_recordset(null::${table}, $1)`;
      const duplicates = prefer.includes("resolution=ignore-duplicates") ? " on conflict (id) do nothing" : "";
      const sql =
        request.method === "POST"
          ? `insert into ${table} (${fields}) ${values}${duplicates}`
          : `update ${table} set (${fields}) = (${values})${where}`;
      if (wantsRows) return json(listed(sql + returning), [JSON.stringify(rows)]);
      await tx.query(sql, [JSON.stringify(rows)]);
      return undefined;
    };
    try {
      const body = await actAs(db, userOf(request), work);
      return body === undefined ? { status: 204 } : { status: 200, body };
    } catch (error) {
      const { code = "", message = "" } = error as { code?: string; message?: string };
      return refuse(code === "42501" ? 403 : code === "23505" ? 409 : 400, code, message);
    }
  }

  const photos = new Map<string, Blob>();
  /** Storage says the real number in the text, and answers with 400. */
  const storageError = (statusCode: string, message: string): Reply => ({
    status: 400,
    body: { statusCode, error: message, message },
  });
  async function storage(path: string, request: Request): Promise<Reply> {
    const [, bucket, file] = /^object\/([^/]+)\/(.+)$/.exec(path) ?? [];
    if (!bucket || !file) return refuse(404, "not_found");
    if (request.method === "GET") {
      const { rows } = await actAs(db, userOf(request), (tx) =>
        tx.query("select 1 from storage.objects where bucket_id = $1 and name = $2", [bucket, file]),
      );
      const photo = photos.get(`${bucket}/${file}`);
      return rows.length > 0 && photo ? { status: 200, body: photo } : storageError("404", "Object not found");
    }
    // The client gives the file no name in the form, and Bun leaves such a field out.
    const form = Buffer.from(await request.arrayBuffer())
      .toString("latin1")
      .replace('name=""', 'name="file"');
    const headers = { "content-type": request.headers.get("content-type") ?? "" };
    const fields = await new Response(Buffer.from(form, "latin1"), { headers }).formData();
    const sent = [...fields.values()].find((value) => value instanceof Blob);
    if (!sent) return storageError("400", "No file");
    try {
      await actAs(db, userOf(request), (tx) =>
        tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, file]),
      );
    } catch (error) {
      const isThere = (error as { code?: string }).code === "23505";
      return isThere ? storageError("409", "Duplicate") : storageError("403", "Unauthorized");
    }
    photos.set(`${bucket}/${file}`, new Blob([await sent.arrayBuffer()], { type: sent.type }));
    return { status: 200, body: { Key: `${bucket}/${file}` } };
  }

  /** In the place of supabase/functions/ask/index.ts, which only Deno can run. */
  async function ask(request: Request): Promise<Response> {
    const person = userOf(request);
    if (!person) return Response.json({ code: "MISSING_CREDENTIALS" }, { status: 401 });
    const mayAsk = async () => {
      const { rows } = await actAs(db, person, (tx) =>
        tx.query<{ allowed: boolean }>("select public.use_ask_quota() as allowed"),
      );
      return rows[0]?.allowed === true;
    };
    return handleAsk(request, { askModel, mayAsk, log: () => {} });
  }

  async function answer(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/functions/v1/ask") return ask(request);
    const [, part, , ...rest_] = url.pathname.split("/");
    const path = rest_.join("/");
    const { status, body } =
      part === "auth"
        ? await auth(path, url, request)
        : part === "rest"
          ? await rest(path, url, request)
          : part === "storage"
            ? await storage(path, request)
            : refuse(404, "not_found");
    if (body instanceof Blob) return new Response(body, { status, headers: { "content-type": body.type } });
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      // With this header, the client reads the code of an error from `code`.
      headers: { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" },
    });
  }

  return {
    url: "http://fake.project",
    db,
    fetch: (input, init) => answer(new Request(input, init)),
  };
}
