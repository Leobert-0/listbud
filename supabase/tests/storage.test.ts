import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { actAs, openTestDb } from "./openTestDb";
import { addPeople, HOME, OTHER_HOME, type Person, people } from "./people";

const ID = "01KDA0000000000000000000AA";
const everybody = Object.keys(people) as Person[];
const REFUSED = "violates row-level security";

let db: PGlite;
beforeAll(async () => {
  db = await openTestDb();
  await addPeople(db);
  await db.query("insert into storage.buckets (id, name) values ('other', 'other')");
  await db.query(
    "insert into storage.objects (bucket_id, name) values ('receipts', $1), ('receipts', $2), ('other', $1)",
    [`${HOME}/2025/${ID}.jpg`, `${OTHER_HOME}/2025/${ID}.jpg`],
  );
}, 30_000);

const upload = (person: Person, name: string, bucket = "receipts") =>
  actAs(db, people[person], (tx) =>
    tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]),
  );

it("is private, and takes JPEG and PDF files up to 5 MB", async () => {
  const { rows } = await db.query("select * from storage.buckets where id = 'receipts'");
  expect(rows).toEqual([
    {
      id: "receipts",
      name: "receipts",
      public: false,
      file_size_limit: 5 * 1024 * 1024,
      allowed_mime_types: ["image/jpeg", "application/pdf"],
    },
  ]);
});

describe.each(everybody)("the %s", (person) => {
  const isIn = person === "owner" || person === "member" || person === "viewer";
  const mayAdd = person === "owner" || person === "member";

  it("sees only the files of their own household", async () => {
    const { rows } = await actAs(db, people[person], (tx) =>
      tx.query<{ name: string }>("select name from storage.objects"),
    );
    const home = isIn ? HOME : person === "stranger" ? OTHER_HOME : null;
    expect(rows.map(({ name }) => name)).toEqual(home ? [`${home}/2025/${ID}.jpg`] : []);
  });

  it("adds a file only as an owner or a member", async () => {
    const adding = upload(person, `${HOME}/2026/${ID.replace("AA", `A${everybody.indexOf(person)}`)}.jpg`);
    if (mayAdd) await expect(adding).resolves.toBeDefined();
    else await expect(adding).rejects.toThrow(REFUSED);
    await db.query("delete from storage.objects where name like '%/2026/%'");
  });

  it("does not replace, move or delete a file", async () => {
    const act = (sql: string) => actAs(db, people[person], (tx) => tx.query(sql));
    expect((await act("update storage.objects set name = name || 'x'")).affectedRows).toBe(0);
    expect((await act("delete from storage.objects")).affectedRows).toBe(0);
  });
});

it("takes the small photo next to the large one", async () => {
  await expect(upload("member", `${HOME}/2026/${ID}.thumb.jpg`)).resolves.toBeDefined();
  await expect(upload("member", `${HOME}/2026/${ID}.thumb.pdf`)).rejects.toThrow(REFUSED);
  await db.query("delete from storage.objects where name like '%/2026/%'");
});

it.each([
  ["another household", `${OTHER_HOME}/2026/${ID}.jpg`],
  ["no household", `${ID}.jpg`],
  ["a folder above", `${HOME}/../${OTHER_HOME}/${ID}.jpg`],
  ["a deeper folder", `${HOME}/2026/12/${ID}.jpg`],
  ["another kind of file", `${HOME}/2026/${ID}.html`],
  ["a name that is not an ID", `${HOME}/2026/meralco.jpg`],
])("an owner cannot add a file to %s", async (_, name) => {
  await expect(upload("owner", name)).rejects.toThrow(REFUSED);
});

it("an owner cannot use another bucket", async () => {
  await expect(upload("owner", `${HOME}/2026/${ID}.jpg`, "other")).rejects.toThrow(REFUSED);
});
