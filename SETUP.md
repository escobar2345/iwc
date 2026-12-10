# Set up IWC 2026

This is the path from a preview on your laptop to a live competition. You do not need a database to look at the site. You do need one before real writers register.

## 1. Preview first (no database)

```bash
npm install
npm run dev
```

Open http://localhost:5173. A brown bar at the top says **Demo preview**. Sample poems, stories, and votes live in this browser only. Sign-in shortcuts are on the Sign in page. Password for every demo account: `demo1234`.

Do not send writers to a site that still shows that bar. Their votes would not be shared with anyone else.

## 2. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project. Pick a region close to Nigeria if one is offered (EU is fine).
2. Wait until the project is ready.
3. Open **SQL Editor → New query**.
4. Paste the whole file `supabase/migrations/20261207120000_iwc_init.sql` and run it.
5. You should see success. If a line says an object already exists, the earlier part of the file already ran. On a brand-new project it should run cleanly once.

That file creates the tables, the vote rules, Row Level Security, the live-update publication, and a public `avatars` bucket for optional profile photos.

Leave Row Level Security **on**. The website is safe to ship with the public anon key only because those policies decide who can read and write.

## 3. Turn on email confirmation

1. **Authentication → Sign In / Providers → Email**.
2. Leave Email enabled. Turn **Confirm email** on for the live event.
3. **Authentication → URL configuration**:
   - Site URL: your real address, for example `https://iwc.example.com`
   - Add redirect URLs: that same address, and `http://localhost:5173` if you will test from your laptop.

While you are only testing, you can leave confirmation off. Supabase then marks the email confirmed immediately, and the vote rule still passes. Turn confirmation **on** before you announce the competition.

The site never sees your service role key. Do not paste that key into `.env.local` or into the host’s build settings.

## 4. Make your own account an admin

1. On the site (once it points at Supabase), register or create a reader account with **your** email and confirm it.
2. In the SQL editor run, with your real email:

```sql
update public.profiles
set role = 'admin'
where email = 'you@example.com';
```

3. Sign out of the site and sign in again. You will see **Admin**.

To add a judge: ask them to create an account, then on the Admin → People tab enter their email and choose **Promote to judge**. Or:

```sql
update public.profiles set role = 'judge' where email = 'judge@example.com';
```

## 5. Connect the site

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_VOTE_VIA_EDGE=true
```

The URL and the anon key are under **Project Settings → API**. The anon key is public by design. The service role key is not.

Restart `npm run dev`. The brown demo bar should be gone. A new registration now creates a real account.

Vite reads these variables **when it builds**. If you deploy first and add the keys later, the live site will still be in demo mode. Set the variables, then build again.

## 6. Optional: bind votes to a network address

The database already enforces one vote per account per entry, blocks self-votes, requires a confirmed email, rejects temporary inboxes, and slows anyone casting more than 8 votes in 10 minutes.

A second check is a salted hash of the voter’s IP, so the desk can see many accounts from one network. The browser is not allowed to invent that hash. Only the edge function can.

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set IP_HASH_SALT=paste-a-long-random-string
npx supabase functions deploy cast-vote --no-verify-jwt=false
```

Keep `VITE_VOTE_VIA_EDGE=true`. If the function is not deployed yet, the site falls back to the database vote and the admin list shows **IP not bound**. The other rules still hold. Do not change `IP_HASH_SALT` later or old hashes will no longer group.

You can also turn on Supabase’s captcha (Authentication → Attack protection) if signup abuse shows up. That needs a captcha provider key from you. The site does not ship with one.

## 7. Confirm live vote counts

1. **Database → Publications → supabase_realtime**. `entries` should be in the list (the SQL added it).
2. Publish an entry from Admin.
3. Open that entry on a phone and on a laptop, signed in as two different readers.
4. Vote on one. The number on the other should change without a refresh.

## 8. If the site sends you to a Vercel login

The app does not redirect to Vercel. A page that asks you to log in to Vercel, or a phone error that the connection was reset, is Deployment Protection on the Vercel project. That setting answers before any file in this repo is served. The public address currently responds with a redirect to `vercel.com/sso-api`.

In the Vercel project, open **Settings → Deployment Protection** and limit Vercel Authentication to preview deployments. `vercel.json` only sends paths such as `/admin` and `/judge` to `index.html` so a refresh still loads the app. It does not set a password or a redirect to vercel.com.

## 9. Deploy

The site is a static app. `npm run build` writes `dist/`.

Set the same `VITE_…` variables in the host’s **build** environment, then build.

- **Vercel**: import the repo. `vercel.json` already sends every path to `index.html`, so a shared vote link like `/e/MKTP23` survives a refresh.
- **Netlify**: `public/_redirects` does the same job. Build command `npm run build`, publish directory `dist`.
- Any other host: serve `dist` and rewrite unknown paths to `index.html`.

After deploy, set the Supabase Site URL to that address (step 3) so confirmation emails return to the right place.

Change the public wording before you announce it:

- Dates, theme, contact email: `src/content/event.js`
- The contact address in that file is a placeholder (`hello@intertextualwriting.example`).

Have someone who handles your legal wording read `/consent` if you want it checked. The page is written in plain language for writers.

## 10. How to run the month

From **Admin**:

- **Registration**, **Submissions**, and **Voting** open and close the stages. The home page pills follow these switches, not only the printed dates.
- New writing arrives as **In review**. Open the entry, then **Publish**. Only published entries can be voted on.
- **Publish on submit** skips that review. Leave it off unless you want every submission public immediately.
- **Results page** reveals the ranking. Until then, readers see the date and nothing else. You can preview the table while it is still hidden.
- Vote share defaults to **0.40** (40%) and judge share to **0.60** (60%). They must add up to 1.
- **Votes** shows flags. Remove a vote only with a reason. The public count drops at once, and that reader cannot vote for that entry again.

Judges sign in and use **Judges**. They score craft, originality, conversation, and language from 1 to 10. They do not see each other’s notes. Scores lock once results are public. Hide the results page again if you need to reopen scoring.

## 11. The voting rule

A reader may support as many writers as they like, but only **once per entry**.

They must be signed in. For the live event their email must be confirmed. They cannot vote for their own entry. Throwaway inboxes (Mailinator and the like) are rejected. More than 8 votes in any 10 minutes is refused until the window passes. That is enough for a person and awkward for a script.

The desk can remove a vote. The account, a browser id, and (when the edge function is on) an IP hash are what the Votes tab uses to flag:

- **Fresh account** — the account was created less than 10 minutes before the vote
- **Burst voting** — 4 or more votes by that account inside 2 minutes
- **Shared device** — the same browser id used by 3 or more accounts

Flags are clues, not automatic bans. You choose what to remove. This will not stop a determined person with many phones and many real emails. It will stop the casual pile-on, and it gives you a list to act on. Email confirmation is the part that matters most, so leave it on.

## 12. Before you announce

- Demo bar is gone.
- You can sign in as admin.
- A test writer can register, submit, and see the entry only after you publish it.
- A second account can vote once, and a second vote is refused.
- The count changes on another phone without a refresh.
- WhatsApp share opens a message with the entry link.
- Confirmation emails arrive and the link returns to your domain.
- Contact email in `src/content/event.js` is yours.
