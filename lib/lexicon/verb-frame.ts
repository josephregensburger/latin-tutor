import type { createSemanticMatcher } from "./semantic-class";

type FrameRole = {
  readonly roleName: string;
  readonly isRequired: boolean;
  readonly allowedClasses: readonly bigint[];
};

type VerbFrame = {
  readonly reflexiveAllowed: boolean | null;
  readonly roles: readonly FrameRole[];
};

// One participant per role in the bounded experiment. The caller resolves
// discourse reference and supplies direct class IDs for each selected sense.
export function checkFrameParticipants(
  frame: VerbFrame,
  participants: ReadonlyMap<string, readonly bigint[]>,
  reflexive: boolean,
  match: ReturnType<typeof createSemanticMatcher>,
) {
  if (reflexive && frame.reflexiveAllowed !== true) {
    return frame.reflexiveAllowed === null ? "reflexivity-unknown" : "reflexivity-forbidden";
  }
  if (!frame.roles.length) return "roles-unknown";
  const names = new Set<string>();
  for (const role of frame.roles) {
    if (!role.roleName.trim() || names.has(role.roleName)) return "invalid-role";
    names.add(role.roleName);
    const classes = participants.get(role.roleName);
    if (!classes) {
      if (role.isRequired) return "missing-role";
      continue;
    }
    const result = match(classes, role.allowedClasses);
    if (result === "unknown") return "classes-unknown";
    if (result === "mismatch") return "class-mismatch";
  }
  for (const name of participants.keys()) {
    if (!names.has(name)) return "unexpected-role";
  }
  return "compatible";
}
