# Practice assessment · M1.3 storage

One PracticeAssessment represents one resumable run owned by one Person. A standalone drill can omit the learning activity link. A lesson run links to its exact definition revision. SchoolActivity remains a shared specification. Existing StudentAttempt records retain their original translation purpose.

## Serve and resume

Persist ordered PracticeItem snapshots. Each holds the prompt, explanation, mode, template revision, applicable source and lexical references, and a generator version and seed for generated content. Require the lexeme when referencing a form. Freeze content, PracticeAcceptedAnswer variants, policy version and PracticeItemCompetency demands before serving. A policy key and version identify grading behavior. Do not infer strict grading from a school link or Exam mode. Withhold disputed or missing keys under ADR 001.

The first slice supports one answerable target per item. Store separate accepted alternatives as rows. Only expose the prompt and mode-appropriate help before submission. Record actual hint use on the item as it happens. Resume at the first unfinished ordinal. Learn steps use acknowledgedAt without a response or grading policy. Guided allows hints. Independent and Exam prohibit hints. Release Exam feedback only after assessment completion. Keep feedback display time distinct from submission.

## Response identity and evidence

A missing PracticeResponse means no submission. A submitted item has either a nonblank answer or explicit unsure with no answer. A tentative answer can carry UNCERTAIN confidence. An unsure response has null correctness. Null also permits deferred or unavailable grading. Confidence is optional. Null means unreported and is distinct from UNCERTAIN or an explicit unsure response. Do not infer mastery from performance, assistance or elapsed time.

Use one final response per item. Transactionally check owner, availability and completion before insert. Return the saved receipt for an identical retry. Reject a conflicting second submission without revealing a deferred result. A deliberate retry gets another item so prior evidence survives.

## Authorization boundary

Derive identity from the authenticated server context. Scope all reads and writes through the assessment. A separate authorized Parent review path is read-only. Never trust a submitted owner ID. Exclude test accounts from educational aggregates.

## Implemented storage boundary

Create an unserved item, attach at least one competency demand and add accepted variants for answerable targets. Learn items have no variants. Set servedAt after the snapshot is complete. The database protects the snapshot, prevents reassignment and requires submission or Learn acknowledgment for every item before completion. It allows a previously unknown grade to be recorded later. Recording Exam feedback display before completion is rejected. Application reads must still withhold the underlying grade, explanation and answers.

The server-side recordPracticeResponse repository takes a trusted actor ID separately from the submission. It returns only an item ID and timestamp. Identical retries recover that receipt even after completion. Conflicting submissions fail. This helper does not authenticate callers or grant Parent review access.

Run `sh scripts/check-assessment-draft.sh` for active contract assertions and `psql ... -f scripts/check-assessments.sql` on an isolated migrated test database. The integration test uses TEST_DATABASE_URL and rolls back its synthetic records. Restart and resume through the UI, authorized Parent reads, multi-component grading and an exercise template registry remain separate work.

[Development practice access](../decisions/008-development-practice.md) now supplies local credentials and a separate Parent review handler for the synthetic fixture. The service does not expose an evaluator or accept learner identity from a request body. Production authentication remains pending.
