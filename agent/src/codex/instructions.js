import { readFile } from "node:fs/promises";
import { PathResolver } from "./utils/path-resolver.js";

export async function loadInstructions(collectionReport) {
  if (typeof collectionReport !== "string" || !collectionReport.trim()) {
    throw new Error(
      "O caminho do relatório final da coleta precisa ser informado."
    );
  }

  const instructions = await readFile(
    new URL("./prompts/job-search.md", import.meta.url),
    "utf8"
  );

  return [
    "Você executará a etapa do agente no Jornal de Vagas.",
    `A raiz do projeto nesta execução é ${JSON.stringify(PathResolver.projectRoot())}. Resolva os caminhos relativos a essa raiz.`,
    `A aplicação já aguardou o término da coleta e validou seu relatório final. Use exclusivamente collection_report=${JSON.stringify(collectionReport)}. Não execute nem reinicie o coletor.`,
    instructions,
    'Retorne somente o objeto JSON definido pelo schema. Em sucesso, use status="prepared", delivery igual ao objeto real de prepare e error=null. Em falha, use status="failed", delivery=null e error com o motivo observado.',
    "Coleta incompleta com documentos aproveitáveis não impede preparar o jornal, desde que a cobertura real conste no email."
  ].join("\n\n");
}
