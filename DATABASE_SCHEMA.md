# Database schema

Appwrite Cloud in Singapore hosts database `cicada`. All five tables use row security. Required strings are kind (32), owner (36), ref (64) and body (6000, serialized JSON). All direct client writes are denied. The server sets owner from the authenticated account. Each new row grants read access to its owner and the administrator team.

| Table | Additional readers | Record structure |
|---|---|---|
| content | Public | Division, Member, Project, Achievement, Announcement, Result, Event, Hackathon or Contest with title, text, date and head |
| scores | Public | Solved with display name, challenge number and title. Reference is practice or contest ID |
| profiles | None | Student name and short bio, row ID equal to account ID |
| activity | None | Submission, Registration, Project or Suggestion with a content reference and type-specific fields |
| chat_messages | All signed-in users | Chat with channel reference, name and text |

All public records include Appwrite row metadata and the author account identifier. Do not place contact details in public records. The private assets storage bucket has file security enabled. Hackathons currently use HTTPS links.

Registration IDs are SHA-256 digests of the account and event IDs truncated to 32 hex characters. Score and project IDs follow the same strategy for idempotency. Contest deadlines and event dates are ISO timestamps. No cascading deletes. Historical activity retains event titles. Current feeds are limited to the newest 100 rows. Add pagination and indexes before scaling up.
