# Curriculum reconciliation · M1.3 storage

The handoff contributes 11 models and eight enums. Keep the active lexicon and its reviewed constraints. Existing Lesson and VocabularyQuiz records support prototype workflows and do not establish school provenance. Keep those records intact.

## Approved · course and source identity

- CourseRun identifies one offering through a globally unique courseKey, name, academicYear and languageCode. Include the year in the stable key. No enrollment or learner data.
- CourseDay identifies an instructional day by course run, positive quarter number and positive day number. Keep calendarDate nullable and date-only. The schedule draft identifies Q3 days 1–45 without dates. Never infer calendar dates or use assignment numbers as days.
- SourceDocument identifies one source revision by a unique sourceKey and title. Preserve reference and revision when known. Use a stable local identifier without private paths or signed URLs. Each independently referenced revision or extract gets an immutable sourceKey. PostgreSQL rejects changes to an existing key. Correct metadata in place only for the same source. Importers must reconcile conflicting content before reusing a key.

### Source locator check

The authoritative 363-page local PDF identifies assignments 3-2-1, 3-3-2 and 3-4-3 on pages 133, 135 and 137 respectively. The archived analysis describes a separate 73-page extract beginning with 3-3-2 on extract page 1. Its coverage cannot establish the absence of 3-2-1.

Use the full packet as the canonical source for these activities. Preserve the complete assignment code on SchoolActivity. For 3-2-1, CourseDay is quarter 3, day 2. The final 1 identifies the assignment. A locator such as PDF page 133 belongs to the source link. If an extract is retained as an independent source, use its own sourceKey and local page numbering. Do not infer page offsets or manufacture revision labels.

## Curriculum relationships

1. CurriculumList and CurriculumListMember preserve reusable ordered lists. Each position links one or more resolved lexemes. Each selected sense belongs to its linked lexeme. Source text cannot establish identity alone. Report unresolved entries outside the production list. Check language compatibility.
2. SchoolActivity, ActivitySection, SectionCurriculumList and SchoolItem separate specifications from supplied prompts. Require same-course links. Permit items only for supplied assignments or actual assessments. Preserve unknown counts and points as null. A count of paradigms does not establish the number of individual questions.
3. Competency and SectionCompetency track cognitive level and knowledge type separately from difficulty and learner evidence. Keep practice instances and person ownership separate.

## Verification boundary

Run `sh scripts/check-curriculum-draft.sh` to emit and check the active Prisma contract. All curriculum models now live in services/db/prisma/schema.prisma. Run scripts/check-curriculum.sql on a disposable migrated test database for synthetic integrity tests.

## Shared tutor activities

[ADR 005](../decisions/005-learning-activities.md) preserves the three school kinds. The active schema includes LearningActivity, LearningActivityStep, LearningActivityCompetency, LearningStepCompetency and LearningActivitySection. Purpose and format belong to the definition. Mode belongs to each ordered step. An exploratory activity needs no school section. A remediation lesson may support several sections without copying content.

Recommendations and runtime evidence belong to the person-scoped design.

## Activity provenance

[ADR 006](../decisions/006-activity-provenance.md) covers optional document links, announcement-only coverage and uncoded activities. The active schema requires a course and allows an unknown instructional day. A known instructional day can still lack a calendar date. A standalone learning activity requires neither a school day nor a document.

The standalone validator in lib/curriculum/activity-source.ts handles activity-level rules. PostgreSQL checks school origin restrictions and locator dependencies. Learning activities enforce the same document and locator rules and allow generated definitions. The single document link does not track a history of multiple supporting sources.

## Approved list identity and membership

[Packet page 348](quiz-3-2-vocabulary.md) prints the same 14 entries for Quizzes 3-2 and 3-3 under the textbook page 147 heading. Reuse one CurriculumList for both sections. Keep sampling and responses independent. Lexical mapping and answer review remain open.

- Identify a list by course run and stable listKey. Titles and page labels may repeat. Keep textbookPage separate from sourceLocator, which requires a linked document. A manually curated list can omit both.
- Identify a member by list and positive source ordinal. Preserve gaps and optional sourceText. [ADR 014](../decisions/014-curriculum-member-lexemes.md) requires at least one lexeme link. CurriculumListMemberSense selects zero or more meanings per linked lexeme. The primary key is (listId, ordinal, senseId). Both foreign keys include lexemeId. No selected senses means no prescribed translation.
- Preserve separate positions for intentional repeats and distinct senses. Report suspected duplicates and conflicting reimports for review. An unchanged row at the same position is a no-op. Report unresolved rows at their original positions and withhold incomplete lists from school-aligned selection.
- Carry languageCode through list and member as a relational constraint. Composite foreign keys to CourseRun, CurriculumList and Lexeme enforce the same language even for direct writes. This requires additional unique indexes on (id, languageCode) in those tables. The active schema includes these indexes.

For imports, retain one source position when an entry lists several meanings. Link each resolved sense once. Keep the original wording on the member. Review unresolved distinctions before using them in exercises. A selection alone does not establish linguistic approval.

## School activities · approved

