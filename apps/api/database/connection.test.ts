import { beforeEach, expect, it, vi } from "vitest";
import { databaseUrl } from "./connection";

beforeEach(() => {
  vi.stubEnv("DATABASE_URL", undefined);
  vi.stubEnv("DATABASE_USERNAME", "fixture@role");
  vi.stubEnv("DATABASE_PASSWORD", "fixture:/?#%&");
  vi.stubEnv("DATABASE_SCHEMA_NAME", "public");
});

it.each(["DATABASE_USERNAME", "DATABASE_PASSWORD"])("requires %s", (key) => {
  vi.stubEnv(key, "");
  expect(databaseUrl).toThrow("DATABASE_USERNAME and DATABASE_PASSWORD are required");
});

it("encodes credentials without changing the Docker endpoint", () => {
  vi.stubEnv("DATABASE_HOST", "database");
  vi.stubEnv("DATABASE_PORT", "5432");
  const url = new URL(databaseUrl());
  expect(url.host).toBe("database:5432");
  expect(decodeURIComponent(url.username)).toBe("fixture@role");
  expect(decodeURIComponent(url.password)).toBe("fixture:/?#%&");
});

it("keeps explicit test URLs independent of development credentials", () => {
  vi.stubEnv("DATABASE_PASSWORD", undefined);
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/example_test");
  expect(databaseUrl()).toBe("postgresql://localhost/example_test");
});
