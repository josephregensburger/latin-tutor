import { expect, it } from "vitest";
import { resolveSenseIdentity, senseReviewFingerprint } from "./sense-resolution";

const source = { sourceKey: "synthetic", lexemeKey: "entry" };
const parent = { status: "MATCHED", lexemeId: BigInt(1) } as const;
const gloss = {
  glossKey: "g",
  languageCode: "en",
  gloss: "fixture",
  sourceReference: "line 1",
};
const incoming = {
  senseKey: "s",
  sourceReference: "row 1",
  definition: "fixture meaning",
  glosses: [gloss, { ...gloss, glossKey: "h", gloss: "alternative" }],
};
const sense = {
  id: BigInt(2),
  lexemeId: parent.lexemeId,
  label: null,
  definition: incoming.definition,
  reviewStatus: "PENDING" as const,
  sources: [],
  glosses: [
    {
      id: BigInt(4),
      senseId: BigInt(2),
      languageCode: "en",
      gloss: "fixture",
      reviewStatus: "APPROVED" as const,
      sources: [],
    },
  ],
};
const link = {
  ...source,
  lexemeId: parent.lexemeId,
  senseKey: "s",
  senseId: sense.id,
  reviewedEvidence: senseReviewFingerprint(incoming, sense),
};

it("blocks child resolution until the source lexeme is known", () => {
  expect(
    resolveSenseIdentity(source, { status: "NEW" }, incoming, [link], [sense]),
  ).toEqual({ status: "BLOCKED", reason: "UNRESOLVED_LEXEME" });
});

it("proposes creation only when the resolved lexeme has no senses", () => {
  expect(
    resolveSenseIdentity(
      source,
      parent,
      incoming,
      [],
      [{ ...sense, lexemeId: BigInt(99) }],
    ),
  ).toEqual({ status: "NEW" });
});

it("requires review despite an identical definition and gloss", () => {
  expect(resolveSenseIdentity(source, parent, incoming, [], [sense])).toMatchObject({
    status: "REVIEW",
    candidates: [{ sameDefinition: true, sharedGlossIds: [BigInt(4)] }],
  });
});

it("keeps distinct senses with identical glosses in stable order", () => {
  const other = {
    ...sense,
    id: BigInt(3),
    definition: "different",
    glosses: [{ ...sense.glosses[0], id: BigInt(5), senseId: BigInt(3) }],
  };
  expect(
    resolveSenseIdentity(source, parent, incoming, [], [other, sense]),
  ).toMatchObject({
    status: "AMBIGUOUS",
    candidates: [{ senseId: sense.id }, { senseId: other.id }],
  });
});

it.each([{ sourceKey: "another" }, { lexemeKey: "another" }, { senseKey: "another" }])(
  "scopes the mapping to all three source keys %j",
  (patch) => {
    expect(
      resolveSenseIdentity(source, parent, incoming, [{ ...link, ...patch }], [sense])
        .status,
    ).toBe("REVIEW");
  },
);

it("retains a reviewed mapping through reordering and relocated citations", () => {
  const moved = {
    ...incoming,
    sourceReference: "row 2",
    glosses: [...incoming.glosses].reverse(),
  };
  expect(resolveSenseIdentity(source, parent, moved, [link], [sense])).toEqual({
    status: "MATCHED",
    senseId: sense.id,
  });
});

it("keeps incomplete senses available for review", () => {
  const incomplete = { senseKey: "s", sourceReference: "fixture", glosses: [] };
  expect(resolveSenseIdentity(source, parent, incomplete, [], [sense])).toMatchObject({
    status: "REVIEW",
    candidates: [{ sameDefinition: false, sharedGlossIds: [] }],
  });
});

it("avoids inferring language from identical translation text", () => {
  for (const item of [
    { senseKey: "s", sourceReference: "fixture", gloss: "fixture" },
    { ...incoming, glosses: [{ ...gloss, languageCode: "fr" }] },
    { ...incoming, glosses: [{ ...gloss, languageCode: "und" }] },
  ]) {
    expect(resolveSenseIdentity(source, parent, item, [], [sense])).toMatchObject({
      candidates: [{ sharedGlossIds: [] }],
    });
  }
});

it.each([
  { reason: "MISSING_TARGET", links: [link], records: [] },
  { reason: "MULTIPLE_MAPPINGS", links: [link, link], records: [sense] },
  {
    reason: "LEXEME_CHANGED",
    links: [{ ...link, lexemeId: BigInt(99) }],
    records: [sense],
  },
  {
    reason: "EVIDENCE_CHANGED",
    links: [link],
    records: [{ ...sense, label: "edited" }],
  },
])(
  "reports $reason without creating or reassigning a sense",
  ({ reason, links, records }) => {
    expect(resolveSenseIdentity(source, parent, incoming, links, records)).toEqual({
      status: "CONFLICT",
      reason,
    });
  },
);

it("flags changed source translations even when the source keys remain stable", () => {
  const changed = { ...incoming, glosses: [{ ...gloss, gloss: "changed" }] };
  expect(resolveSenseIdentity(source, parent, changed, [link], [sense])).toEqual({
    status: "CONFLICT",
    reason: "EVIDENCE_CHANGED",
  });
});
