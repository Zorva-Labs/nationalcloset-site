// The branded "thanks for reaching out" email a new lead gets, logged to the
// CRM so the lead's timeline shows the conversation from the first touch.
// Shared by /api/contact (when the form carries an email) and by
// /api/contact-address (when the email arrives in the optional second step).
import { sendEmail, brandedEmail, escapeHtml, makeMessageId } from "./email.js";
import { logOutboundEmail } from "./email-log.js";

export async function sendLeadAck(env, { name, email, interest, leadId = null, contactId = null, design = false }) {
  if (!email) return { skipped: true, reason: "no_email" };
  const first = (name || "there").trim().split(/\s+/)[0] || "there";
  const about = interest ? ` about your ${String(interest).toLowerCase()}` : "";
  // Sent from the 3D design studio: say the drawing arrived.
  const drawing = design ? "Your 3D design came through too. It is saved with your request, so your designer can open it before you talk." : "";
  const subject = `Thanks for reaching out to National Closet Company, ${first}`;
  const html = brandedEmail({
    title: "Thanks for reaching out!",
    preheader: "A designer will text or call within one business day to set up your free design visit.",
    body: `
      <p>Hi ${escapeHtml(first)},</p>
      <p>Thank you for contacting National Closet Company${escapeHtml(about)}. We've received your request, and a member of our family-owned team will text or call within one business day to set up your free in-home design.</p>
      ${drawing ? `<p>${drawing}</p>` : ""}
      <p>If you'd like to talk sooner, just call or text us at <strong>615-488-3575</strong>.</p>
      <p>We look forward to helping you build a beautiful custom space at a price that makes sense.</p>
      <p>Warmly,<br>Michael Blair<br>National Closet Company</p>`,
    signature: false,
  });
  const text =
`Hi ${first},

Thank you for contacting National Closet Company${about}. We've received your request, and a member of our family-owned team will text or call within one business day to set up your free in-home design.
${drawing ? `\n${drawing}\n` : ""}
If you'd like to talk sooner, just call or text us at 615-488-3575.

Warmly,
Michael Blair
National Closet Company
`;
  const messageId = makeMessageId();
  const to = name ? `${name} <${email}>` : email;
  const res = await sendEmail(env, { to, subject, html, text, messageId });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to, subject, html, text, messageId,
    leadId, contactId, templateKind: "lead_ack", status: failed ? "failed" : "sent",
  }).catch(() => {});
  return res;
}
