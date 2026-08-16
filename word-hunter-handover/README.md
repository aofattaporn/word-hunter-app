# Word Hunter — handover to Claude Code

## Supabase project (already created and migrated)
- Project name: word-hunter
- Project ref: puuxfqllobvkxyrfvtmc
- Region: ap-southeast-1
- URL: https://puuxfqllobvkxyrfvtmc.supabase.co
- Publishable key: sb_publishable_euK_88awS6RgwC0Dui4mXw_bjL_7PoJ
- Tables: games, word_entries, review_stats (RLS enabled, see schema.sql)
- Seed data: games row with slug 'dqm6' (Dragon Quest Monsters VI)

## Files in this folder
- `word-hunter.jsx` — current React component (Claude artifact), UI/UX is done,
  currently persists to `window.storage` (artifact-only storage, not real
  Supabase). Theme: dark ink + gold "monster hunter" vocab log. 4 tabs: add
  word, card browser, flashcard review, multiple-choice quiz game.
- `schema.sql` — the exact migration already applied to the Supabase project
  above (kept for reference / re-applying elsewhere).

## What's left to build
1. Scaffold a real app (Vite or Next.js) and port `word-hunter.jsx` in —
   it only depends on `react` and `lucide-react`, no other libs, so it's a
   straight copy with import path fixes.
2. `npm install @supabase/supabase-js`, create a client with the URL +
   publishable key above.
3. Add auth — start with anonymous sign-in (`supabase.auth.signInAnonymously()`)
   so the app works immediately without a signup flow; upgrade to magic-link
   email later if persistent accounts across devices are wanted.
4. Replace the `useWords()` hook (currently backed by `window.storage`) with
   Supabase queries against `word_entries`:
   - select: `.from('word_entries').select('*').eq('user_id', uid)`
   - insert/delete as needed, keep the `unique(user_id, game_id, en)`
     constraint in mind (dedupe on the same word per game)
5. Add a game picker sourced from `games` (`select * from games`), since the
   schema already supports multiple games per user.
6. On quiz answers, upsert into `review_stats` (increment `correct_count` /
   `incorrect_count`, set `last_reviewed_at`) — this sets up future spaced
   repetition without further schema changes.

## Notes
- RLS is already correct and verified via Supabase security advisors (no
  lints) — every table restricts to `auth.uid() = user_id` except `games`,
  which is publicly readable and insertable only by its own creator.
- No cost: project is on the free tier ($0/month).
