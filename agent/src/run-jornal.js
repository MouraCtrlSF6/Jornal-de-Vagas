import { Agent } from "./codex/agent.js";
import { cleanupPdfs, recordDelivery } from "./digest/digest-client.js";
import { sendEmail } from "./email/email-service.js";

export async function runJournal(config, dependencies = {}) {
  const agent = dependencies.agent ?? new Agent();
  const send = dependencies.sendEmail ?? sendEmail;
  const record = dependencies.recordDelivery ?? recordDelivery;
  const cleanup = dependencies.cleanupPdfs ?? cleanupPdfs;

  const { threadId, delivery, usage } = await agent.evaluateJobs();

  if (delivery.to !== config.email.to) {
    throw new Error(
      "O destinatário do jornal difere do destinatário configurado."
    );
  }

  const receipt = await send({
    ...config.email,
    to: delivery.to,
    subject: delivery.subject,
    html: delivery.html
  });

  if (typeof receipt?.messageId !== "string" || !receipt.messageId.trim()) {
    throw new Error(
      "O serviço de email não confirmou o envio com um ID válido."
    );
  }

  const messageId = receipt.messageId;
  const sentAt = new Date().toISOString();

  await record({
    projectRoot: config.projectRoot,
    delivery,
    messageId,
    sentAt
  });

  await cleanup({
    projectRoot: config.projectRoot,
    collectionReport: delivery.collection_report,
    messageId
  });

  return {
    status: "sent",
    threadId,
    collectionReport: delivery.collection_report,
    jobsSent: delivery.jobs.length,
    messageId,
    sentAt,
    usage
  };
}
