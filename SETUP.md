# Setup: what only you can do

The planner already runs with sample data. These steps connect it to a real database so accounts and syncing work. They take about 15 minutes. **Never paste a key or password into a chat.**

## 1. Create the database

1. Go to supabase.com and sign in.
2. Click **New project**. Give it any name, choose **Mumbai (ap-south-1)** as the region, and let it generate a database password. Save that password in your password manager. The app never needs it.
3. Wait until the project says it is ready.

The free plan allows two active projects and pauses one after a week without use. If it pauses, open the project and click **Restore**.

## 2. Create the tables

1. In the project, open **SQL Editor** and click **New query**.
2. Open `supabase/migrations/0001_tables.sql`, copy all of it, paste it in, click **Run**. It should say "Success".
3. Do the same with `0002_security_and_sync.sql`, then `0003_account.sql`. The order matters. Run each one once.
4. Open **Table Editor**. You should see 25 tables, none marked "Unrestricted".

## 3. Connect the app

1. In Supabase, open **Project Settings**, then **API Keys**. Copy the **publishable** key (it starts with `sb_publishable_`). The project URL is under **Data API**.
2. In this folder, copy `.env.example` to `.env.local` and fill in both lines.
3. Never put a **secret** or `service_role` key there. The build stops if it finds one.

## 4. Accounts, for the private version

1. Open **Authentication**, then **Sign In / Providers**, then **Email**. Turn **off** "Confirm email". Supabase's own sender only reaches members of your project team, so nobody else would get the message.
2. On the same page set the minimum password length to 10.
3. Under **Authentication**, **URL Configuration**, set the Site URL to where the app runs, for example `http://localhost:4173`, and add `http://localhost:4173/reset/` to the redirect list.

## 5. Try it

```powershell
npm install
```
```powershell
npm run build
```
```powershell
npm run serve
```

Open http://localhost:4173, create your account, then have the second person create theirs. Sign in on a second device or a private window and check that a tick appears on both.

## 6. Close the door

When both accounts exist, go back to **Authentication**, **Sign In / Providers** and turn **off** "Allow new users to sign up".

Password reset by email needs an email (SMTP) provider, which can wait. Until then you can set someone's password from **Authentication**, **Users**.

## 7. Put it online

Not done yet, and not tested: nothing has been deployed. Cloudflare's free plan is enough. Do steps 1 to 5 first if you want accounts, because the database address is fixed at build time.

1. Set `SITE_URL` in `src/lib/config.ts` and the project name in `wrangler.jsonc`.
2. Build it, then sign in to Cloudflare. A browser window opens. The second command downloads Cloudflare's tool.

```powershell
npm run build
```
```powershell
npx wrangler login
```

3. Send it.

```powershell
npx wrangler deploy
```

4. Open the address it prints. In Supabase, under **Authentication**, **URL Configuration**, set the Site URL to that address and add the same address with `/reset/` to the redirect list.

To have Cloudflare build from GitHub instead, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command. Set `NODE_VERSION` to 22, and add the two lines from `.env.local` as build variables.

Search engines are asked not to list the site until you change `LISTED`. See `LAUNCH_CHECKLIST.md` before anyone outside the family uses it.
