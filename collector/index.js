import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { run } from "./src/run.js";

export { run } from "./src/run.js";

export async function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    options: {
      companies: { type: "string" },
      "no-pdf": { type: "boolean", default: false },
      output: { type: "string" },
      reports: { type: "string" },
      timeout: { type: "string" },
      "max-pages": { type: "string" },
      channel: { type: "string" }
    }
  });
  for (const key of ["timeout", "max-pages"]) {
    if (values[key] && (!/^\d+$/.test(values[key]) || Number(values[key]) < 1))
      throw new Error(`${key} deve ser um inteiro positivo`);
  }
  const result = await run({
    companyIds: values.companies?.split(","),
    pdfs: !values["no-pdf"],
    outputDirectory: values.output,
    reportDirectory: values.reports,
    channel: values.channel,
    ...(values.timeout ? { timeout: Number(values.timeout) } : {}),
    ...(values["max-pages"] ? { maxPages: Number(values["max-pages"]) } : {})
  });
  console.log(`Resultado: ${result.status}. ${result.reportPath}`);
  process.exitCode = result.status === "completed" ? 0 : 1;
  return result;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
