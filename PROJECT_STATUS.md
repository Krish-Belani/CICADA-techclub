# CICADA development status

A new project was requested on December 12, 2026. The old Vercel site was left unchanged. GitHub CICADA-techclub was empty with no history, scripts, dependencies or assets to audit. The new Singapore Appwrite project had zero databases, buckets, functions, users or teams before provisioning.

| Feature | Implementation status | Relevant files | Issues | Next action |
|---|---|---|---|---|
| New project | Completed and tested | package.json, tsconfig.json | Production served over HTTPS | Monitor releases |
| Appwrite | Completed and tested | functions/ | Both functions ready, live profile and judge calls succeeded | Validate additional workflows |
| Club roster | Not started | None | No approved names provided | Collect public club details |
| Landing page and navigation | Completed and tested | app/page.tsx, app/style.css, app/Flight.tsx | Checked 390, 820 and 1440 pixel layouts | Production verified |
| Student access | Completed and tested | app/Portal.tsx, lib/club.ts | Login, dashboard, sign-out, registration API and profile write checked with QA account | Add recovery |
| Arena | Partially implemented | functions/judge, tests/arena.test.mjs | Four arithmetic challenges, sample run and live judging verified. No general language compiler | Exercise contest ranking |
| Events, hackathons | Partially implemented | app/Portal.tsx, functions/api | Team names shared manually. No invitations | Test with real listings |
| Community | Partially implemented | app/Portal.tsx | Channel switch checked. Multi-user realtime and moderation untested | Two-account check |
| Admin | Partially implemented | functions/api, app/Portal.tsx | Student denied admin inbox. No admins appointed | Assign trusted administrator in Appwrite |
| Notifications | Partially implemented | app/Portal.tsx | In-app club announcements only | Per-user delivery |
| Storage | Backend only | Appwrite assets bucket | No uploads in client | Define upload policy |

## Release evidence

Application commit aebe333 was pushed to the public repository. Vercel returned git_info_fail for the Git-based deployment. A direct upload of the application files from this revision succeeded in the new project. The old project was untouched. Automatic GitHub deployments have not been established.

