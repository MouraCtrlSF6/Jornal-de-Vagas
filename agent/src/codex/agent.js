import { Codex } from "@openai/codex-sdk";
import Ajv from "ajv/dist/2020.js";
import { readFile } from "node:fs/promises";
import { loadInstructions } from "./instructions.js";
import { PathResolver } from "./utils/path-resolver.js";

export class Agent {
  #_codex;

  constructor({ codex, apiKey }) {
    this.#_codex =
      codex ??
      new Codex({
        apiKey,
        codexPathOverride: PathResolver.codexPath(),
        config: {
          forced_login_method: "api"
        }
      });
  }

  startThread(workingDirectory) {
    return this.#_codex.startThread({
      sandboxMode: "workspace-write",
      networkAccessEnabled: true,
      approvalPolicy: "never",
      webSearchMode: "disabled",
      model: "gpt-6-luna",
      modelReasoningEffort: "medium",
      workingDirectory,
      // The runtime image does not contain Git history.
      skipGitRepoCheck: true
    });
  }

  runThread(instructions, thread, options = {}) {
    console.log("[INFO]: Enviando instruções ao agente.\n");

    return thread.run(instructions, options);
  }

  async evaluateJobs({ collectionReport, signal }) {
    const schemaUrl = new URL("./assessment.schema.json", import.meta.url);

    const [instructions, schemaText] = await Promise.all([
      loadInstructions(collectionReport),
      readFile(schemaUrl, "utf8")
    ]);

    const outputSchema = JSON.parse(schemaText);
    const validate = new Ajv().compile(outputSchema);
    const thread = this.startThread(PathResolver.projectRoot());

    let result;

    try {
      result = await this.runThread(instructions, thread, {
        outputSchema,
        signal
      });
    } catch (cause) {
      throw new Error("Falha na execução do agente Codex.", { cause });
    }

    let assessment;

    try {
      assessment = JSON.parse(result.finalResponse);
    } catch (cause) {
      throw new Error("O agente não retornou um resultado JSON válido.", {
        cause
      });
    }

    if (!validate(assessment)) {
      throw new Error(
        "A resposta do agente não corresponde ao schema esperado."
      );
    }

    if (assessment.status === "failed") {
      if (assessment.delivery !== null || !assessment.error?.trim()) {
        throw new Error("A resposta de falha do agente é inconsistente.");
      }
      throw new Error(assessment.error);
    }

    if (!assessment.delivery || assessment.error !== null) {
      throw new Error(
        "O resultado do agente não contém um delivery preparado consistente."
      );
    }

    return {
      threadId: thread.id,
      delivery: assessment.delivery,
      usage: result.usage
    };
  }
}
