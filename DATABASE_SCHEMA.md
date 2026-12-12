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
