# 007 · Competency decisions and prerequisites

Accepted by Parent on 2026-12-27.

An authorized evaluator supplies the status and decision source. Manual review, software and business rules can change independently of storage. Keep thresholds, grading, diagnostic logic and access authorization outside the state tables. A manual decision confers no permission to write another person's records. ADR 001 still applies.

CompetencyPrerequisite stores shared, same-language dependencies. Diagnostic selection may consult them. Never propagate achievement in either direction or infer weakness from an unmet or unassessed dependency. Bloom levels do not imply prerequisite edges.

Person has an identity and an explicit test designation. PersonCompetency stores one current decision per person and competency. No row means no decision yet. Treat this as unassessed for display. An explicit UNASSESSED decision can also be recorded. IN_PROGRESS and NEEDS_REVIEW require explicit decisions just as ACHIEVED does.

PostgreSQL stamps the current achievement interval on entry to ACHIEVED. Reaffirming achievement retains its start. Leaving ACHIEVED clears the current timestamp. PersonCompetencyHistory records each insert or update in the same transaction, including repeated decisions, their source category and recording time. Read a person's decisions in history ID order. This preserves prior achievements without reconstructing them from current rules. It does not identify a rule version or evaluator.

Graph writes serialize through a transaction advisory lock and validate all reachable pairs. Use default read committed or serializable isolation for graph edits. The trigger rejects repeatable read because a stale snapshot can miss a concurrent edge. State writes do not take the graph lock.

These are storage invariants. Authentication, authorized evaluator entry points and person-scoped server reads must be implemented and tested before exposing learner records.
