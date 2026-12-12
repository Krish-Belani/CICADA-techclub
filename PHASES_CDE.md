# CICADA Code, competitions and homepage

[All project files](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip) · [Code](https://cicada-iim-sambalpur.vercel.app/code) · [Competitions](https://cicada-iim-sambalpur.vercel.app/code?view=contests) · [Host desk](https://cicada-iim-sambalpur.vercel.app/code?view=manage)

## Host a competition

1. Sign in and verify your institute email. A confirmed member of the dedicated Appwrite team **cicada-admins** can open **Dashboard → Admin → Host competitions** or **Code → Host**. Assign trusted hosts the Admin or Owner role there. Existing unlabelled memberships of this admin-only team retain their original Admin grant. Explicit lower roles and unconfirmed memberships do not qualify. Never grant students team access simply to register.
2. Select **New competition**. Enter the title, rules, start, end, scoring mode and wrong-attempt penalty. The inputs use your device’s local time. The site displays India time. The judge supplies the authoritative clock.
3. For each problem, enter a statement, public sample input and output, private input and matching output, points, CPU seconds and memory. **Add problem** adds another letter. Use a complete standard-input program and specify the input format, including the number of cases. Bundle a problem’s private tests in one file. Every whitespace-separated output token must match in order. Java entries use class Main.
4. **Save draft** keeps the problem set private. Review it, then **Publish schedule** to open registration. Scheduled rounds start automatically. **Start now** preserves duration. Problems unlock at the start. Participants can join until scoring closes, except while paused. Pause stops submissions and resume shifts the deadline. Edit the problem set before the round starts. Duplicate a round for another date.
5. Use the host desk to extend time, end early, cancel, freeze or hide standings, post an announcement or clarification and review live submissions. Open a submission to rejudge it. Disqualification requires a reason. Pending rejudges must finish before confirming winners.
6. At the end, review the rankings, **Confirm winners**, then **Publish results**. Published results are locked. **Export CSV** downloads standings. The audit log records host action requests, including exports. A logged request can fail validation. Check the round state to confirm its outcome.

ICPC-style scoring counts each solved problem once. Each solve adds the active elapsed minutes at acceptance and the configured penalty for each earlier failed attempt on that problem. Unsolved problems add no penalty. Points mode uses the per-problem weights. Ties use lower total penalty, earlier last solve, then a stable ticket ID. This is an individual club competition. Hackathon team registration and project submission remain separate.

## Phase C · Practice

- [Division](app/divisions/coding/page.tsx), [layout](app/code/layout.tsx), [catalogue](app/code/page.tsx), [workspace](app/code/Workspace.tsx), [styles](app/code/code.css), [problem statements](functions/judge/problems.mjs), [adapter](functions/judge/runner.mjs), [server tests](functions/judge/cases.mjs) and [summary](functions/judge/summary.mjs).
- The old arithmetic modal is removed. Eight practice problems include the four original titles and IDs. Prior attempts and scores remain. Choose a language and implement solve(x, y). Run checks an editable example. Submit checks twelve server-generated cases. Only Run exposes output. A draft is saved per browser, user, problem and language. Clear site data on shared computers.
- The daily problem rotates at midnight IST. The heatmap covers 112 days. Acceptance and personal rating use the latest 500 club submissions and up to 100 recent contests. Rating is a club estimate from relative solved counts in completed rounds with at least two submitters. It starts at 1200 with a factor of 32. The published competition standings determine winners.
- Monaco is served locally. C, C++, Java, Python and JavaScript programs run remotely on the public Judge0 CE service. Source and input go to the runner with network access disabled for programs. Account information, private expected answers and credentials are excluded. The service may retain submissions. Use synthetic data only. Quotas and availability can interrupt runs. No paid fallback is enabled. The site cannot guarantee simultaneous judging for 250 competitors.

## Phase D · Competition files and checks

[Competition page and controls](app/code/Contests.tsx) · [Judge entry](functions/judge/main.mjs) · [Competition service](functions/judge/competition.mjs) · [Permissions](functions/runtime.mjs) · [Database](DATABASE_SCHEMA.md)

A competition supports 1–12 problems and a 46 KB combined configuration. The host desk shows the latest 100 submissions and audit entries. The board paginates over the round’s registration and submission records. The browser calculates countdowns locally, refreshes on Appwrite realtime signals and polls every 15 seconds. Submissions finishing after the deadline cannot score. Use one active host for state changes. Updates across multiple Appwrite rows are not transactional.

## Phase E · Homepage

[Intro setup](app/layout.tsx) · [Three.js cicada](app/Flight.tsx) · [ScrollTrigger](app/Motion.tsx) · [Club shell](app/ClubShell.tsx) · [CSS](app/style.css)

The existing CICADA mark opens a plain homepage visit once per browser session. Skip it with the button or Escape. Direct anchors and reduced motion bypass the intro. Sound starts off. Tap the cicada four times for flight. Idle time resets the meter. Reduced motion, low CPU counts or missing WebGL use the existing static render. Desktop scrolling uses native scroll with a pinned division track. The fifth default panel is Hackathons. The club can edit this label.

## Setup

1. Use Node 24, run `npm ci`, then `npm run dev`. The install script copies Monaco into ignored public assets. Include scripts/monaco.mjs in deployments. Keep the Phase A institute settings and Phase B row permissions. Apply the competitions table in [the schema](DATABASE_SCHEMA.md). No new database, bucket or function is required.
2. In functions, package `tar czf ../judge.tgz runtime.mjs identity.mjs judge` and `tar --exclude=node_modules -czf ../api.tgz runtime.mjs identity.mjs api`. Use the existing Node 22 functions, build commands, execution permissions and entrypoints from [Phase A](PHASE_A.md). No compiler dependency is installed on Appwrite. An alternative Judge0 CE instance may be configured with JUDGE0_URL and optional JUDGE0_TOKEN in judge only.
3. Activate ready builds. Deploy Next.js to Vercel with the public catalogue functions/judge/problems.mjs, functions/identity.mjs and functions/api/schema.mjs. Never bundle private contest data into frontend source.
4. Run `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` and `npm start -- -p 3221`. In a second terminal run each browser test below with Chromium. Set CHROME if its path is different from /usr/bin/chromium.

## Test checklist

- [ ] Run `node tests/profile-browser.mjs` and `node tests/members-browser.mjs` for the original student flows.
- [ ] Run `node tests/code-browser.mjs` for filtering, Monaco, drafts, Run, Submit, discussion, hosting, registration and scoring with simulated services.
- [ ] Run `node tests/home-browser.mjs` for the intro, four taps, return to idle, desktop panels, repeat visit and reduced-motion phone. This test uses software WebGL.
- [ ] With verified accounts, rehearse a private trial on the intended host before announcing a competition. Check student denial at the desk, registration, unlock, pause, freeze, rejudge, results and CSV. Confirm runner latency and quotas at the planned attendance level.
