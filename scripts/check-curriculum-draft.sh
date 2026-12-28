#!/bin/sh
# Check the promoted curriculum against the active contract offline.
set -eu
npm run db:generate
node --input-type=module <<'JS'
import assert from "node:assert/strict";
import contract from "./generated/prisma8/contract.json" with { type: "json" };

const tables = contract.storage.namespaces.public.entries.table;
for (const table of [
  "course_run", "course_day", "source_document", "curriculum_list",
  "curriculum_list_member", "school_activity", "activity_section", "school_item",
  "section_curriculum_list", "competency", "section_competency",
]) assert.ok(tables[table], table);

for (const [table, columns] of [
  ["course_day", ["course_run_id", "quarter_number", "day_number"]],
  ["source_document", ["source_key"]],
]) {
  assert.ok(tables[table].indexes.some(index => index.unique && index.columns.join() === columns.join()), table);
}
assert.equal(tables.course_day.columns.calendar_date.dataType, "pg/date");
assert.equal(tables.course_day.columns.calendar_date.nullable, true);
assert.equal(tables.source_document.columns.revision.nullable, true);
assert.equal(tables.source_document.columns.reference.nullable, true);
assert.ok(tables.course_day.foreignKeys.some(key =>
  key.target.tableName === "course_run" && key.onDelete === "restrict"));

assert.ok(tables.course_run.indexes.some(i => i.unique && i.columns.join() === "course_key"));
const lists = tables.curriculum_list;
assert.ok(lists.indexes.some(i => i.unique && i.columns.join() === "course_run_id,list_key"));
const members = tables.curriculum_list_member;
const links = tables.curriculum_list_member_lexeme;
assert.deepEqual(links.primaryKey.columns, ["list_id", "ordinal", "lexeme_id"]);
const required = members.foreignKeys.find(key => key.target.tableName === "curriculum_list_member_lexeme");
assert.deepEqual(required.source.columns, links.primaryKey.columns);
const position = links.foreignKeys.find(key => key.target.tableName === "curriculum_list_member");
assert.deepEqual(position.source.columns, ["list_id", "ordinal", "language_code"]);
assert.deepEqual(position.target.columns, position.source.columns);
for (const [table, target, column] of [
  [lists, "course_run", "course_run_id"],
  [members, "curriculum_list", "list_id"],
  [members, "lexeme", "lexeme_id"],
  [links, "lexeme", "lexeme_id"],
]) {
  const fk = table.foreignKeys.find(key => key.target.tableName === target);
  assert.deepEqual(fk.source.columns, [column, "language_code"]);
  assert.deepEqual(fk.target.columns, ["id", "language_code"]);
  assert.equal(table.columns.language_code.nullable, false);
}
assert.equal(members.columns.lexeme_id.nullable, false);
assert.deepEqual(members.primaryKey.columns, ["list_id", "ordinal"]);
assert.equal(members.columns.sense_id, undefined);
const selections = tables.curriculum_list_member_sense;
assert.deepEqual(selections.primaryKey.columns, ["list_id", "ordinal", "sense_id"]);
const member = selections.foreignKeys.find(key => key.target.tableName === "curriculum_list_member_lexeme");
assert.deepEqual(member.source.columns, ["list_id", "ordinal", "lexeme_id"]);
assert.deepEqual(member.target.columns, member.source.columns);
const sense = selections.foreignKeys.find(key => key.target.tableName === "lexical_sense");
assert.deepEqual(sense.source.columns, ["lexeme_id", "sense_id"]);
assert.deepEqual(sense.target.columns, ["lexeme_id", "id"]);
assert.equal(tables.school_activity.columns.course_day_id.nullable, true);
for (const [table, target, column] of [
  ["school_activity", "course_day", "course_day_id"],
  ["activity_section", "school_activity", "activity_id"],
  ["section_curriculum_list", "activity_section", "section_id"],
  ["section_curriculum_list", "curriculum_list", "list_id"],
]) {
  assert.equal(tables[table].columns.course_run_id.nullable, false);
  const fk = tables[table].foreignKeys.find(key => key.target.tableName === target);
  assert.deepEqual(fk.source.columns, [column, "course_run_id"]);
  assert.deepEqual(fk.target.columns, ["id", "course_run_id"]);
}
const enums = contract.storage.namespaces.public.entries.native_enum;
const tags = tables.section_competency;
assert.deepEqual(tags.primaryKey.columns, ["section_id", "competency_id", "cognitive_level", "knowledge_type"]);
assert.deepEqual(enums.CognitiveLevel.members, ["REMEMBER", "UNDERSTAND", "APPLY", "ANALYZE", "EVALUATE", "CREATE"]);
assert.deepEqual(enums.KnowledgeType.members, ["FACTUAL", "CONCEPTUAL", "PROCEDURAL", "METACOGNITIVE"]);
for (const [target, id, scope] of [
  ["activity_section", "section_id", "course_run_id"],
  ["course_run", "course_run_id", "language_code"],
  ["competency", "competency_id", "language_code"],
]) {
  const fk = tags.foreignKeys.find(key => key.target.tableName === target);
  assert.deepEqual(fk.source.columns, [id, scope]);
  assert.deepEqual(fk.target.columns, ["id", scope]);
  assert.equal(fk.onDelete, "restrict");
}
assert.ok(tables.learning_activity_competency.foreignKeys.some(key => key.target.tableName === "competency"));
assert.deepEqual(enums.SchoolActivityKind.members, ["HOMEWORK", "QUIZ", "TEST"]);
assert.deepEqual(enums.LearningMode.members, ["LEARN", "GUIDED", "INDEPENDENT", "EXAM"]);
for (const purpose of ["REMEDIATION", "EXPLORATION"]) {
  assert.ok(enums.LearningPurpose.members.includes(purpose));
}
assert.deepEqual(enums.ActivityOrigin.members, ["DOCUMENT", "VERBAL", "MANUAL", "GENERATED"]);
assert.ok(enums.SourceCoverage.members.includes("ANNOUNCEMENT_ONLY"));
assert.equal(tables.school_activity.columns.source_code.nullable, true);
assert.ok(tables.school_activity.indexes.some(index => index.unique &&
  index.columns.join(",") === "course_day_id,kind,source_code"));
