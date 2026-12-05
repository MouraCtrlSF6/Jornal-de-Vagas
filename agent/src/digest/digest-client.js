import { spawn } from "node:child_process";
import path from "node:path";

function execute(command, payload, projectRoot) {
  return new Promise((resolve, reject) => {
    const executable = process.platform === "win32" ? "python" : "python3";

    const script = path.join(projectRoot, "agent/src/digest/job_digest.py");

    const child = spawn(executable, [script, command], {
      cwd: projectRoot,
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, PYTHONUTF8: "1" }
    });

    let stdout = "";

    let stderr = "";

    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });

    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("error", reject);

    child.stdin.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(
            `Falha no utilitário ${command}: ${stderr.trim() || `código ${code}`}`
          )
        );
      }

      try {
        resolve(JSON.parse(stdout));
      } catch (cause) {
        reject(
          new Error(`Resposta JSON inválida do utilitário ${command}.`, {
            cause
          })
        );
      }
    });

    child.stdin.end(JSON.stringify(payload));
  });
}

export function recordDelivery({ projectRoot, delivery, messageId, sentAt }) {
  return execute(
    "record",
    { delivery, message_id: messageId, sent_at: sentAt },
    projectRoot
  );
}

export function cleanupPdfs({ projectRoot, collectionReport, messageId }) {
  return execute(
    "cleanup",
    { collection_report: collectionReport, message_id: messageId },
    projectRoot
  );
}