- Live site [cicada-iim-sambalpur.vercel.app](https://cicada-iim-sambalpur.vercel.app/)
- Deployment dpl_AaTkdo8jq3dNw5ckpbDGQhcvTpjw reached READY. Anonymous HTTPS returned 200 and the served artwork matched the local SHA-256 checksum.
- ESLint, TypeScript and the production Next build passed. All seven Node tests passed. The permission, division head assignment, registration, deadline and score deduplication tests use simulated database responses.
- Chromium exercised the production sample, login, dashboard history, sign-out and division expansion. The isolated test browser ignored local proxy certificate errors. The independent curl checks used TLS verification.
- Production uses the Appwrite build of the function code before whitespace-only formatting. No long-lived server credential is needed in Vercel or GitHub.

## Outstanding work

Verify official divisions and heads, event schedules, members and contact details before entering them. Grant the first trusted staff account administrator membership through Appwrite Teams. Check admin publication and real-time multi-user chat with authorized accounts. Large feeds need pagination. Team invitations, automatic hackathon judging, broader programming languages, personalized notifications and profile uploads are outside the current implementation.

## Phase A · institute access and profiles

| Feature | Implementation status | Relevant files | Issues | Next action |
|---|---|---|---|---|
| Institute login and team gate | Partially implemented | app/SignIn.tsx, app/api/access, functions/identity.mjs, functions/runtime.mjs | Automated checks pass. Both existing accounts were unverified at rollout | Complete OTP with a real institute mailbox |
| Google OAuth | Partially implemented | app/SignIn.tsx, functions/identity.mjs | Google provider disabled, client credentials missing | Configure Appwrite and activate the frontend flag |
| Privacy, profile and photo | Partially implemented | app/Profile.tsx, functions/api/profiles.mjs | Browser and server tests passed with fixtures. Live account and storage round trip outstanding | Follow the phase A test checklist |
| Activity view | Completed and tested | app/Profile.tsx | Based on available student submissions and activity | Confirm historical records after verification |

The phase A section supersedes earlier launch notes. Phase B follows below.

### Phase A deployment evidence

- Vercel production release dpl_F5GftvANHotDAof8P8mQoYyiwf8f reached READY using application commit 9f1c851. Public HTTPS returned 200. The live access route returned 403 for an outside signup and a lookalike login domain. It normalized an uppercase institute address on login preflight without signing anyone in.
- Appwrite reports active releases 6b1cf5c30dbd78a5317f for api and 6b1cf56891276a31ae1b for judge. The API build included a sharp module load check. Direct guest reads returned 401 for profiles and activity, zero chat rows, and 200 for content, scores and the public directory.
- All 13 Node tests passed. Lint, strict TypeScript checking and the production build passed. The production frontend passed the Chromium test with simulated Appwrite endpoints. This browser test ignored the local proxy certificate issue. Independent HTTPS checks kept TLS verification enabled.
- No real account was verified or granted privileges during testing. The existing institute accounts still require their owners to complete verification. Google provider configuration is outstanding. See [Phase A](PHASE_A.md).


## Phase B · dashboard and chat

These entries supersede the corresponding launch notes.

| Feature | Implementation status | Relevant files | Issues | Next action |
|---|---|---|---|---|
| Student dashboard | Implemented and tested with fixtures | app/dashboard, lib/stats.mjs, app/ClubShell.tsx | Public content feed limited to 100 entries | Confirm results with real student history |
| Chat, presence and badges | Implemented and tested with fixtures | app/chat, lib/useUnread.ts, functions/api/chat.mjs | Live two-member realtime timing unverified | Follow [Phase B](PHASE_B.md) with two verified accounts |
| Chat reports | Implemented and tested with fixtures | app/chat/ReportQueue.tsx, app/Portal.tsx, functions/api/chat.mjs | Actual staff review needs verified admin | Review through Dashboard → Admin → Chat reports |

Phases C, D and E were subsequently authorized together. The Phase A Google setup remains outstanding.

### Phase B deployment evidence

- Application commit [d5d5449](https://github.com/Krish-Belani/CICADA-techclub/commit/d5d544982c8a9e2a3f4596beb1a8ba798603250d) was pushed to main. Vercel deployment dpl_DT7EWvqyfm642x6febTDKM7G8VmF reached READY with the production alias. The release used a direct source upload. Automatic GitHub deployments remain unconfirmed.
- Appwrite reports api deployment 6b1d025fc21b8b930c53 active with verified user execution. The judge deployment, tables, bucket and team assignments were unchanged.
- The production homepage, /dashboard and /chat returned HTTP 200 with the expected titles over verified HTTPS. An anonymous browser received sign-in forms on both member routes. Guest reads of profiles and activity returned HTTP 401. A guest query returned zero chat rows.
- All 17 Node tests, lint, TypeScript and the production build passed. The local and deployed frontend passed the two Chromium suites with simulated Appwrite records. Member layouts were checked at 320, 360, 390, 820, 940, 1121 and 1360 pixels. Isolated browser checks ignored local proxy certificate errors. Independent HTTPS checks used certificate verification.
- Verified student activity, real-time delivery across two live accounts and a live report review remain unconfirmed. No real account was used or modified during Phase B checks.

## Phases C, D and E

| Feature | Implementation status | Relevant files | Issues | Next action |
|---|---|---|---|---|
| Practice | Built and tested | app/code, functions/judge | Public execution service has quotas. Five sample programs ran remotely | Check authenticated production submissions |
| Hosting and rounds | Built and tested with fixtures | Contests.tsx, competition.mjs | No real contest was created. No live concurrency benchmark | Run a rehearsal before an announced round |
| Homepage | Built | Flight.tsx, Motion.tsx, layout.tsx, style.css | Uses the current project logo and an editable Hackathons panel | Check on physical devices |

See [host controls and release guide](PHASES_CDE.md). These sections supersede earlier implementation notes.

### Combined release evidence

- Vercel production deployment dpl_DiNQaZESui3iW1yGybbYAQBjCAzD reached READY from [dccbbb3](https://github.com/Krish-Belani/CICADA-techclub/commit/dccbbb357734578c48d31071ec80d054be2b5b4e). GitHub main was pushed and the application sources were separately uploaded to Vercel. The hosting integration still requires a separate deployment.
- Appwrite activated judge 6b1d356b983ac3bf7243 and api 6b1d357249c5e970e528. The private competitions table returned HTTP 401 to an anonymous read. The homepage, dashboard, chat, coding division, /code, host route and Monaco loader returned HTTP 200 over verified HTTPS. Guest checks required sign-in for hosting and submission.
- All 21 Node tests, ESLint, TypeScript and the Next.js build passed. Local Chromium passed the account, chat, dashboard, coding and animation suites. The deployed coding frontend passed the same simulated student and host flow. Isolated production browser checks allowed the workspace proxy certificate. Independent HTTP checks verified TLS.
- Five synthetic addition programs executed on the public Judge0 service and returned expected results and resource measurements. Real users, registrations and live competitions were left untouched. Full authenticated Appwrite-to-runner execution, simultaneous participants and physical-device frame rates remain unverified.

## Logistics and PR · Phase 1

Implemented [club operations](PHASE_1_OPERATIONS.md) at /admin/operations with eleven new tables, existing shared event and activity records, division roles, private rosters, reports, media and inbox controls. Activated Appwrite api deployment 6b1d53f01f464c635198 with verified-user execution. The judge deployment is unchanged. No test content or role assignments were added to the live project.

All 26 Node tests, ESLint, strict TypeScript and the production build passed. Desktop, mobile, keyboard and reduced-motion browser checks use simulated Appwrite identities. Existing dashboard and chat regressions passed. Anonymous HTTPS requests to activity and the five new private tables returned 401. All six new catalogues returned 200. Live staff publication and uploads were not performed. Phase 2 Logistics and Phase 3 PR pages await separate approvals.

## Logistics and PR · Phase 2

[Logistics & Operations](PHASE_2_LOGISTICS.md) uses the shared public content records, private registrations and Phase 1 catalogues. Appwrite api deployment 6b1d9d57277174a45a98 is active for verified users. The judge, permissions and table layout are unchanged. No live sample records were created.

ESLint, strict TypeScript, the Next production build and all 31 Node tests passed. Chromium passed the Logistics, admin, member, competition and homepage suites, including mobile, keyboard and reduced motion. Staff and student writes used fixtures. Anonymous calendar and sign-in gating checks used the actual public Appwrite project. No events were listed during verification. Confirm details with authorised organisers when they publish the first real event. Phase 3 awaits approval.

## Logistics and PR · Phase 3

[PR & Media](PHASE_3_MEDIA.md) includes the public page, downloads and private inbox and subscription integration. Appwrite api deployment 6b1da0d8edcd195ae54d supports guest media configuration with the existing role checks for private actions. Live public configuration returned a null site key. A guest member request returned 401 and a contact request without data was rejected as closed. The three private data endpoints tested returned 401.

All 36 Node tests, ESLint, strict TypeScript, the production build and the PR, operations, members, Logistics and homepage browser suites passed. Form success tests use simulated Turnstile and Appwrite services. The club email is omitted and real external submissions remain disabled at the owner’s request pending production keys. No examples or personal data were added.

## Interactive Campus release

The home page now links to /campus and includes a keyboard-accessible quiz, a division map, a feed from published content and an allowlisted local command box. Existing topic filters, daily problems, discussions and editorials remain in CICADA Code. Additional visual effects respect reduced motion.

Members can choose a division to publish an alias and weekly XP to other members. The private membership card, badges and 20-week contribution view derive from first solves, marked attendance and hackathon submissions. Weekly totals use Monday midnight in India. The board shows 20 leaders. Community boards display the latest 50 posts per category and event. Collaboration requests and acceptance notes are visible through the app only to the two people involved. Administrators and Logistics leads can publish polls and review anonymous questions. Questions retain an internal owner for author controls.

Tickets and check-in use the current private registration and the existing attendance workflow. Staff can scan or enter a ticket code in /admin/operations under Attendance. Members can print participation certificates after attendance and the published end, falling back to the event date when no end is set. The certificates are club participation records. Photos come from the published event gallery.

Choose team mode before publishing a competition at /code?view=manage. Members create a team or join with a private invitation. Standings combine accepted problems and penalties per team. Ratings remain individual. /code?match=new provides private 15-minute duels. Unclaimed invitations expire after one day. Open a round with published results to start a personal virtual round. Matches use the existing remote runner and separate solve records.

The existing private competitions table holds the new board, membership and match records. No extra projects, tables, storage buckets, permission changes or sample production data were required. The active Appwrite deployments are api 6b1da8fbdb795109492f and judge 6b1da90320c8a9d171dc. Live guest checks returned 401 for Campus and judge matches. The public media configuration still returns a null site key and the public email remains blank.

All 41 Node tests, ESLint, strict TypeScript, production build and eight local Chromium suites passed. New checks exercise member permissions, privacy, XP deduplication, teams, replays, duel isolation, keyboard controls, reduced motion, narrow screens, generated QR decoding with a simulated camera, check-in and certificate print layout. Signed-in checks use local fixtures and simulated judge responses. Physical cameras, simultaneous live participants and large club data volumes remain unverified. Monitor the cost of aggregating activity history as membership grows.

## Page transitions and magnetic buttons · 2026-12-13

The root layout now provides a 640 ms transition for internal path changes using React ViewTransition. The outgoing and incoming pages frame the club mark on deep sea blue. Browsers without the native API get a shorter reveal. Browser history follows native navigation behavior. The first-visit introduction remains separate. The former template overlay and the two homepage-only magnetic handlers were removed.

A shared pointer handler updates enabled action buttons on fine hover pointers. The pull starts within 26 px and is capped at 10 px horizontally and 6 px vertically. Keyboard input, scrolling and losing focus release the active button. Both effects follow the operating system reduced-motion preference.

The production build, ESLint, strict TypeScript, 41 automated tests, the homepage browser suite and tests/navigation-browser.mjs passed locally. Browser checks cover the transition frames, mouse proximity, button return, primary text contrast, keyboard, touch, tab navigation and reduced motion in Chromium. No backend or permission changes.

## Find your orbit · 2026-12-13

The homepage at /#explore has a draggable division map with swipe, keyboard, arrow controls, tap targets and a random spin. The planet and star field are lazy-loaded WebP layers. Run `node scripts/orbit.mjs` to regenerate them. Reduced motion keeps the map functional without animated transitions or comets. The initial homepage pin restores the fragment position unless the visitor has already interacted.

The three-question quiz and five quick challenges follow the five core rooms. The current AI & Data Science, Game Development and PR & Media titles have tailored labels and activities. The original room keys still open each team's chat. Additional divisions remain browsable without automatically receiving a challenge. A changed core topic needs a corresponding activity in app/Orbit.tsx. Solves and quiz choices stay in component state and reset on reload. No sign-in, saved scores, XP, database edits or Appwrite deployment are involved in the activities.

Production build, ESLint, strict TypeScript, 41 Node tests and local Chromium suites for Orbit, Campus, the homepage and navigation passed. The Orbit suite uses local fixtures for the default, renamed and extra divisions. An additional signed-out check used the live public division records with the local production build to verify the anchor, quiz and challenges. Touch and narrow screens were emulated.

## Homepage cicada · 2026-12-14

The homepage reserves a 3:2 area for Flight. The canvas renders its first frame during the intro and resumes movement after it ends. The static fallback in public/flight-still.webp was captured from the current WebGL model. It loads only when animation is skipped or the renderer is unavailable. The PR page keeps its separate illustration. The homepage browser test checks artwork requests, keyboard activation, the intro and the interactive flight.

## Game Development · 2026-12-18

The division and Orbit link to /divisions/game-dev. Batch Rumble runs original 3D weapon duels in the browser. Bot and local practice are public. Verified members can create or join a private two-person room using a 10-character code. The api function handles access and signaling. The host runs the round over a WebRTC connection. No ranked results or changes to member profiles. F1 Lights Out is a single-player reaction exercise. See GAME_DEVELOPMENT.md for controls, limitations and verification.

## Batch Rumble balance · 2026-12-18

All three modes use 200 HP and 90-second rounds. Ground dodges lock their direction for 14 steps. Hit detection and the dev overlay both track the narrower body during a dodge. Clients should refresh before joining after this update.
