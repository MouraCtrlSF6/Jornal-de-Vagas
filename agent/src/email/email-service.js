import { Resend } from "resend";

export async function sendEmail(
  { apiKey, from, to, subject, html },
  client = new Resend(apiKey)
) {
  const { data, error } = await client.emails.send({
    from,
    to,
    subject,
    html
  });

  if (error) {
    throw new Error(`Falha no envio do email: ${error.message}`);
  }

  if (typeof data?.id !== "string" || !data.id.trim()) {
    throw new Error("O provedor de email não retornou um ID válido.");
  }

  return { messageId: data.id };
}
