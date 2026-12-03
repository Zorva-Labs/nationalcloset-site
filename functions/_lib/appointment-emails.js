// Shared consultation/measure confirmation email — used both when an admin
// books an appointment (appointments POST) and when they resend it later
// (appointments/[id] POST { action: "send_confirmation" }).
import { sendEmail, brandedEmail, escapeHtml, makeMessageId } from "./email.js";
import { buildIcs } from "./ical.js";
import { fmtPretty } from "./dates.js";
import { logOutboundEmail } from "./email-log.js";

const SITE_URL = "https://nationalclosetco.com";

// Which appointment types get a client-facing confirmation.
export function isClientVisit(type) {
  return ["consultation", "measure"].includes((type || "consultation").toLowerCase());
}

// Which types can be confirmed to the customer by hand (the client's Schedule
// tab): anything with a customer on it. Time off and unavailable blocks never.
export function canConfirmToClient(type) {
  return !["vacation", "unavailable"].includes((type || "consultation").toLowerCase());
}

// Build + send + log the confirmation. `appt` needs: id, type, start_at, end_at,
// name, email, site_address, rooms, notes, cancel_token. Returns the sendEmail
// result ({ status } on success, { skipped|error } on failure).
// A consultation (or an old measure) gets the design-visit wording below; every
// other customer event gets renderOtherConfirmation. `rescheduled` words it as
// a new time rather than a first booking.
export async function sendAppointmentConfirmation(env, appt, { leadId = null, contactId = null, rescheduled = false } = {}) {
  if (!appt || !appt.email) return { skipped: true, reason: "no_email" };
  if (!isClientVisit(appt.type)) return sendOtherConfirmation(env, appt, { leadId, contactId, rescheduled });
  const isMeasure = (appt.type || "consultation").toLowerCase() === "measure";
  const visitLabel = isMeasure ? "measure & design visit" : "in-home consultation";
  const when = fmtPretty(appt.start_at);
  const address = appt.site_address || null;
  const first = (appt.name || "there").split(" ")[0];
  const cancelUrl = `${SITE_URL}/book/?cancel=${appt.cancel_token || ""}`;
  const subject = rescheduled ? `New time for your ${visitLabel} — ${when}` : `Your ${visitLabel} is confirmed — ${when}`;

  const html = brandedEmail({
    title: rescheduled ? "Your new time is set." : "You're confirmed.",
    preheader: `${visitLabel} on ${when}.`,
    body: `
      <p>Hi ${escapeHtml(first)},</p>
      <p>Your free ${escapeHtml(visitLabel)} with National Closet Company ${rescheduled ? "has moved to" : "is booked for"}:</p>
      <p style="font-size:18px;color:#16140F;font-weight:600;margin:14px 0">${escapeHtml(when)}</p>
      ${address ? `<p>We'll come to:<br/><strong>${escapeHtml(address)}</strong></p>` : ""}
      ${appt.rooms ? `<p><strong>Rooms / scope:</strong> ${escapeHtml(appt.rooms)}</p>` : ""}
      ${appt.notes ? `<p><strong>Notes:</strong> ${escapeHtml(appt.notes)}</p>` : ""}
      <p>We'll take measurements, design a 3D version of the space, and leave you with a quote — no obligation.</p>
      <p>If anything changes, you can <a href="${cancelUrl}">reschedule or cancel here</a>, or call/text us at <a href="tel:+16154883575">615-488-3575</a>.</p>
      <p style="margin-top:24px">Looking forward to meeting you,<br/>— National Closet Company</p>`,
  });
  const text = `Your ${visitLabel} ${rescheduled ? "has moved to" : "is confirmed for"} ${when}.\n\n` +
    (address ? `We'll come to:\n${address}\n\n` : "") +
    (appt.rooms ? `Rooms/scope: ${appt.rooms}\n\n` : "") +
    `Reschedule/cancel: ${cancelUrl}\nQuestions: 615-488-3575\n`;
  const ics = buildIcs({
    uid: `appt-${appt.id}@nationalclosetco.com`,
    start: appt.start_at, end: appt.end_at,
    summary: `National Closet Company · ${isMeasure ? "Measure & Design" : "In-Home Consultation"}`,
    description: `Your ${visitLabel} with National Closet Company.\\n\\nQuestions? Call 615-488-3575.\\n\\nReschedule or cancel: ${cancelUrl}`,
    location: address || "Your home",
    organizer: "hello@nationalclosetco.com", organizerName: "National Closet Company",
    url: cancelUrl,
  });
  const messageId = makeMessageId();
  const res = await sendEmail(env, {
    to: appt.name ? `${appt.name} <${appt.email}>` : appt.email,
    subject, html, text, messageId,
    attachments: [{ filename: "ncc-consultation.ics", contentType: "text/calendar; method=REQUEST", content: utf8ToBase64(ics) }],
  });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to: appt.email, subject, html, text, messageId,
    leadId, contactId, templateKind: rescheduled ? "appointment_moved" : "consult_confirm", status: failed ? "failed" : "sent",
    errorCode: failed ? (res?.reason || "send_error") : null, errorMessage: failed ? String(res?.error || "send_failed").slice(0, 240) : null,
  }).catch(() => {});
  return res;
}

