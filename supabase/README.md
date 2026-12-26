# Supabase

The database, its access rules and the one server function of ListBud. The app works without any of it.

| Path | What it is |
|---|---|
| `config.jsonc` | Settings of the local stack |
| `migrations/` | The tables and their access rules, in the order of their numbers |
| `tests/` | Who may read and write what |
| `functions/` | The Edge Function for Ask |
| `templates/` | The emails with a code |

## Make the online project (once, by the owner of the account)

1. On [supabase.com](https://supabase.com), make a project named `listbud` in the region **Southeast Asia (Singapore)**. Keep the database password in a password manager. Nobody needs it for the app.
2. Under **Project Settings > JWT Keys**, check that the project signs with an asymmetric key (ES256 or RS256), not with the old shared secret.
3. Under **Authentication > Sign In / Providers > Email**, set the shortest password to 8 characters and keep "Confirm email" on.
4. Copy the project URL and the **publishable** key (`sb_publishable_...`) to `apps/web/.env.local`, as in `apps/web/.env.example`. The secret key stays on that page.
5. Under **Authentication > Emails**, connect an SMTP provider, and put the text of `templates/confirmation.html` in "Confirm sign up" and `templates/recovery.html` in "Reset password". They contain a code. The standard ones have a link, which the app cannot use. Without your own SMTP, only members of the Supabase team get emails.
6. Put the tables there:

   ```sh
   bunx supabase login
   bunx supabase link --project-ref <the ID in the project URL>
   bunx supabase db push --remote --dry-run   # shows what it would do
   bunx supabase db push --remote
   ```

7. For Ask, once an AI provider is chosen: write the call in `functions/ask/provider.ts`, set `LLM_PROVIDER`, `LLM_API_KEY` and `LLM_MODEL` with `bunx supabase secrets set`, and put the function online with `bunx supabase functions deploy ask`. Without this, Ask answers what the device can answer.

Never run `db reset --remote`: it erases the online database.

## Without Docker and without a project

`bun run fake:cloud` starts a stand-in at `http://localhost:54321`: the real SQL and access rules in memory, behind the few requests that the app makes. Use it with `VITE_DATA_MODE=local`, `VITE_SUPABASE_URL=http://localhost:54321` and `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fake`. The code of every email is `123456`; with `--confirm` a new account needs it. With `--ask`, a few fixed lines answer in the place of an AI model: they look for the last two words of the question. Everything is gone when it stops.

It is not Supabase. Before a release, the same steps are tried on a real project.

## On your own computer

`bunx supabase start` runs everything in Docker, and `bunx supabase db reset` builds the local database again from the migrations. The tests in `tests/` need neither: they run in PGlite, with `bun run test`.
