import type { PrincipalPart, PrincipalPartRole } from "./principal-part.ts";

export interface PrincipalPartReader {
  findPartsByLexeme(lexemeId: bigint): Promise<readonly PrincipalPart[]>;
  findPartByRole(lexemeId: bigint, roleId: bigint): Promise<PrincipalPart | null>;
  findPartByOrdinal(lexemeId: bigint, ordinal: number): Promise<PrincipalPart | null>;
  findRoleById(roleId: bigint): Promise<PrincipalPartRole | null>;
  findRolesByPartOfSpeech(partOfSpeech: string): Promise<readonly PrincipalPartRole[]>;
}