const PHONE = "615-488-3575";
const PHONE_HREF = "tel:+16154883575";

// What the customer calls each event, in a sentence.
const OTHER_LABEL = {
  install: "install", installation: "install", repair: "repair visit", service: "service visit",
  service_call: "service visit", follow_up: "follow-up", phone_call: "phone call", meeting: "meeting",
};
function otherLabel(type) {
  return OTHER_LABEL[(type || "").toLowerCase()] || "appointment";
}

// The confirmation for an install, repair, follow-up, phone call or meeting.
// No cancel link: /book is the design visit's page, so a change goes by reply
// or phone, as the reminders for these visits already say.
export function renderOtherConfirmation(appt, { rescheduled = false } = {}) {
  const type = (appt.type || "").toLowerCase();
  const label = otherLabel(type);
  const when = fmtPretty(appt.start_at);
  const first = (appt.name || "there").split(" ")[0];
  const address = appt.site_address || null;
  const isCall = type === "phone_call";
  const subject = rescheduled ? `New time for your ${label} — ${when}` : `Your ${label} is set — ${when}`;
  const opening = isCall
    ? (rescheduled ? "We've moved our call with you to:" : "We'll call you on:")
    : (rescheduled ? `Your ${escapeHtml(label)} with National Closet Company has moved to:` : `Your ${escapeHtml(label)} with National Closet Company is set for:`);
  const where = isCall
    ? (appt.phone ? `<p>We'll call you at <strong>${escapeHtml(appt.phone)}</strong>.</p>` : "")
    : (address ? `<p>${type === "meeting" ? "Where" : "We'll come to"}:<br/><strong>${escapeHtml(address)}</strong></p>` : "");
  const prep = (type === "install" || type === "installation")
    ? `<p>Before the crew arrives, please clear the space and the area around it, and make sure there is a clear way in for us.</p>` : "";
  const html = brandedEmail({
    title: rescheduled ? "Your new time is set." : "You're all set.",
    preheader: `${label} on ${when}.`,
    body: `
      <p>Hi ${escapeHtml(first)},</p>
      <p>${opening}</p>
      <p style="font-size:18px;color:#16140F;font-weight:600;margin:14px 0">${escapeHtml(when)}</p>
      ${where}
      ${appt.rooms && !isCall ? `<p><strong>Rooms / scope:</strong> ${escapeHtml(appt.rooms)}</p>` : ""}
      ${prep}
      <p>If that time no longer works, reply to this email or call/text us at <a href="${PHONE_HREF}">${PHONE}</a>.</p>
      <p style="margin-top:24px">Thank you,<br/>— National Closet Company</p>`,
  });
  const text = `${isCall ? (rescheduled ? "We've moved our call with you to" : "We'll call you on") : `Your ${label} with National Closet Company ${rescheduled ? "has moved to" : "is set for"}`} ${when}.\n\n` +
    (isCall ? (appt.phone ? `We'll call you at ${appt.phone}.\n\n` : "") : (address ? `${type === "meeting" ? "Where" : "We'll come to"}:\n${address}\n\n` : "")) +
    (prep ? `Please clear the space and the area around it before the crew arrives.\n\n` : "") +
    `If that time no longer works, reply to this email or call/text ${PHONE}.\n`;
  return { subject, html, text, label };
}

