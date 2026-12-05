import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";

const spawnCollectorProcess = (projectRoot, spawnProcess) => {
  return spawnProcess("npm", ["start", "--prefix", "collector"], {
    cwd: projectRoot,
    stdio: ["ignore", "pipe", "pipe"],
    shell: process.platform === "win32"
  });
};

const runCollection = async (projectRoot, dependencies) => {
  return new Promise((resolve, reject) => {
    const child = spawnCollectorProcess(projectRoot, dependencies.spawnProcess ?? spawn);

    const stdout = dependencies.stdout ?? process.stdout;
    const stderr = dependencies.stderr ?? process.stderr;

    let lastLine = "";

    const lines = createInterface({
      input: child.stdout,
      crlfDelay: Infinity
    });

    lines.on("line", (line) => {
      if (line.trim()) {
        lastLine = line;
      }
    });

    child.stdout.pipe(stdout, { end: false });

    child.stderr.pipe(stderr, { end: false });

    child.once("error", (cause) => {
      reject(new Error("Não foi possível iniciar o coletor.", { cause }));
    });

    child.once("close", (code, signal) => {
      resolve({ code, signal, lastLine });
    });

    console.log("[INFO]: Coletor começou a trabalhar.\n");
  });
};

export async function orchestrateCollection(projectRoot, dependencies = {}) {
  const { code, signal, lastLine } = await runCollection(projectRoot, dependencies);

  console.log("[INFO]: Coletor finalizou a coleta.\n");

  if (signal || (code !== 0 && code !== 1)) {
    throw new Error(
      `O coletor encerrou sem resultado utilizável: ${signal || `código ${code}`}.`
    );
  }

  const result = /^Resultado: (completed|incomplete)\. (.+)$/.exec(lastLine);

  if (!result) {
    throw new Error(
      "O coletor encerrou sem a linha final Resultado: STATUS. CAMINHO."
    );
  }

  const [, status, reportPath] = result;

  if ((status === "completed" ? 0 : 1) !== code) {
    throw new Error("O status final do coletor difere do código de saída.");
  }

  const collectionReport = path.resolve(projectRoot, reportPath);

  let report;

  try {
    report = JSON.parse(await readFile(collectionReport, "utf8"));
  } catch (cause) {
    throw new Error(
      "O relatório final do coletor está ausente ou não é um JSON válido.",
      { cause }
    );
  }

  if (typeof report?.finishedAt !== "string" || !report.finishedAt.trim()) {
    throw new Error("O relatório do coletor não contém finishedAt.");
  }

  if (report.status !== status) {
    throw new Error(
      "O status do relatório difere do resultado final do coletor."
    );
  }

  return collectionReport;
}