for (const name of ["school_activity", "learning_activity"]) {
  const table = tables[name];
  assert.equal(table.columns.origin.nullable, false);
  assert.equal(table.columns.source_document_id.nullable, true);
  assert.equal(table.columns.source_locator.nullable, true);
  assert.ok(table.foreignKeys.some(key => key.target.tableName === "source_document" &&
    key.source.columns[0] === "source_document_id" && key.onDelete === "restrict"));
}
assert.deepEqual(tables.learning_activity.foreignKeys.map(key => key.target.tableName), ["source_document"]);
for (const [suffix, column, target] of [
  ["step", "ordinal", null],
  ["competency", "competency_id", "competency"],
  ["section", "section_id", "activity_section"],
]) {
  const table = tables["learning_activity_" + suffix];
  assert.deepEqual(table.primaryKey.columns, ["activity_id", column]);
  const targets = table.foreignKeys.map(key => key.target.tableName);
  assert.ok(targets.includes("learning_activity"));
  if (target) assert.ok(targets.includes(target));
}
assert.ok(tables.learning_activity.indexes.some(i => i.unique && i.columns.join() === "activity_key,version"));
const demands = tables.learning_step_competency;
assert.deepEqual(demands.primaryKey.columns,
  ["activity_id", "ordinal", "competency_id", "cognitive_level", "knowledge_type"]);
for (const [target, column] of [
  ["learning_activity_step", "ordinal"],
  ["learning_activity_competency", "competency_id"],
]) {
  const fk = demands.foreignKeys.find(key => key.target.tableName === target);
  assert.deepEqual(fk.source.columns, ["activity_id", column]);
  assert.deepEqual(fk.target.columns, fk.source.columns);
}
console.log("Verified curriculum membership, competency dimensions, school kinds and shared learning activity links.");
JS
