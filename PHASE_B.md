# Phase B · Dashboard and club chat

[Dashboard](https://cicada-iim-sambalpur.vercel.app/dashboard) · [Chat](https://cicada-iim-sambalpur.vercel.app/chat) · [Full project files](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip)

## Using the site

1. Sign in with your institute account. Complete the email verification code if prompted. Open **Dashboard** for registrations, upcoming events, club announcements, coding activity and **My profile**.
2. Open **Chat** beside Dashboard. Select the pencil beside your username to choose a pseudonym. Until then, chat uses a generated alias. Earlier messages retain the username at posting time. An independent seed generates the avatar and short tag. Keep personal details out of the username and message text.
3. Select a room, type a message and press Enter to send or Shift+Enter for a new line. Use the icons beneath a message to reply, react or report another member’s message. Select the same emoji again to remove a reaction. On phones, the room and online member lists open from the chat header.
4. Verified administrators open **Dashboard → Admin → Chat reports**, or choose **Moderation** from Chat and scroll to the reports. Dismiss a report or remove its message and resolve it. The server checks confirmed membership in cicada-admins. See [the first administrator guide](README.md#first-administrator) for role assignment.

## How counts work

- Profile completion counts the eleven details and photo regardless of visibility. The dashboard receives totals only. Visibility remains under the owner’s control.
- An event counts down to its scheduled time. Contests and hackathons count down to their existing closing deadlines. Dates and daily submissions use India time.
- The chart shows seven days. Submissions include failed attempts. All twelve tests must pass to count an accepted submission. Solved counts distinct problem titles. A streak spans consecutive submission days ending today or yesterday.
- Badges count other members’ messages since the last read position in each room. A visible chat at the bottom advances that position. The online list covers members active in chat within the last 105 seconds.

## Files and database

Full source is in the repository. The shared header and sign-in flow are in [ClubShell](app/ClubShell.tsx), [Portal](app/Portal.tsx) and [SignIn](app/SignIn.tsx). See [dashboard](app/dashboard), [chat](app/chat), [styles](app/members.css), [statistics](lib/stats.mjs), [badges](lib/useUnread.ts), [Appwrite client](lib/club.ts), [API entrypoint](functions/api/main.mjs), [chat service](functions/api/chat.mjs) and [tests](tests).

No migration, new table, bucket, function, secret or paid service is required. The existing chat_messages table holds private message, alias, presence, read position, reaction and report rows. Only a content-free pulse is readable directly by verified members. See [database permissions and record kinds](DATABASE_SCHEMA.md#phase-b-chat-records) and [architecture](ARCHITECTURE.md). Appwrite operators can see owner IDs. Members see only the chat pseudonym.

## Setup and release

1. Keep the [Phase A configuration](PHASE_A.md#configuration-and-redeployment). Use Node 24 locally. Run `npm ci`, `npm run lint`, `npm test`, `npx tsc --noEmit` and `npm run build`. Keep production credentials out of Git.
2. Serve with `npm start -- -p 3221`. In a second terminal run `node tests/profile-browser.mjs` and `node tests/members-browser.mjs`. Set CHROME to the Chromium executable if it differs from /usr/bin/chromium. Both browser suites simulate Appwrite. The second uses the real function code against in-memory records.
3. For redeployment, run `tar --exclude=node_modules -czf ../api.tgz identity.mjs runtime.mjs api` inside functions. Upload to the existing api function, preserve its permissions, Node 22 runtime and api/main.mjs entrypoint. Build with `npm install --prefix api --omit=dev --no-audit --no-fund && node -e "require('./api/node_modules/sharp')"`. Activate when ready. Leave judge unchanged.
4. Deploy the tested Next.js source to the existing Vercel project. Include functions/identity.mjs, functions/api/schema.mjs and functions/judge/solve.mjs for the frontend build. Confirm the public alias serves both new routes. GitHub auto-deployment has not been established.
5. Monitor free-tier executions and row reads. Visible tabs poll for missed signals and refresh presence. Chat uses the same client connection as club content. The public content feed and moderation queue each show up to 100 entries. Load older chat messages in groups of 40.

## Test checklist

- [x] Verify missing membership or email verification blocks protected actions. Check admin-only moderation and private record permissions with fixtures.
- [x] Check completion totals, event and contest labels, weekly chart, streak boundaries, and existing profile editing and photo flow with simulated records.
- [x] Check pseudonymous output, avatar continuity, presence expiry, room counts, pagination, same-room replies, reactions, reports and removal in tests.
- [x] Exercise desktop and mobile navigation, narrow layouts, room drawers, direct room links, sign-out and the guest sign-in screen with simulated Appwrite.
- [ ] With two verified institute accounts on separate devices, confirm actual realtime delivery, fallback refresh, unread clearing across reloads and presence expiry. Check that names and photos remain absent from chat responses.
- [ ] Verify a real member’s dashboard against their profile and activity. Have an authorized administrator review a consensual test report and confirm the outcome in the second browser.
