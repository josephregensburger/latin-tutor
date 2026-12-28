import { z } from "zod";
import { textField } from "../latin/lexical.ts";

export const reviewStatus = z.enum(["PENDING", "APPROVED", "REJECTED"]);

export const attestation = z.strictObject({
  sourceDocumentId: z.bigint().nullable(),
  sourceReference: textField,
});
