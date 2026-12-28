# 005 · Shared learning activities

Accepted by Parent on 2026-12-27. The five-table design was subsequently approved. See [curriculum storage](../design/curriculum.md).

## Decision

Keep SchoolActivityKind limited to HOMEWORK, QUIZ and TEST. Define reusable LearningActivity records linked to the same competencies as school sections. A learning activity may support zero or more school sections. Each section may have several related activities. A learner can explore a concept without a scheduled assignment.

Keep purpose, format and learning mode independent. A remediation lesson may open with a worked example, offer guided practice and close with independent transfer. An exploration could use the same format and modes. Preserve Bloom process, knowledge type and difficulty independently. Record the actual mode, assistance and evidence for each person when the activity runs.

## Rationale and alternatives

Adding REMEDIATION or EXPLORATION to SchoolActivityKind would conflate the reason for instruction with the school's assignment type. Requiring an assignment for every activity would create artificial school records. Copying definitions per learner would fragment review and risk mixing shared content with private records.

## Consequences

The curriculum schema uses an ordered step with its own mode, direct competency links and optional school section links. Before publication require a reviewed definition, a competency and runnable steps with reviewed content. A school link grants no permission to invent prompts or apply an instructor key to ordinary practice.

Record why a learner started an activity on the person-scoped recommendation or session. Keep prerequisite relationships shared. Base remediation on diagnostic evidence and check transfer independently. One missed response alone cannot establish a specific misconception.
