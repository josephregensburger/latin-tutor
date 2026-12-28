import { handlePractice } from "../handler";

// Parent review has no mutation handlers and uses a read-only transaction.
export function GET(request: Request) {
  return handlePractice(request, true);
}
