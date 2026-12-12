# CICADA

Technology & AI Club at IIM Sambalpur. A standalone Next.js project with a public club site, student login, coding practice, event registration, student channels and club administration.
[Open the live website](https://cicada-iim-sambalpur.vercel.app/) · [Development status](PROJECT_STATUS.md)

[Logistics and PR administration](PHASE_1_OPERATIONS.md) · [Open club operations](https://cicada-iim-sambalpur.vercel.app/admin/operations)

[Logistics and Operations](https://cicada-iim-sambalpur.vercel.app/divisions/logistics) · [Phase 2 setup and verification](PHASE_2_LOGISTICS.md)

[PR and Media](https://cicada-iim-sambalpur.vercel.app/divisions/pr) · [Phase 3 setup and verification](PHASE_3_MEDIA.md)

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. The public Appwrite project ID and endpoint default to the deployed service. Copy .env.example to .env.local and change both values to use a separate test project. **Local writes reach the configured project.**

Run `npm run lint`, `npm test`, `npx tsc --noEmit` and `npm run build`. Serve the production build with `npm start`.

## First administrator

1. Sign up or sign in with your institute address and verify the emailed code. Choose an alias safe to display publicly.
2. In the CICADA Appwrite console, verify the account identity and add its user ID to the **cicada-admins** team. Confirm the membership. Never assign roles solely by a display name.
3. Reopen Dashboard and choose Admin. Use Edit on each division to publish its name, head and description. Add member profiles only with permission. Publish events and deadlines in your device’s local time. Visitors see Indian Standard Time.
4. Appwrite Teams controls administrator membership and revocation. Removing a member card only changes the public directory.

## Current release

[Open CICADA Code](https://cicada-iim-sambalpur.vercel.app/code) · [Host competitions](https://cicada-iim-sambalpur.vercel.app/code?view=manage) · [Setup, hosting guide and tests](PHASES_CDE.md)

Open the [student dashboard](https://cicada-iim-sambalpur.vercel.app/dashboard) or [club chat](https://cicada-iim-sambalpur.vercel.app/chat). [Phase B](PHASE_B.md) covers the full source, deployment, permissions and test checklist.

See [Phase A](PHASE_A.md) for verification, profile privacy, Google OAuth setup, deployment and the test checklist.

[Project status](PROJECT_STATUS.md) · [Architecture](ARCHITECTURE.md) · [Database](DATABASE_SCHEMA.md)
