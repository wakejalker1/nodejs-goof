#!/usr/bin/env node
/**
 * beforeShellExecution — fail-closed deny list for Cursor cloud/local agents.
 *
 * Cursor posts a JSON payload on stdin (command / cmd). We print
 * { permission: "allow" | "deny" } on stdout. Exit 0 either way: deny is
 * the JSON, not the exit code. hooks.json sets failClosed so a crash denies.
 *
 * This lives in the patient repo, not Sentinel. Same file is on php-goof.
 */

const DENY = [
  /\brm\s+(-[a-zA-Z]*f[a-zA-Z]*\s+)?--no-preserve-root\b/i,
  /\brm\s+-[a-zA-Z]*r[a-zA-Z]*f\b/i,
  /\bmkfs\b/i,
  /\bdd\s+if=/i,
  /\bcurl\b.*\|\s*(sh|bash|zsh)\b/i,
  /\bwget\b.*\|\s*(sh|bash|zsh)\b/i,
  /\bshutdown\b/i,
  /\breboot\b/i,
];

let raw = "";
process.stdin.on("data", (chunk) => {
  raw += chunk;
});
process.stdin.on("end", () => {
  const payload = safeJson(raw);
  const command = String(payload.command ?? payload.cmd ?? "");
  const denied = DENY.find((pattern) => pattern.test(command));
  if (denied) {
    process.stdout.write(
      JSON.stringify({
        permission: "deny",
        user_message: "Sentinel policy blocked a destructive shell command.",
        agent_message:
          "That shell command is blocked by project hooks (destructive or pipe-to-shell). Use a narrower, reversible command.",
      }),
    );
    process.exit(0);
  }
  process.stdout.write(JSON.stringify({ permission: "allow" }));
  process.exit(0);
});

function safeJson(text) {
  try {
    return JSON.parse(text || "{}");
  } catch {
    return {};
  }
}
