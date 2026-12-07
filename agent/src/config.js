import { loadEnvFile } from "node:process";
import { PathResolver } from "./codex/utils/path-resolver.js";

function required(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`A variável de ambiente ${name} precisa ser configurada.`);
  }

  return value;
}

export function loadConfig() {
  try {
    loadEnvFile(new URL("../.env", import.meta.url));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  return {
    projectRoot: PathResolver.projectRoot(),
    agent: {
      openAiApiKey: required("OPENAI_API_KEY")
    },
    email: {
      resendApiKey: required("RESEND_API_KEY"),
      from: required("EMAIL_FROM"),
      to: "lucassiyahoo.com.br@gmail.com"
    }
  };
}
