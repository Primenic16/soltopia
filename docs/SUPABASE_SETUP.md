# Supabase setup for referral rewards

The game pays **+200 $TOPIA** when a friend joins through your share link and clears a first mission.
The server checks this with Supabase. Until the steps below are done, the game works as before; it
just never pays referral rewards.

1. In the Supabase dashboard, open your project (or create one).
2. In **SQL Editor**, paste and run `supabase/migrations/001_referrals.sql`.
3. In **Project Settings → API**, copy the **Project URL** and the **service_role** secret key.
4. Add them to `.env.local` (never commit this file, never paste the key in chat):
   ```
   SUPABASE_URL=https://<your-project>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service_role key>
   ```
5. Add the same two variables as **secrets** in the Cloudflare deploy settings.
6. Restart the dev server.

## How it works

- No accounts yet: a referrer is a random share code, plus a secret token that stays on their device
  (only its hash goes to Supabase). A friend is a random device id.
- A friend who arrived through `?ref=<code>` reports once, after clearing a first mission.
- The referrer's game collects confirmed friends at most every 30 minutes, capped at 5 a day by the server.
- The tables have row-level security on and no policies, so only the server (service role) can use them.

## Limits

Saves still live in each browser, so a determined player could make several devices to refer
themselves. The first-mission rule and the 5-a-day cap make that slow. Real protection needs balances
on the server, which is a bigger change.
