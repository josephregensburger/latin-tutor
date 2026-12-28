export function databaseUrl(): string {
  const { DATABASE_URL, DATABASE_USERNAME, DATABASE_PASSWORD } = process.env;
  // Prisma 8 qualifies tables using the namespace in the emitted contract.
  const namespace = DATABASE_URL
    ? new URL(DATABASE_URL).searchParams.get("schema")
    : process.env.DATABASE_SCHEMA_NAME;
  if (namespace && namespace !== "public") {
    throw new Error("The Prisma 8 contract requires the public schema.");
  }
  if (DATABASE_URL) return DATABASE_URL;
  if (!DATABASE_USERNAME || !DATABASE_PASSWORD) {
    throw new Error("DATABASE_USERNAME and DATABASE_PASSWORD are required.");
  }

  const host = process.env.DATABASE_HOST || "localhost";
  const port = process.env.DATABASE_PORT || "55432";
  const name = process.env.DATABASE_DATABASE_NAME || "latin_tutor";
  const user = encodeURIComponent(DATABASE_USERNAME);
  const password = encodeURIComponent(DATABASE_PASSWORD);
  return `postgresql://${user}:${password}@${host}:${port}/${encodeURIComponent(name)}?schema=public`;
}
