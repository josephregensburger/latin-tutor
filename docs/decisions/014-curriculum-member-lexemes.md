# 014 · Multiple lexemes at one curriculum position

Parent approved the relationship on December 28, 2026. The packet prints *praeter* once and identifies two parts of speech. Keep one source position and one classification per lexeme. Duplicating the list position changes the printed order and counts. Combining classifications on one lexeme would obscure which sense governs a case.

## Storage

CurriculumListMember owns the ordinal and original text. CurriculumListMemberLexeme links one or more distinct same-language lexemes at that position. A sense selection must reference both the link and a sense of its lexeme. Existing gloss constraints still require the exact list position and selected sense.

The existing member column lexeme_id becomes anchorLexemeId in Prisma. It identifies one required link, with no preference for instruction, sampling or grading. A deferred composite foreign key enforces the minimum of one at commit. The migration backfills every previous link, including members without selections, before switching the sense foreign key. PostgreSQL deferral is native migration SQL. Preserve it when changing this constraint.

Insert the member, all links including the required one, then selections in one transaction. When removing the required link from a retained member, point it to a remaining link in the same transaction. Remove dependent gloss and sense selections before their links. Read the full link set even for a single reading.

## Compatibility

Import v3 uses the v2 entry format. Each member carries ordinal, optional sourceText and a nonempty lexemes array. Each link supplies lexemeKey, senseKeys and glossSelections. Resolve these keys within the linked entry. Reject repeated lexeme keys at the same position. During persistence, report different source keys resolving to the same local lexeme at one position for review. V1 and v2 validation retain their single-link shapes.

The [reader](../design/curriculum-reader.md) returns the full set in v2. Upgrade readers and writers with the migration. Older readers cannot represent multiple links. Before upgrading persistent storage, back it up and test restoration. Roll back with the matching backup and code revision. Do not discard extra links to downgrade.
