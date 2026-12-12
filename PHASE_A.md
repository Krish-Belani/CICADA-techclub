# Phase A · Verified access and student profiles

[Production site](https://cicada-iim-sambalpur.vercel.app/) · [Database changes](DATABASE_SCHEMA.md) · [Status](PROJECT_STATUS.md)

## For students and staff

1. Choose **Student Login**. Use an address ending exactly in @iimsambalpur.ac.in. Existing users should sign in with their current password. New students can choose **Create an account**.
2. Enter the six-digit code from Appwrite. If an old session is open, choose **Send code**. Codes expire after 15 minutes. Use **Resend code** if necessary. Never send your code to another person.
3. Go to **Dashboard → My profile**. Choose a photo, adjust the crop, select **Apply crop**, then **Save profile**. Removing a photo also requires saving. Each field, including your photo and roll number, starts private.
4. Use **Activity** to see 16 weeks of activity, solved-problem badges, contest history and submissions. **About → Members** shows shared profiles according to the viewer’s access.
5. The existing administrator keeps the role. After email verification, the **Admin** link appears on the dashboard for confirmed cicada-admins members. Verification alone grants no administrator privileges.

## Source files

The repository contains complete files. The application change is commit 9f1c851, relative to bc72060.

- Sign-in and membership validation live in app/SignIn.tsx, app/api/access/route.ts, lib/auth.ts, functions/identity.mjs and functions/runtime.mjs.
- Profile editing, photo cropping and history live in app/Profile.tsx, app/style.css, app/Portal.tsx, app/page.tsx and lib/club.ts.
- Server-side owner checks and projections live in functions/api/main.mjs, profiles.mjs and schema.mjs. The image dependency is pinned in functions/api/package.json.
- Tests are in tests/phase-a.test.mjs, tests/permissions.test.mjs, tests/profile-browser.mjs and tests/arena.test.mjs.

## Configuration and redeployment

The existing project uses Appwrite Singapore, one database, one storage bucket and two Appwrite Functions. The Next.js access route is served by Vercel. No new paid service or long-lived key is needed.

1. Use Node 24 and npm ci. Copy .env.example to .env.local only if overrides are needed. Configure localhost and the public Vercel host as Appwrite web platforms. Keep email and password authentication and email verification available.
2. Apply [the table permissions and directory schema](DATABASE_SCHEMA.md). Keep membership privacy enabled for email and other personal details. Create the verified-members team without user owners. Only the api function enrolls verified users with role member. Existing accounts and their data stay in place.
3. From functions/, create separate gzip tar archives with `tar czf ../api.tgz runtime.mjs identity.mjs api` and `tar czf ../judge.tgz runtime.mjs identity.mjs judge`. Exclude local dependency directories. Use Node 22, logging off and a 15-second function timeout.
4. For api use entrypoint api/main.mjs with execution restricted to users/verified. Its runtime scopes are rows.read, rows.write, teams.write, files.read and files.write. Build with `npm install --prefix api --omit=dev --no-audit --no-fund && node -e "require('./api/node_modules/sharp')"`.
5. For judge use entrypoint judge/main.mjs with execution restricted to team:verified-members. The only runtime scopes are rows.read and rows.write. No compilation command is needed.
6. Wait for both builds to be ready and activate them. Deploy the Next.js project to Vercel. Direct Vercel source uploads must include functions/identity.mjs, functions/api/schema.mjs and functions/judge/solve.mjs. The GitHub push alone does not guarantee deployment.

## Google OAuth setup still required

Appwrite currently has no Google client configured. The Google button is hidden until the provider is ready.

1. In [Appwrite Console](https://cloud.appwrite.io/console), open CICADA IIM Sambalpur and locate Google under Auth providers. Copy the exact callback URL.
2. In the institute-approved Google Cloud project, create a Web application OAuth client. Register the callback URL from Appwrite and configure consent for the intended audience.
3. Enter the client ID and secret directly in Appwrite and enable Google. Never put the secret in Git, chat, or a public environment variable.
4. Set NEXT_PUBLIC_GOOGLE_ENABLED=true for the Vercel project and rebuild. Verify an institute Google account and an unrelated test account. The server requires a verified account and a matching Google identity, including the provider’s user ID and exact institute domain.

## Test checklist

- [x] Run npm run lint, npx tsc --noEmit, npm test and npm run build.
- [x] Run the local production server with npm start -- -p 3221 and execute node tests/profile-browser.mjs. Set CHROME to a Chromium executable if necessary. This test simulates Appwrite responses without creating users.
- [x] Confirm case-insensitive matching, rejection of extra domains, enrollment by api alone, and rejection of unverified or stale memberships in unit tests.
- [x] Check legacy bio handling, privacy projections, image validation, server ownership and the mobile crop and save flow with fixtures.
- [ ] With your institute mailbox, complete verification, sign out and sign back in. Check the existing staff role and prior activity.
- [ ] With two verified accounts, save a private roll number, a members-only field and a public field. Compare the owner, second member and signed-out directory. Verify change and deletion of a saved photo, after reload, using the owner account.
- [ ] After Google provider setup, test both Google outcomes. Confirm a rejected identity cannot perform member actions.

Raw Appwrite authentication sessions and CICADA access are separate. Appwrite’s native identity service may create a record before the club checks it. Every protected call checks the current verified institute account and team. Disable an account in Appwrite to suspend access. Removing only its verified-members membership allows re-enrollment on the next eligible login.
