# Verb frames · M1.3 approved

## Shared tables

- VerbFrame identifies a construction for one LexicalSense. Use a bigint id, senseId, nonblank constructionKey and nullable reflexiveAllowed. Require a verb sense. Allow several constructions per sense. Add uniqueness on (senseId, constructionKey) to prevent conflicting permission records for a single construction.
- FrameRole has a bigint id, frameId, nonblank roleName and isRequired (default true). Keep roleName unique within a frame. Roles describe participants such as agent and patient.
- FrameRoleClass pairs roleId and classId as a composite primary key. Index classId for reverse lookup. Restrict deletion of referenced records across all three tables.

VerbFrame also stores lexemeId, languageCode and partOfSpeech for integrity. The composite foreign keys require the sense and the verb to share a lexeme. PostgreSQL fixes partOfSpeech to VERB. The shared tables do not require a language-specific subtype. Check Latin subtype rules before realization.

## Participant checks

The bounded experiment supplies at most one selected sense per role. A supplied participant must match at least one permitted class directly or through an ancestor. Omitted optional roles need no class check. Missing required roles, undeclared roles and unknown eligibility block the candidate. A reflexive construction requires explicit true. Preserve false (forbidden) separately from null (unknown).

For a synthetic frame requiring an agent and a patient, a missing patient fails even if the agent qualifies. When both qualify, reflexive permission still depends on the frame. Matching class IDs alone cannot identify whether the two participants refer to the same individual.

## Latin realization decision

ADR 004 requires sense-specific transitivity and case restrictions. The handoff's three tables cover participant eligibility only. An agent can be the active subject or a passive agent phrase. A single fixed case on FrameRole would lose this distinction.

Use constructionKey to select a reviewed Latin rule that specifies transitivity, permitted personal or impersonal usage, and how each voice maps roles to syntax and governed cases. Reject unknown keys or unsupported voices. The mapping itself remains unimplemented and requires linguistic review before generation. The standalone checker assumes the caller has resolved discourse reference. It cannot approve a sentence for publication.
