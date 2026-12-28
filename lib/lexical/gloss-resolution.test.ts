import { expect, it } from "vitest";
import { resolveGlosses } from "./gloss-resolution";

const parent = { status: "MATCHED", senseId: BigInt(10) } as const;
const gloss = {
  glossKey: "g",
  gloss: "to seek",
  languageCode: "en",
  sourceReference: "synthetic",
};
const incoming = { senseKey: "s", sourceReference: "synthetic", glosses: [gloss] };
const record = {
  id: BigInt(20),
  senseId: parent.senseId,
  languageCode: "en",
  gloss: "to seek",
  reviewStatus: "PENDING" as const,
};

it.each(["APPROVED", "PENDING", "REJECTED"] as const)(
  "keeps %s separate from an exact identity match",
  (reviewStatus) => {
    const result = resolveGlosses(parent, incoming, [{ ...record, reviewStatus }]);
    expect(result).toEqual({
      status: "RESOLVED",
      senseId: parent.senseId,
      glosses: [{ glossKey: "g", status: "MATCHED", glossId: record.id, reviewStatus }],
    });
  },
);

it.each(["To seek", "to  seek", "to seek.", "to-seek"])(
  "flags %s for review without changing its spelling",
  (wording) => {
    const supplied = { ...gloss, gloss: wording };
    expect(
      resolveGlosses(parent, { ...incoming, glosses: [supplied] }, [record]),
    ).toMatchObject({
      glosses: [{ status: "REVIEW", candidateIds: [record.id] }],
    });
    expect(supplied.gloss).toBe(wording);
  },
);

it("flags NFC-equivalent text while keeping other accents distinct", () => {
  const stored = { ...record, gloss: "café" };
  const glosses = [
    { ...gloss, gloss: "cafe\u0301" },
    { ...gloss, glossKey: "b", gloss: "cafe" },
  ];
  expect(resolveGlosses(parent, { ...incoming, glosses }, [stored])).toMatchObject({
    glosses: [{ status: "REVIEW", candidateIds: [record.id] }, { status: "NEW" }],
  });
});

it("ignores identical text from another sense or language", () => {
  expect(
    resolveGlosses(parent, incoming, [
      { ...record, senseId: BigInt(99) },
      { ...record, languageCode: "fr" },
    ]),
  ).toMatchObject({ glosses: [{ status: "NEW" }] });
});

it("keeps alternative translations separate and never splits supplied phrases", () => {
  const glosses = ["seek", "to look for", "to seek, to request"].map((text, index) => ({
    ...gloss,
    glossKey: String(index),
    gloss: text,
  }));
  expect(resolveGlosses(parent, { ...incoming, glosses }, [record])).toMatchObject({
    glosses: glosses.map((item) => ({ glossKey: item.glossKey, status: "NEW" })),
  });
});

it("returns all review candidates in ID order with priority for an exact record", () => {
  const variants = [
    { ...record, gloss: "To seek" },
    { ...record, id: BigInt(5), gloss: "to seek!" },
  ];
  expect(resolveGlosses(parent, incoming, variants)).toMatchObject({
    glosses: [{ status: "REVIEW", candidateIds: [BigInt(5), record.id] }],
  });
  const exact = { ...record, id: BigInt(40) };
  expect(resolveGlosses(parent, incoming, [...variants, exact])).toMatchObject({
    glosses: [{ status: "MATCHED", glossId: exact.id }],
  });
});

it("blocks unresolved senses and legacy or undetermined languages", () => {
  expect(resolveGlosses({ status: "NEW" }, incoming, [record])).toEqual({
    status: "BLOCKED",
    reason: "UNRESOLVED_SENSE",
  });
  expect(
    resolveGlosses(
      parent,
      { senseKey: "s", gloss: "to seek", sourceReference: "row" },
      [record],
    ),
  ).toEqual({ status: "BLOCKED", reason: "LEGACY_GLOSS" });
  expect(
    resolveGlosses(
      parent,
      { ...incoming, glosses: [{ ...gloss, languageCode: "und" }] },
      [record],
    ),
  ).toMatchObject({
    glosses: [{ status: "BLOCKED", reason: "UNDETERMINED_LANGUAGE" }],
  });
});

it("allows a reviewed sense identity to have no translations yet", () => {
  expect(resolveGlosses(parent, { ...incoming, glosses: [] }, [record])).toMatchObject({
    glosses: [],
  });
});
