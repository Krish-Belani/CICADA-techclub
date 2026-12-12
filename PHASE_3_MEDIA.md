# PR & Media · Phase 3

[Public page](https://cicada-iim-sambalpur.vercel.app/divisions/pr) · [PR administration](https://cicada-iim-sambalpur.vercel.app/admin/operations) · [Complete source ZIP](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip) · [Press kit](https://cicada-iim-sambalpur.vercel.app/press/cicada-press.zip)

## Release settings

The public page requires no sign-in. The public email is intentionally omitted from the website and press sheet. Enquiries and newsletter forms are disabled until the site owner adds production Turnstile keys in Appwrite. The existing internal club suggestion form remains separate. No external email was sent and no example partners, testimonials or statistics were published.

## Publish club content

1. Open **Dashboard → Admin → Logistics & PR admin**. A confirmed PR lead can use **Division admin**. See [Phase 1](PHASE_1_OPERATIONS.md) for team roles.
2. Use **News & social** for announcements, results and HTTPS links to actual club posts. Social cards link directly to the source without requiring a paid feed or loading a third-party embed. Project and achievement posts from the original admin panel also appear in Club news.
3. In **Gallery**, select a published event. Upload a cleared still image or link a YouTube video. The server re-encodes photos to WebP. Visitors can browse a group with the arrow keys and close it with Escape. YouTube loads only after a visitor opens a video. A direct link remains available.
4. Publish approved partner logos and attributed quotes under **Partners** and **Testimonials**. Avoid student contact details and unapproved institute marks. Remove entries using the same panel.
5. Impact numbers use public roster entries, published projects, event reports and finalised competitions. “Participants reached” counts reported attendances, including repeat visits. It does not estimate unique people. Missing and zero totals stay hidden.
6. **Messages** is a private inbox. **Subscribers → Export CSV** downloads only consenting active addresses, consent times and individual unsubscribe URLs. Keep the CSV private and merge the matching URL into each recipient’s newsletter. There is no automatic mailing service.

## Enable public forms later

Keep the variables absent to leave forms closed. The PR page checks the current configuration at load time.

1. Create a production Cloudflare Turnstile widget for `cicada-iim-sambalpur.vercel.app`. Use real production credentials. The API rejects the standard test keys.
2. In Appwrite, open the CICADA project, then **Functions → api → Variables**. Add `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Mark the secret sensitive. Keep it out of Git, public variables and chat. An optional stable private `NEWSLETTER_SIGNING_KEY` can be set before the first subscription to separate unsubscribe signing from the Turnstile secret.
3. Apply the variables to the live function. If Appwrite requires a redeployment for variable changes, rebuild the current api deployment with the same source and activate it. The frontend needs no new key or build. Refresh the page and verify readiness on the production hostname.
4. Confirm the first legitimate enquiry reaches Messages. For an authorised test subscription, confirm the consent checkbox is required, the address appears in the private export, and its unsubscribe link removes it after confirmation. The link has no email in it. No changes occur on a link visit alone.

The existing api function accepts guest executions for public configuration, contact, subscription and unsubscribe only. The judge has no new routes. Every member and staff action still requires the existing authenticated institute checks. Public writes require successful server verification of the expected hostname and Turnstile action. Private activity entries limit submissions per action and address or unsubscribe ID to one per ten-minute window. A shared threshold of 60 verified submissions applies per window. No new tables or buckets are required.

## Setup and source files

Use the existing [Phase 1 schema](DATABASE_SCHEMA.md) and [project setup](README.md). Defaults point to production. Use an isolated Appwrite project for development writes. With Node 24, run `npm ci`. The included press assets are ready for deployment. To regenerate them locally use `node scripts/press.mjs` with Chromium and zip installed. Set CHROME if Chromium is outside /usr/bin.

Package identity.mjs, runtime.mjs and the complete api directory from functions/ for the Node 22 Appwrite api function. Keep the existing scopes, entrypoint, build commands and disabled execution logging. Deploy the guarded API code before granting execution to guests alongside verified users. Keep table access unchanged. Publish the Next.js application and public/press assets to the configured Vercel project. Change the hostname and press URLs in source before using a different domain.

| Area | Full files |
|---|---|
| Pages | [PR & Media](app/divisions/pr/page.tsx), [short route](app/pr/page.tsx), [home links](app/ClubShell.tsx), [styles](app/divisions/pr/press.css) |
| Public features | [News and gallery](app/divisions/pr/MediaFeed.tsx), [contact and subscriptions](app/divisions/pr/PublicForms.tsx), [public data](lib/public-media.ts), [metrics and URL checks](lib/media.mjs) |
| API and export | [API entry](functions/api/main.mjs), [route guard](functions/runtime.mjs), [Turnstile and consent](functions/api/media.mjs), [private records](functions/api/operations.mjs), [admin workspace](app/admin/operations/Operations.tsx) |
| Press | [Overview PDF](public/press/cicada-overview.pdf), [brand kit](public/press/cicada-brand.zip), [press kit](public/press/cicada-press.zip), [brand guide](public/press/brand-guide.txt), [generator](scripts/press.mjs) |
| Tests | [API and metrics](tests/media.test.mjs), [desktop and phone](tests/media-browser.mjs) |

## Test checklist

- [ ] Run `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run build`.
- [ ] Run `npm start -- -p 3272` and in another terminal `BASE_URL=http://localhost:3272 node tests/media-browser.mjs`. Repeat for operations, members, logistics and home browser checks. Browser writes and Turnstile success use local fixtures.
- [ ] Open /pr as a guest and check desktop and phone widths. Confirm the page works without credentials. Confirm the email is omitted and forms remain closed when keys are absent.
- [ ] Check the one-page A4 press PDF, both ZIP archives, the SVG logo and the three colours. Verify the files match the source assets.
- [ ] In the fixtures, check keyboard navigation, reduced motion, social links, privacy-enhanced video playback, quotes, logos, suppression of absent data and report-based counts.
- [ ] Check missing consent, incorrect challenge action and hostname, failed verification, rate limiting, private inbox roles and tampered unsubscribe links. Verify anonymous reads of contact_messages, subscribers and activity are denied.
- [ ] After credentials are configured, repeat an authorised submission against the live Turnstile widget. No live challenge or production subscription was used during this release.
