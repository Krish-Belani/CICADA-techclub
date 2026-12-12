# CICADA

Technology & AI Club at IIM Sambalpur. A standalone Next.js project with a public club site, student login, coding practice, event registration, student channels and club administration.
[Open the live website](https://cicada-iim-sambalpur.vercel.app/) · [Development status](PROJECT_STATUS.md)

## Local development

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. The public Appwrite project ID and endpoint default to the deployed service. Copy .env.example to .env.local and change both values to use a separate test project. **Local writes reach the configured project.**

Run `npm run lint`, `npm test`, `npx tsc --noEmit` and `npm run build`. Serve the production build with `npm start`.

## First administrator

1. Create your student account on the website. Choose an alias safe to display publicly.
2. In the CICADA Appwrite console, verify the account identity and add its user ID to the **cicada-admins** team. Confirm the membership. Never assign roles solely by a display name.
3. Reopen Dashboard and choose Admin. Use Edit on each division to publish its name, head and description. Add member profiles only with permission. Publish events and deadlines in your device’s local time. Visitors see Indian Standard Time.
4. Appwrite Teams controls administrator membership and revocation. Removing a member card only changes the public directory.

## Release

Publish the Next.js application on Vercel. Check the actual deployment status for each revision. Configure every production hostname as an Appwrite web platform. The frontend uses only public configuration. Appwrite deploys separately. Package functions/runtime.mjs and the intended subdirectory relative to functions/ in a gzip tar archive. Use Node 22 and the appropriate entrypoint, api/main.mjs or judge/main.mjs. No dependency build is required. Restrict execution to users and provide only rows.read and rows.write runtime scopes. Verify both deployments before rolling out client changes.

See [Project status](PROJECT_STATUS.md), [Architecture](ARCHITECTURE.md) and [Database](DATABASE_SCHEMA.md).
