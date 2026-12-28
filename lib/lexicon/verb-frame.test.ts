import { expect, it } from "vitest";
import { createSemanticMatcher } from "./semantic-class";
import { checkFrameParticipants } from "./verb-frame";

const [root, child, other] = [1, 2, 3].map(BigInt);
const match = createSemanticMatcher([
  { id: root, classKey: "A", label: "Fixture A", parentId: null },
  { id: child, classKey: "B", label: "Fixture B", parentId: root },
  { id: other, classKey: "C", label: "Fixture C", parentId: null },
]);
const agent = { roleName: "agent", isRequired: true, allowedClasses: [root] };
const patient = { ...agent, roleName: "patient", isRequired: false };
const roles = [agent, patient];
const frame = { roles, reflexiveAllowed: null };
const subject = new Map([["agent", [child]]]);

it("allows inherited membership and omitted optional roles", () => {
  expect(checkFrameParticipants(frame, subject, false, match)).toBe("compatible");
});

it("requires explicit permission for reflexive constructions", () => {
  const pair = new Map(subject).set("patient", [child]);
  expect(checkFrameParticipants(frame, pair, true, match)).toBe("reflexivity-unknown");
  expect(checkFrameParticipants({ roles, reflexiveAllowed: false }, pair, true, match)).toBe("reflexivity-forbidden");
  expect(checkFrameParticipants({ roles, reflexiveAllowed: true }, pair, true, match)).toBe("compatible");
});

it("checks optional participants when present and rejects unknown classes", () => {
  const pair = new Map(subject).set("patient", [other]);
  expect(checkFrameParticipants(frame, pair, false, match)).toBe("class-mismatch");
  expect(checkFrameParticipants(frame, pair.set("patient", []), false, match)).toBe("classes-unknown");
  const empty = { ...frame, roles: [{ ...agent, allowedClasses: [] }] };
  expect(checkFrameParticipants(empty, subject, false, match)).toBe("classes-unknown");
});

it("rejects missing, undeclared, duplicate and unspecified roles", () => {
  expect(checkFrameParticipants(frame, new Map(), false, match)).toBe("missing-role");
  const extra = new Map(subject).set("extra", [child]);
  expect(checkFrameParticipants(frame, extra, false, match)).toBe("unexpected-role");
  expect(checkFrameParticipants({ ...frame, roles: [agent, agent] }, subject, false, match)).toBe("invalid-role");
  expect(checkFrameParticipants({ ...frame, roles: [] }, subject, false, match)).toBe("roles-unknown");
});
