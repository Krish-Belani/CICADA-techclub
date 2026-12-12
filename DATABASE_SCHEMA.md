# Phase A database changes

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

Private records stay behind the function even if a user changes email after joining. Keep row security off on profiles and activity so legacy row grants remain inactive. The administrator inbox omits coding submissions. The full profile activity view paginates by cursor. Existing dashboard and chat feeds still show the newest 100 records.

Bucket assets retains file security with no blanket permissions. Generated file IDs, metadata-free WebP, 512 × 512 pixels and a maximum encoded file size of 1 MiB apply. Public photos alone have read access for anyone. Changing public exposure rotates the photo ID. Only api accepts owner replacement and deletion requests. No user can directly edit files through the storage SDK.
