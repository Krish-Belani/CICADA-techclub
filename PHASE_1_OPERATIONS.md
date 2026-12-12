# Logistics and PR · Phase 1

[Open club operations](https://cicada-iim-sambalpur.vercel.app/admin/operations) · [Download all source files](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip) · [Columns and permissions](DATABASE_SCHEMA.md#logistics-and-pr--phase-1)

## Staff access

1. Sign in with a verified institute account on the [dashboard](https://cicada-iim-sambalpur.vercel.app/dashboard). The account must have a confirmed membership of **verified-members**.
2. Existing **cicada-admins** members with Owner or Admin access can open **Admin → Logistics & PR admin**. Existing unlabelled confirmed memberships in that dedicated administrator team retain the original grant.
3. For a division lead, an authorised Appwrite team manager can open **Auth → Teams → verified-members**, select the confirmed member by user ID and add the role `logistics-lead` or `pr-lead`. Keep the existing member role. Reopen the dashboard and select **Division admin**. A lead only needs the relevant division role. Changing the displayed division head has no effect on permissions.
4. Remove the custom role to revoke that division grant. The server checks current team membership on each operation. People who also hold a club-wide administrator grant retain that access.

## Using the workspace

- **Logistics** can publish venues, equipment and resources. In Events choose Add event or edit an existing event. Enter times in your device’s time zone. The club displays Indian Standard Time. Fee is plain text. A venue supplies the default capacity. Leaving both venue and capacity empty allows unlimited registration.
- **Event requests** are private. Choose Review, remove private details from the proposed copy and approve it to create a public event at Approved. Decline keeps the request private. Every entry created in Events is public, even at Proposed. Choose Scheduled or Registration open when appropriate. A full event cannot accept additional members. A cancellation releases a seat before the start unless the member has checked in or submitted a project.
- **Attendance** lists registered members for the selected event. Check in and undo are available to staff. Select Report on a past event or hackathon to publish an outcome with aggregate counts. Republish after correcting attendance. Competition scheduling and results remain in the [host desk](PHASES_CDE.md).
- **PR** can publish news, results, social links, gallery items, partner logos and attributed quotes. Use approved club content only. Photos and logos are compressed and re-encoded as WebP. A gallery entry accepts either a photo or a YouTube video link. Publication makes the entry and uploaded image public.
- **Messages** supports marking enquiries read. **Subscribers** exports active consent records to CSV. Keep exports private. The public signup, unsubscribe and contact flows belong to Phase 3. No public guest write endpoint is enabled in this release.

## Setup and files

The live project already has the tables. No account assignments or example records are part of setup. For a separate test deployment, use the following steps.

1. Follow the [base configuration](README.md) with Node 24 and a separate Appwrite test project. Run `npm ci`. Set both public Appwrite variables in `.env.local` before building. The defaults point to production.
2. Inspect [the schema](functions/api/operations-schema.mjs) with `node --input-type=module -e "import {schema} from './functions/api/operations-schema.mjs'; console.log(JSON.stringify(schema,null,2))"`. Create missing tables and columns according to [the database guide](DATABASE_SCHEMA.md). Retain the existing content and activity records. Keep file security enabled on assets.
3. Package `identity.mjs`, `runtime.mjs` and the entire `api` folder from inside `functions`. Deploy to the existing Node 22 **api** function. Use entrypoint `api/main.mjs`, build command `npm install --prefix api --omit=dev --no-audit --no-fund`, execution permission for verified users and scopes rows.read, rows.write, teams.write, files.read and files.write. Activate only after the build succeeds. The judge needs no update.
4. Run the checks below, then publish the Next.js project to Vercel with its Appwrite public configuration and approved web hostname. No additional database, bucket, function or paid service is needed.

| Source | Files |
|---|---|
| Administration | [Page](app/admin/operations/page.tsx), [workspace and forms](app/admin/operations/Operations.tsx), [styles](app/admin/operations/operations.css) |
| Student and staff entry points | [Dashboard](app/dashboard/Dashboard.tsx), [club portal](app/Portal.tsx), [authentication](lib/auth.ts), [record types](lib/club.ts) |
| Server | [Membership checks](functions/runtime.mjs), [router](functions/api/main.mjs), [operations](functions/api/operations.mjs), [table definitions](functions/api/operations-schema.mjs) |
| Verification | [API tests](tests/operations.test.mjs), [browser checks](tests/operations-browser.mjs), [fixture](tests/member-fixture.mjs) |

## Test checklist

Use simulated records or a separate test project. Keep test content off the live site.

- [ ] Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`.
- [ ] Start with `npm start -- -p 3261`. In a second terminal run `BASE_URL=http://localhost:3261 node tests/operations-browser.mjs` and `BASE_URL=http://localhost:3261 node tests/members-browser.mjs`. Set CHROME to your Chromium path if needed. These checks intercept Appwrite and exercise the application with fixtures.
- [ ] Check desktop and phone layouts, keyboard opening and Escape, reduced motion, staff access, division boundaries, ordinary member denial and private direct reads.
- [ ] Review a proposal, open registration, attempt two simultaneous bookings for one seat, cancel, rebook and check in. Confirm the deadline closes registration. Check that only aggregate counts and the approved outcome appear in a report.
- [ ] Check media size and format limits, video links, announcement publication, message read status and subscriber export. Verify withdrawn addresses and token hashes are absent.
- [ ] Before a real event, have authorised staff verify their actual account roles and confirm one approved publication. The automated tests do not sign in as club staff.

## Next approvals

Phase 2 adds the public Logistics page and member-facing forms. Phase 3 adds the public PR page, newsletter and contact flows, including Turnstile and rate limits. A confirmed club email and approved media will be needed for the relevant sections. Do not put secret keys into Git.
