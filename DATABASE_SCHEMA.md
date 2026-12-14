# CICADA database and permissions

The single Singapore Appwrite database remains `cicada`. The five original tables retain kind (32), owner (36), ref (64) and body (6000), all required strings. Bodies contain JSON. No direct browser writes are granted. Existing records and administrator assignments are preserved.

| Table | Read permission | Row security | Change |
|---|---|---|---|
| content | Public | On | Unchanged public club content |
| scores | Public | On | Existing public rankings and solved problem records |
| profiles | None | Off | Private canonical profile, keyed by authenticated account ID. Legacy bio is loaded from text |
| activity | None | Off | Historical submissions, registrations, suggestions and project entries. The API limits student reads by owner |
| chat_messages | None | On | Message bodies have no direct permissions. A content-free pulse row has read access for team verified-members |
| directory | Public | Off | New table. One required string body of length 6000 stores only fields explicitly marked public. The key is derived from the owner ID |

The profile body stores values, visibility and an optional photo ID. Visibility is private, members or public per key. Missing settings default to private. Fields are photo, fullName, roll, programme, batch, division, bio, skills, interests, github, linkedin and portfolio. The owner can edit only their own profile. Signed-in members receive a server-filtered view. Public directory snapshots are removed before replacing the source, then recreated only for nonempty public fields. Previously published data may have been saved by others.

Private records stay behind the function even if a user changes email after joining. Keep row security off on profiles and activity so legacy row grants remain inactive. The administrator inbox omits coding submissions. The full profile activity view paginates by cursor. Dashboard history also follows all pages. Public club content is limited to the newest 100 items.

Bucket assets retains file security with no blanket permissions. Generated file IDs, metadata-free WebP, 512 × 512 pixels and a maximum encoded file size of 1 MiB apply. Public photos alone have read access for anyone. Changing public exposure rotates the photo ID. Only api accepts owner replacement and deletion requests. No user can directly edit files through the storage SDK.


## Phase B chat records

No changes to columns, indexes or permissions. The api function writes the following kinds in chat_messages.

| Kind | Key and reference | Data and access |
|---|---|---|
| ChatAlias | Per member, ref alias | Independent random avatar seed and editable username, private |
| Presence | Per member, ref online | Last active alias and avatar seed, private. Only updates within 105 seconds appear online |
| Chat | Unique key, ref room | Alias and avatar snapshot, text and optional parent key. Only the API exposes a filtered view of 40 messages per page |
| Seen | Per member and room, ref room | Last read message sequence as a string, private |
| Reaction | Per member and message, ref message | One emoji, private. Clients receive counts and their own selection |
| Flag | Per reporter and message, ref message | Message excerpt or text, room, alias and reason. Only the admin queue can retrieve the snapshot. Resolution deletes the flag |
| Pulse | Shared pulse key, ref general | Empty JSON body, system owner and read access for verified-members only |

Chat is pseudonymous. The server keeps an owner ID to check permissions, count unread messages and prevent duplicate reactions. The browser receives no owner IDs in chat responses. Members can still identify themselves through the alias or text they choose. Deleting a message removes its text from the room and future reply previews. Pending reports retain the moderation snapshot until resolved.

## Phases C–E

One private table, competitions, was added to cicada. It has no table permissions and row security is off. Required fields are kind, owner and ref (strings, size 64), and body (text). Only trusted functions use it. Round rows store configuration, statements, private inputs and answers, time controls and announcements. Entrant rows link a member and a public ticket. Audit rows store actor, time and operation. Frozen and Results rows hold scoreboard snapshots. Clients only receive data from the judge after membership, role and time checks.

The content table holds published title, rules and dates only. Existing activity rows retain historic data and add submission language, verdict, time and memory. The scores table continues to deduplicate practice solves. Problem discussions use code-0 through code-7 in chat_messages with the same pseudonym rules. No destructive migration or animation data is required.

## Logistics and PR · Phase 1

All eleven tables live in the existing `cicada` database. The [machine-readable schema](functions/api/operations-schema.mjs) exports an array of table definitions. Row security is off for **these eleven tables**. Public grants only `read("any")` at table level. Private grants no client permissions. Only the authenticated API writes records. A number in parentheses is the maximum string length, ? marks an optional field and int is a required integer. Appwrite supplies record IDs and timestamps.

