import { spawn } from "child_process";

const VALID_MODES = new Set(["dev", "start"]);
const SERVICES = [
  "apps/auth-service",
  "apps/product-service",
  "apps/loyalty-service",
  "apps/admin-service",
  "apps/api-gateway",
];

const mode = process.argv[2];
if (!VALID_MODES.has(mode)) {
  console.error("Usage: node scripts/run-services.mjs <dev|start>");
  process.exit(1);
}

const children = SERVICES.map((workspace) =>
  spawn(`npm --workspace ${workspace} run ${mode}`, {
    stdio: "inherit",
    shell: true,
  })
);

let shuttingDown = false;
const stopAll = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  setTimeout(() => process.exit(0), 1000).unref();
};

process.on("SIGINT", () => stopAll("SIGINT"));
process.on("SIGTERM", () => stopAll("SIGTERM"));

for (const child of children) {
  child.on("exit", (code) => {
    if (!shuttingDown && code && code !== 0) {
      stopAll("SIGTERM");
      process.exitCode = code;
    }
  });
}
