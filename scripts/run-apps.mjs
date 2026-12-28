import { spawn } from "node:child_process";
import process from "node:process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const [mode, ...webArgs] = process.argv.slice(2);
const api = spawn(
  process.execPath,
  [
    "--env-file-if-exists=.env",
    "--env-file-if-exists=.env.local",
    next,
    mode,
    "apps/api",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3001",
  ],
  { stdio: "inherit" },
);
const webEnvironment = { ...process.env };
for (const key of Object.keys(webEnvironment)) {
  if (/^(INGESTION_|DATABASE_|PRACTICE_|TEST_DATABASE_|M15_DISPOSABLE_)/.test(key)) {
    delete webEnvironment[key];
  }
}
const web = spawn(
  process.execPath,
  [next, mode, "apps/web", "--hostname", "127.0.0.1", ...webArgs],
  { stdio: "inherit", env: webEnvironment },
);
const stop = () => {
  api.kill();
  web.kill();
};
for (const child of [api, web]) {
  child.once("exit", (code) => {
    process.exitCode ||= code ?? 0;
    stop();
  });
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