| Table | Columns | Direct access | Staff area |
|---|---|---|---|
| venues | title(100), capacity int, location(200), directions(600), mapUrl?(600), requestNote?(500) | Public | Logistics |
| equipment | title(100), quantity int, venue?(36), requestNote(500) | Public | Logistics |
| event_requests | owner(36), title(90), description(1200), preferredDate?(40), stage(32), eventId?(36) | Private | Logistics |
| attendance | ref(36), registration(36), markedBy(36) | Private | Logistics |
| feedback | ref(36), owner(36), rating int, comment?(1000) | Private | Logistics |
| resources | title(120), url(800), description?(400) | Public | Logistics |
| gallery | ref(36), title(120), caption?(500), fileId?(36), videoUrl?(500) | Public | PR |
| sponsors | title(100), url?(500), fileId(36) | Public | PR |
| testimonials | quote(700), attribution(120), ref?(36) | Public | PR |
| subscribers | email(254), consentedAt(40), tokenHash(64), unsubscribedAt?(40) | Private | PR |
| contact_messages | name(100), email(254), category(20), message(1600), status(20) | Private | PR |

The shared public `content` table keeps Event, Hackathon, Contest, Announcement and Result and adds Social. Event and Hackathon bodies store title, text, date, stage, capacity, deadline, venueId, venue, fee, audience, schedule, faq and an optional report with registration count, attendance count, outcome and publication time. Dates use UTC ISO strings. A zero event capacity means unlimited. A missing legacy stage permits registration until the deadline or event date. Venue names and capacity are snapshots when an event is saved. Only the existing judge manages competitions.

Private `activity` contains Registration, Project, Volunteer and temporary EventLock records. A deterministic key per event serialises seat checks and cancellations. A concurrent operation can require a retry. Attendance identifies a registration, and one feedback record is kept per member and event. The roster returns a display name, team, registration ID and attendance state. Only active consent records are returned to the subscriber panel, without token hashes. Counts appear publicly only as part of a published report. PR media uses the existing assets bucket with per-file public read access. Profile storage policies are unchanged.

## Logistics · Phase 2

No additional tables or permission changes. Public Event and Hackathon bodies can store an optional UTC end time and a boolean full flag. Existing records remain readable. Only the availability flag is updated when a seat fills or reopens. The API counts registrations privately under the event lock. An activity Volunteer with ref club is a general offer to help. Specific offers use the event key. The API can remove the caller’s own scheduled competition registration and matching entrant before the round starts, subject to attendance, state and eligibility checks. The judge remains responsible for joining a competition and recording results.

## PR & Media · Phase 3

Existing permissions and columns are unchanged. Published media reads content, gallery, sponsors and testimonials. Enquiries use the private contact_messages table. Private subscribers use a deterministic record ID, consent time, token hash and withdrawal time. Only the authorised export includes each recipient’s signed unsubscribe link. An activity record of kind MediaLimit contains a keyed digest as its ID, system owner, a ten-minute time bucket in ref and an empty JSON object as body. These internal records are filtered from staff inboxes and pruned during subsequent verified submissions.

The api function accepts guest and verified executions. Only mediaConfig, publicContact, publicSubscribe and publicUnsubscribe have guest handling. The configuration returns just a public site key or null. Submitted data requires production Turnstile credentials and action-specific verification. Other handlers retain verified institute access. Judge execution permissions are unchanged.

## Swarm Mind

Four tables in cicada use row security, no table grants and four required string columns. Use owner, kind and ref of size 64 each, and body of size 12000. Keep assets private by default and file security enabled. All normal rows have empty permissions. Only the Pulse in lab_progress grants verified-members read access to a scoreboard signal without drawings or user IDs.

| Table | Contents |
| --- | --- |
| drawings | Private owner, category, status and consented stroke coordinates |
| label_votes | One vote per sketch and reviewer, optional explanation |
| molts | Configuration, version records with private file references, active pointer and removed-image exclusions |
| lab_progress | Stage awards, current round, individual guesses and scoreboard pulse |

The existing api function gates all private requests. swarmInfo exposes public counts, quiz prompts, guest answer checks and aggregate version history. swarmBundle reads two private files and serves filtered anonymous examples with model weights. Training packets and configuration writes require a confirmed ai-lead or administrator. Owner IDs are visible to the service operator. See [Swarm Mind](SWARM_MIND.md).
