# 006 · Activity provenance

Accepted by Parent on 2026-12-27.

Keep school kind, origin and coverage independent. Required documents for every activity would exclude verbal announcements and original lessons. Allow optional SourceDocument links on school and learning activities.

- DOCUMENT requires a source document. Use this origin for activities taken from a specific document.
- VERBAL and MANUAL allow a document to be attached later.
- GENERATED applies only to tutor activities. Generation does not establish review or school provenance.
- A source locator requires a document. Section and item locators use the enclosing activity's document.
- ANNOUNCEMENT_ONLY permits planning with unknown school details. Never derive original prompts, counts, answer keys or scores from an announcement.

Origin records how the activity entered the system. Preserve it when adding a document or updating coverage. The reason a person selected a lesson belongs to the session or recommendation.

Use null for an unknown school code. PostgreSQL's ordinary unique index on instructional day, kind and code permits multiple uncoded activities. Update an existing activity by internal ID when its code becomes known. Flag ambiguous import matches for review. A matching title or day alone cannot establish identity.

These rules apply to activities. Existing lexical provenance requirements remain in force.
