import { timingSafeEqual } from "node:crypto";

export const developmentPeople = {
  parent: BigInt(-1501),
  student: BigInt(-1502),
};

export type DevelopmentRole = keyof typeof developmentPeople;

// Never fall back to the application's database. The local prototype uses
// a dedicated restricted login on an explicitly selected test database.
export function developmentTarget(value: string | undefined) {
  if (!value || process.env.NODE_ENV === "production") throw new Error("Development practice disabled");
  const url = new URL(value);
  if (url.protocol !== "postgresql:" || url.hostname !== "127.0.0.1" ||
      url.username !== "latin_test" || !url.password || !url.port ||
      !/^\/[a-z0-9_]+_test$/.test(url.pathname) || url.search || url.hash) {
    throw new Error("Expected a loopback PostgreSQL test URL for latin_test");
  }
  return url.href;
}

export function developmentRole(authorization: string | null): DevelopmentRole | null {
  const parent = process.env.PRACTICE_PARENT_TOKEN;
  const student = process.env.PRACTICE_STUDENT_TOKEN;
  const valid = /^[a-f0-9]{64}$/;
  if (process.env.NODE_ENV === "production" || !parent || !student || parent === student ||
      !valid.test(parent) || !valid.test(student)) return null;
  const token = authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) return null;
  if (timingSafeEqual(Buffer.from(token), Buffer.from(parent))) return "parent";
  if (timingSafeEqual(Buffer.from(token), Buffer.from(student))) return "student";
  return null;
}
