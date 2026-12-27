# 001 · Parent review, grading and local imports

Accepted on 2026-12-26. These are implementation requirements.

- Parent may read Student progress, individual responses and remediation history through explicitly authorized server routes. Reject writes to Student records, impersonation and unrelated access. Viewing history must leave Student selection state unchanged. Parent practice writes only to the Parent test account.
- Ordinary practice accepts any verified analysis valid for the prompt and context. For specific school quizzes and exams use the verified instructor key, even when it accepts fewer variants. Keep this rule tied to the assessment so routine practice remains flexible. Withhold strict grading when the key is missing or disputed.
- Keep schema migrations in Git. Keep database population scripts and data private to prevent accidental publication. Local operators must back up the ignored importer separately. Existing development data may be discarded when needed. Never make a reset part of import.