1. SchoolActivity records a course requirement. Require courseRunId even if courseDayId is unknown. Attach the actual day later using the internal ID. The existing day, kind and sourceCode unique index only detects conflicts when both day and code are known. Flag ambiguous imports for review. Never create placeholder days.
2. ActivitySection records an ordered task specification. Create a section only when the task is known. Keep counts, units and possible points independent. Unknown counts and points stay null. Require positive ordinals and nonnegative counts and points. A section can describe five paradigms without implying five prompts.
3. SectionCurriculumList links a section to any number of reusable lists. Carry courseRunId through composite foreign keys from day to activity, section and list. A link cannot cross courses even if both courses teach Latin.
4. SchoolItem preserves one supplied prompt with a unique positive position within its section. Only ASSIGNED_PROMPTS or ACTUAL_ASSESSMENT coverage permits items. Require nonblank text. Coverage alone cannot verify authenticity or establish an answer key. Check existing items before changing coverage. Keep tutor-generated practice and learner responses separate.

The school_activities migration uses composite foreign keys and native checks. Triggers lock the containing rows and validate the affected activity after item or section edits and coverage or document changes. The concurrent downgrade test used PostgreSQL’s default read committed isolation. The standalone prompt validator checks text and coverage only.

## Competency storage · approved

Competency describes a reusable capability with a globally unique, language-qualified competencyKey, languageCode, title and optional description. Keep the key stable across course runs. One capability can support school sections and standalone learning activities through separate relationships. Do not store a learner score, difficulty or fixed Bloom level on the definition.

SectionCompetency describes what a specific section asks the learner to do. Its key combines section, competency, cognitive process and knowledge type. The same section may require both explaining a concept and applying a procedure for the same skill. Record only supported combinations. Leave a section untagged when its demands are unknown. Missing tags say nothing about learner ability.

For example, agreement with the possessed noun and identifying the possessor are distinct competencies. An illustrative agreement task could ask for an explanation (UNDERSTAND, CONCEPTUAL) or a form (APPLY, PROCEDURAL). Neither alone establishes correct reference. These examples are design illustrations, not verified school requirements.

Composite foreign keys tie each section to its course run and each competency to the course language. The shared competency can be reused across Latin courses. Future exercise evidence must identify which demand was actually assessed. A section tag alone cannot diagnose a gap or trigger remediation.

The curriculum SQL suite checks duplicate rejection, distinct process and knowledge combinations, cross-language rejection and reuse across course runs. Step-level tagging uses the same two dimensions.

## Competency prerequisites · approved

See [ADR 007](../decisions/007-competency-state.md) for the separation of decisions and state. Use a shared CompetencyPrerequisite relation with competencyId, prerequisiteId and languageCode. Key the pair by target and prerequisite. Both ends reference competencies in the same language. Allow several direct prerequisites per skill and reuse a prerequisite across skills. Reject self-links, duplicates and indirect cycles. Store only reviewed direct dependencies.

For example, a diagnostic for possessive agreement could check whether the learner can identify the possessed noun's case, number and gender. A separate difficulty identifying the possessor needs different evidence. This is an illustrative hypothesis awaiting educational review.

Use dependencies to suggest diagnostic checks. Do not infer weakness from an unassessed prerequisite, transfer mastery between skills or block exploration. Never derive dependency edges from Bloom ordering. Keep per-person recommendations and outcomes separate. Defer traversal and selection to M5.3.

## Learning activity fields · approved

Identify each shared definition by activityKey and positive version. Keep the numeric ID unique per revision. Preserve published revisions for history and edit a new pending revision. Activity-level purpose, format, provenance and review remain separate. An activity can link to several competencies and optionally to school sections.

Order steps by positive unique ordinal within the revision. For the first increment, LEARN contains reviewed instructional text, including worked examples. GUIDED, INDEPENDENT and EXAM each reference a reviewed exercise template by exact key and version. The template supplies the prompt. Never fall forward to a newer version. The template store remains future work. The standalone readiness helper uses an injected lookup and does not publish activities.

LearningStepCompetency links a step to a declared target in the same revision. Multiple cognitive process and knowledge type pairs may apply. Illustrative sequence for one agreement competency:

| Step | Mode | Intended demand |
| --- | --- | --- |
| Explain a worked contrast | Learn | Understand, conceptual |
| Complete a scaffolded form | Guided | Apply, procedural |
| Solve a fresh example without hints | Independent | Apply, procedural |

The first step describes instructional intent. It supplies no learner performance evidence. Record actual assistance and responses separately. No step changes PersonCompetency. Before publication verify linked content, competency coverage, language and provenance. Preserve deferred feedback through the end of an exam. None of these checks can establish linguistic correctness by itself.

The database requires a positive revision and positive step ordinals. Before approval, each step must map to a declared target and each target must occur in at least one step. Only pending revisions are editable. An approved revision can be withdrawn by setting REJECTED without changing its content. Make corrections as a new pending revision.

APPROVED records a review decision. Before serving a lesson the application must also resolve exact template versions, confirm their review status and check language compatibility. Those publication checks are pending. The database does not infer competency achievement from lesson definitions.
