# Put IWC online

The site already runs as a labelled demo with no keys. Real writers, payments, and scores need two accounts: Supabase and Paystack. You do not write code. You paste keys and run one SQL file.

**One path.** In the Supabase SQL editor, run only `supabase/migrations/20261212180000_iwc27_complete.sql`. The two older files in that folder do nothing. If you use the Supabase CLI, `supabase db push` runs them in order and only the complete file creates the competition.

**TODO — set the desk email before you announce the site.** There is one address, `CONTACT_EMAIL` in `src/content/edition.js`. The SQL seed uses that same address (`hello@iwc.example` until you change it). After you are an admin, set it in **Admin → Settings** and save. The footer, the consent page, and the contact page all read that saved value.

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) and create a project. A region in Europe is fine.
2. Open **SQL Editor → New query**.
3. Open `supabase/migrations/20261212180000_iwc27_complete.sql` from this project, copy the whole file, paste it into the query, and run it.
4. You should see success. Then run `supabase/migrations/20261213120000_contestant_login_and_vote_price.sql` the same way.

The first file creates the competition. The second sets the vote price to ₦200, adds contestant sign-in, and keeps results at 60% judges and 40% paid votes. If the database already has the first file, run only the second.

## 2. Allow sign-in from your website

1. **Authentication → Sign In / Providers → Email**. Leave Email on. Turn **Confirm email** on before you announce the competition.
2. **Authentication → URL configuration**.
   - Site URL: your live address, for example `https://iwc-rho.vercel.app`
   - Redirect URLs: that same address, `https://iwc-rho.vercel.app/reset`, and `http://localhost:5173` if you test on your laptop.

## 3. Make yourself the admin

1. On the site, after it points at Supabase, register with your own email and confirm it.
2. In the SQL editor, with your real email:

```sql
update public.iwc_profiles
set role = 'admin'
where email = 'you@example.com';
```

3. Sign out and sign in again. You will see **Admin**.

## 4. Deploy the three Paystack functions

Install the Supabase CLI, then from this project folder:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy paystack-init
supabase functions deploy paystack-verify
supabase functions deploy paystack-webhook
supabase functions deploy contestant-login
supabase secrets set PAYSTACK_SECRET_KEY=sk_live_or_test
```

The project ref is in the Supabase URL: `https://YOUR_PROJECT_REF.supabase.co`.

## 5. Paystack

1. In Paystack, copy the **public** key and the **secret** key. The secret key was set in the command above. It must never go in the website or in Vercel.
2. Paystack → Settings → Webhooks. URL:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/paystack-webhook
```

3. The site sends people to Paystack and Paystack calls that address when a payment succeeds. The same payment reference is recorded only once.

## 6. Vercel

In the Vercel project **iwc**, Settings → Environment Variables, for Production:

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_PAYSTACK_PUBLIC_KEY=pk_live_or_test
```

The anon key and the public Paystack key are meant to be in the website. The service role key and the Paystack secret are not.

Redeploy after saving the variables. Vite reads them at build time. A deploy from before the variables were saved is still the demo.

The brown **Demo preview** bar disappears when those three variables are present. The sign-in page then hides the demo account buttons.

## 7. Check it

Register a test writer, pay the registration fee in Paystack test mode, publish them from Admin, then buy one vote. The vote count should move only after Paystack confirms it. Signing in on a second browser should show the same count.
