#!/bin/sh
# Check practice ownership and evidence in the active contract.
set -eu
npm run db:generate
node --input-type=module <<'JS'
import assert from "node:assert/strict";
import contract from "./generated/prisma8/contract.json" with { type: "json" };
const tables = contract.storage.namespaces.public.entries.table;
for (const [name, parent, column] of [
  ["practice_assessment", "person", "person_id"],
  ["practice_item", "practice_assessment", "assessment_id"],
  ["practice_accepted_answer", "practice_item", "item_id"],
  ["practice_item_competency", "practice_item", "item_id"],
  ["practice_response", "practice_item", "item_id"],
]) {
  const table = tables[name];
  assert.equal(table.columns[column].nullable, false);
  assert.ok(table.foreignKeys.some(fk => fk.target.tableName === parent &&
    fk.source.columns[0] === column && fk.onDelete === "restrict"));
  if (name !== "practice_assessment") assert.equal(table.columns.person_id, undefined);
}
const response = tables.practice_response;
assert.equal(response.columns.confidence.nullable, true);
assert.equal(response.columns.confidence.default, undefined);
assert.deepEqual(response.primaryKey.columns, ["item_id"]);
assert.equal(response.columns.correct.nullable, true);
assert.equal(response.columns.answer.nullable, true);
for (const key of ["unsure", "submitted_at"]) {
  assert.equal(response.columns[key].nullable, false);
}
assert.equal(tables.practice_item.columns.hints_used.nullable, false);
assert.equal(tables.practice_item.columns.acknowledged_at.nullable, true);
assert.ok(tables.practice_item.indexes.some(i => i.unique && i.columns.join() === "assessment_id,ordinal"));
console.log("Verified ownership path, item order and response identity.");
JS
