# Logistics & Operations · Phase 2

[Public page](https://cicada-iim-sambalpur.vercel.app/divisions/logistics) · [Staff workspace](https://cicada-iim-sambalpur.vercel.app/admin/operations) · [Complete project ZIP](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip)

## Use the page

- Choose **Logistics & Operations** in Club divisions, **Event calendar & registration** under Events, or **Event calendar** on the student dashboard. The short URL `/logistics` redirects to `/divisions/logistics`.
- The calendar groups dates in Indian Standard Time. Select a marked day, choose a listing and open its `/events/{id}` page. Share that URL or choose Download .ics or Google Calendar. If the organiser supplies only a start, the .ics event has no end and Google Calendar starts with an editable one-hour hold.
- Sign in with a verified institute account to register, propose an event or offer help. Use the volunteer form for a specific event or choose any upcoming event. Proposal times use IST. A staff member reviews proposals before publication.
- Workshops and hackathons share the existing registration records. Each teammate registers with the same team name. Submit the project link before the hackathon deadline. Competitions open in CICADA Code to join and compete. Manage registration from the event page or the scheduled competition screen. Cancellation is available before the start, subject to check-in, project submission and competition rules. Bookings are checked on the server.
- After the event, open its archive entry to send private feedback. Staff can publish aggregate turnout and an outcome. Only existing published photos, venues, equipment, reports and event entries appear. No payment service is used.
- Download the printable [event checklist](public/resources/event-checklist.html), [volunteer handbook](public/resources/volunteer-handbook.html) and [CSV run-sheet template](public/resources/run-sheet.csv). The guides are new working templates. They contain no invented events, people or performance figures.

## Setup and administration

1. Use the existing [Phase 1 tables and team roles](PHASE_1_OPERATIONS.md). No additional database, bucket, function, credentials or account grants are needed. Both applications retain institute verification. Only approved public tables are read directly by guests.
2. In **Club operations → Events**, add or edit an event. Enter the time using the device’s local time zone, an optional end, venue, fee information, audience, schedule and FAQ. Choose Registration open to accept registrations. A venue can supply a capacity and a blank deadline defaults to the start. To schedule a coding competition use the [host desk](PHASES_CDE.md).
3. Use the admin tabs for venue maps, equipment instructions, public resources, gallery images and proposals. Choose Attendance for check-in. After an event ends choose Report to publish the attendance summary. If no end is specified, the event moves to the archive at its start. The judge supplies both start and end for competitions.
4. To reproduce in a separate environment, use Node 24 and `npm ci`. Set the public Appwrite endpoint and project in `.env.local` as shown in [README](README.md). The defaults point to production. Run checks before deploying. From `functions/`, package `identity.mjs`, `runtime.mjs` and the complete `api/` directory. Deploy the archive to the existing Node 22 api function with Phase 1 scopes, build command, entrypoint and verified execution setting. The judge is unchanged.
5. Publish the Next.js application to the configured Vercel project. Verify the public route and the three resource downloads. Confirm the content subscription can receive published event changes. No public sample data is needed.

## Full source

- [Division entry](app/divisions/logistics/page.tsx), [short route](app/logistics/page.tsx), [event route](app/events/%5Bid%5D/page.tsx), [page and event components](app/divisions/logistics/Logistics.tsx), [calendar](app/divisions/logistics/Calendar.tsx), [forms](app/divisions/logistics/Forms.tsx), [stage illustration](app/divisions/logistics/Stage.tsx), [styles](app/divisions/logistics/logistics.css)
- [Public queries](lib/logistics.ts), [time and calendar exports](lib/event-time.mjs), [server checks](functions/api/operations.mjs), [staff editor](app/admin/operations/Operations.tsx)
- [Club navigation](app/ClubShell.tsx), [portal](app/Portal.tsx), [dashboard](app/dashboard/Dashboard.tsx), [competition links](app/code/Contests.tsx)
- [Node tests](tests/logistics.test.mjs) and [Chromium checks](tests/logistics-browser.mjs)

## Verification checklist

Use an isolated test project or the included browser fixtures for writes. Never put example bookings on the live calendar.

- [ ] Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`. Start with `npm start -- -p 3264`.
- [ ] Run `BASE_URL=http://localhost:3264 node tests/logistics-browser.mjs` and repeat for operations, members, code and home browser suites. Set CHROME to your Chromium path if needed.
- [ ] Check phone, tablet, desktop, keyboard, Escape and reduced motion. Confirm the public schedule is accessible without a session. Check the sign-in prompt for proposals and volunteering.
- [ ] Check a month boundary, next month, previous month, Today, multi-event dates, .ics fields and Google Calendar times. Check that absent records do not create empty cards.
- [ ] Propose a session, approve it with a venue, open places, register, fill the last place and cancel. Confirm the student dashboard agrees with the event page. Test cancellation before a competition starts and refusal after it starts.
- [ ] Test a team registration and project submission. Verify feedback opens after the end and that a public report contains no individual responses. Check photo captions, map links and resource downloads.
- [ ] With authorised accounts, verify the first real club event and role grants. Automated browser tests use simulated accounts and leave real club records unchanged.

Phase 3 PR & Media awaits separate approval. The public newsletter and external contact form still need verified Turnstile protection and a confirmed club email.
