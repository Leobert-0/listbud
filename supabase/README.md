# Supabase

The database, its access rules and the one server function of ListBud. The app works without any of it.

| Path | What it is |
|---|---|
| `config.jsonc` | Settings of the local stack |
| `migrations/` | The tables and their access rules, in the order of their numbers |
| `tests/` | Who may read and write what |
| `functions/` | The Edge Function for Ask |

## Make the online project (once, by the owner of the account)

1. On [supabase.com](https://supabase.com), make a project named `listbud` in the region **Southeast Asia (Singapore)**. Keep the database password in a password manager. Nobody needs it for the app.
2. Under **Project Settings > JWT Keys**, check that the project signs with an asymmetric key (ES256 or RS256), not with the old shared secret.
3. Under **Authentication > Sign In / Providers > Email**, set the shortest password to 8 characters and keep "Confirm email" on.
4. Copy the project URL and the **publishable** key (`sb_publishable_...`) to `apps/web/.env.local`, as in `apps/web/.env.example`. The secret key stays on that page.
5. Put the tables there:

   ```sh
   bunx supabase login
   bunx supabase link --project-ref <the ID in the project URL>
   bunx supabase db push --remote --dry-run   # shows what it would do
   bunx supabase db push --remote
   ```

Never run `db reset --remote`: it erases the online database.

## On your own computer

`bunx supabase start` runs everything in Docker, and `bunx supabase db reset` builds the local database again from the migrations. The tests in `tests/` need neither: they run in PGlite, with `bun run test`.
