# R2 Lessons

A Lesson is a reusable, interactive instructional sequence with its own identity, version and learning objective. A Lesson session records one person's progress through that version. Lessons can teach vocabulary, morphology or sentence translation.

## Three required phases

| Phase | Existing mode | Who does the work |
| --- | --- | --- |
| 1. Instructional | LEARN | The tutor models a worked example step by step, explaining the cue, reasoning and result. The student controls when to advance. |
| 2. Guided | GUIDED | The student attempts each step. The tutor provides rule-based guidance or, when enabled, LLM guidance. Record the assistance actually given. |
| 3. Independent | INDEPENDENT | The student attempts fresh quiz-style exercises unaided. Withhold hints, worked steps and LLM help until submission. Give feedback afterward. |

For example, the tutor can model how to identify the antecedent of a reflexive pronoun, prompt the student to find the subject in a second example, then ask the student to resolve a new example unaided. Use reviewed examples with unambiguous cues.

Keep guided and independent results separate. Completing the sequence alone does not establish mastery. Exam remains a separate mode.

## Proposed implementation for R2 review

Build a first-class Lesson domain contract on [shared learning activities](../decisions/005-learning-activities.md). Use a versioned LearningActivity with format LESSON and ordered LearningActivityStep records. Require one or more steps per phase in the order above. Reject missing, reversed or interleaved phases before publication. Preserve the legacy Lesson and LessonSentence records and their ordering while reviewing how to link existing material.

The API owns phase transitions, assistance eligibility and person-scoped progress. Resume the same published version and step after interruption. Preserve response evidence through owned assessments. Record guidance source, assistance, uncertainty and correctness separately. Parent review remains read-only.

Support rule-based guidance without an LLM. Review provider, privacy and fallback behavior before enabling model calls. Keep grading independent of the guidance provider. No model integration or database migration is authorized by this design alone.
