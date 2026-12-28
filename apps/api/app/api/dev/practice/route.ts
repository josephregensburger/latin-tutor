import { handlePractice } from "./handler";

export function GET(request: Request) {
  return handlePractice(request, false);
}

export function POST(request: Request) {
  return handlePractice(request, false);
}