async function sendOtherConfirmation(env, appt, { leadId, contactId, rescheduled }) {
  const { subject, html, text, label } = renderOtherConfirmation(appt, { rescheduled });
  const isCall = (appt.type || "").toLowerCase() === "phone_call";
  const ics = buildIcs({
    uid: `appt-${appt.id}@nationalclosetco.com`,
    start: appt.start_at, end: appt.end_at || appt.start_at,
    summary: `National Closet Company · ${label.charAt(0).toUpperCase() + label.slice(1)}`,
    description: `Your ${label} with National Closet Company.\\n\\nQuestions? Call ${PHONE}.`,
    location: isCall ? (appt.phone || "") : (appt.site_address || ""),
    organizer: "hello@nationalclosetco.com", organizerName: "National Closet Company",
  });
  const messageId = makeMessageId();
  const res = await sendEmail(env, {
    to: appt.name ? `${appt.name} <${appt.email}>` : appt.email,
    subject, html, text, messageId,
    attachments: [{ filename: "ncc-appointment.ics", contentType: "text/calendar; method=REQUEST", content: utf8ToBase64(ics) }],
  });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to: appt.email, subject, html, text, messageId,
    leadId, contactId, projectId: appt.project_id || null,
    templateKind: rescheduled ? "appointment_moved" : "appointment_confirm", status: failed ? "failed" : "sent",
    errorCode: failed ? (res?.reason || "send_error") : null, errorMessage: failed ? String(res?.error || "send_failed").slice(0, 240) : null,
  }).catch(() => {});
  return res;
}

// The customer's note that a booking is off. Sent only when the person
// cancelling ticks "Email the customer" on the client's Schedule tab.
export function renderCancellation(appt) {
  const type = (appt.type || "consultation").toLowerCase();
  const label = isClientVisit(type) ? (type === "measure" ? "measure & design visit" : "in-home consultation") : otherLabel(type);
  const when = fmtPretty(appt.start_at);
  const first = (appt.name || "there").split(" ")[0];
  const subject = `Your ${label} on ${when} is cancelled`;
  const html = brandedEmail({
    title: "Your appointment is cancelled.",
    preheader: `${label} on ${when} is off the calendar.`,
    body: `
      <p>Hi ${escapeHtml(first)},</p>
      <p>Your ${escapeHtml(label)} with National Closet Company on <strong>${escapeHtml(when)}</strong> is cancelled and off our calendar.</p>
      <p>If you would like a new time, reply to this email or call/text us at <a href="${PHONE_HREF}">${PHONE}</a>.</p>
      <p style="margin-top:24px">Thank you,<br/>— National Closet Company</p>`,
  });
  const text = `Your ${label} with National Closet Company on ${when} is cancelled and off our calendar.\n\n` +
    `If you would like a new time, reply to this email or call/text ${PHONE}.\n`;
  return { subject, html, text };
}

export async function sendAppointmentCancellation(env, appt, { leadId = null, contactId = null } = {}) {
  if (!appt || !appt.email) return { skipped: true, reason: "no_email" };
  const { subject, html, text } = renderCancellation(appt);
  const messageId = makeMessageId();
  const res = await sendEmail(env, { to: appt.name ? `${appt.name} <${appt.email}>` : appt.email, subject, html, text, messageId });
  const failed = res?.skipped || res?.error || (res?.status && res.status >= 400);
  await logOutboundEmail(env, {
    to: appt.email, subject, html, text, messageId,
    leadId, contactId, projectId: appt.project_id || null,
    templateKind: "appointment_cancelled", status: failed ? "failed" : "sent",
    errorCode: failed ? (res?.reason || "send_error") : null, errorMessage: failed ? String(res?.error || "send_failed").slice(0, 240) : null,
  }).catch(() => {});
  return res;
}

// UTF-8-safe base64 for the iCal attachment (btoa() only handles Latin1).
function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
