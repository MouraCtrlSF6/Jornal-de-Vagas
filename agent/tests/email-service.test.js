import assert from "node:assert/strict";
import { test } from "node:test";
import { sendEmail } from "../src/email/email-service.js";

const payload = {
  resendApiKey: "fixture",
  from: "sender@example.com",
  to: "recipient@example.com",
  subject: "Jornal",
  html: "<p>Conteúdo</p>"
};

test("sends the prepared HTML and returns the provider receipt", async () => {
  const client = {
    emails: {
      send: async (input) => {
        assert.deepEqual(input, {
          from: payload.from,
          to: payload.to,
          subject: payload.subject,
          html: payload.html
        });
        return { data: { id: "resend-123" }, error: null };
      }
    }
  };
  assert.deepEqual(await sendEmail(payload, client), {
    messageId: "resend-123"
  });
});

test("provider errors and missing receipts fail without retrying", async () => {
  for (const response of [
    { data: null, error: { message: "Denied" } },
    { data: {}, error: null }
  ]) {
    let attempts = 0;
    const client = {
      emails: {
        send: async () => {
          attempts++;
          return response;
        }
      }
    };
    await assert.rejects(sendEmail(payload, client));
    assert.equal(attempts, 1);
  }
});
