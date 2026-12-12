# CICADA development status

A new project was requested on December 12, 2026. The old Vercel site was left unchanged. GitHub CICADA-techclub was empty with no history, scripts, dependencies or assets to audit. The new Singapore Appwrite project had zero databases, buckets, functions, users or teams before provisioning.

| Feature | Implementation status | Relevant files | Issues | Next action |
|---|---|---|---|---|
| New project | Partially implemented | package.json, tsconfig.json | Initial setup | Build and test |
| Appwrite | Backend only | functions/ | Tables and services created | Deploy and verify code |
| Club roster | Not started | None | No approved names provided | Collect public club details |
| Landing page and navigation | Completed and tested | app/page.tsx, app/style.css, app/Flight.tsx | Checked 390, 820 and 1440 pixel layouts | Verify production |
| Student access | Completed and tested | app/Portal.tsx, lib/club.ts | Login, dashboard, sign-out, registration API and profile write checked with QA account | Add recovery |
| Arena | Partially implemented | functions/judge, tests/arena.test.mjs | Four arithmetic challenges, sample run and live judging verified. No general language compiler | Exercise contest ranking |
| Events, hackathons | Partially implemented | app/Portal.tsx, functions/api | Team names shared manually. No invitations | Test with real listings |
| Community | Partially implemented | app/Portal.tsx | Channel switch checked. Multi-user realtime and moderation untested | Two-account check |
| Admin | Partially implemented | functions/api, app/Portal.tsx | Student denied admin inbox. No admins appointed | Assign trusted administrator in Appwrite |
| Notifications | Partially implemented | app/Portal.tsx | In-app club announcements only | Per-user delivery |
| Storage | Backend only | Appwrite assets bucket | No uploads in client | Define upload policy |
