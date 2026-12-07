import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { Agent } from "../src/codex/agent.js";
import { PathResolver } from "../src/codex/utils/path-resolver.js";

const delivery = {
  collection_report: "/project/collector/results/current.json",
  to: "lucassiyahoo.com.br@gmail.com",
  subject: "Jornal de Vagas",
  html: "<p>Consulta incompleta: empresa com falha.</p>",
  started_at: "2026-12-04T08:00:00-03:00",
  jobs: []
};

function fixture(
  response,
  run = async () => ({
    finalResponse: JSON.stringify(response),
    usage: { input_tokens: 10 }
  })
) {
  const calls = {};
  const thread = {
    id: "thread-fixture",
    run: async (instructions, options) => {
      calls.instructions = instructions;
      calls.options = options;
      return run();
    }
  };
  const agent = new Agent({
    codex: {
      startThread: (options) => {
        calls.threadOptions = options;
        return thread;
      }
    },
    apiKey: "fixture"
  });
  return { agent, calls };
}

test("evaluates partial collection with the approved options and returns the prepared delivery", async () => {
  const { agent, calls } = fixture({
    status: "prepared",
    delivery,
    error: null
  });
  const signal = new AbortController().signal;
  const result = await agent.evaluateJobs({
    collectionReport: delivery.collection_report,
    signal
  });
  assert.deepEqual(result, {
    threadId: "thread-fixture",
    delivery,
    usage: { input_tokens: 10 }
  });
  assert.equal(calls.threadOptions.model, "gpt-6-luna");
  assert.equal(calls.threadOptions.modelReasoningEffort, "medium");
  assert.equal(calls.threadOptions.approvalPolicy, "never");
  assert.equal(calls.options.signal, signal);
  assert.equal(calls.options.outputSchema.properties.status.type, "string");
  assert.ok(
    calls.instructions.includes(
      `collection_report=${JSON.stringify(delivery.collection_report)}`
    )
  );
  assert.match(calls.instructions, /Não execute nem reinicie o coletor/);
  assert.match(calls.instructions, /Não envie email/);
  assert.equal(
    path.resolve(PathResolver.projectRoot()),
    path.resolve(import.meta.dirname, "../..")
  );
});

test("rejects malformed JSON and schema violations before returning a delivery", async () => {
  const malformed = fixture(null, async () => ({
    finalResponse: "not JSON"
  })).agent;
  await assert.rejects(
    malformed.evaluateJobs({ collectionReport: delivery.collection_report }),
    /JSON válido/
  );
  for (const response of [
    {
      status: "prepared",
      delivery: { ...delivery, to: "another@example.com" },
      error: null
    },
    { status: "prepared", delivery: { ...delivery, jobs: [{}] }, error: null },
    { status: "prepared", delivery, error: null, extra: true }
  ])
    await assert.rejects(
      fixture(response).agent.evaluateJobs({
        collectionReport: delivery.collection_report
      }),
      /schema/
    );
});

test("rejects inconsistent success and failure results", async () => {
  for (const response of [
    { status: "prepared", delivery: null, error: null },
    { status: "prepared", delivery, error: "unexpected" },
    { status: "failed", delivery, error: "failure" },
    { status: "failed", delivery: null, error: "" }
  ])
    await assert.rejects(
      fixture(response).agent.evaluateJobs({
        collectionReport: delivery.collection_report
      }),
      /consistente/
    );
  await assert.rejects(
    fixture({
      status: "failed",
      delivery: null,
      error: "Coleta sem relatório final"
    }).agent.evaluateJobs({ collectionReport: delivery.collection_report }),
    /sem relatório/
  );
});

test("preserves the SDK failure cause", async () => {
  const cause = new Error("SDK unavailable");
  const { agent } = fixture(null, async () => {
    throw cause;
  });
  await assert.rejects(
    agent.evaluateJobs({ collectionReport: delivery.collection_report }),
    (error) => error.cause === cause
  );
});
