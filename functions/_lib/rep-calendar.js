// A team member's own calendar feed (Michael, 2026-11-27, widened 11-28):
// each person subscribes to a link that carries only what they are assigned
// to, with the client's details for each one, and nothing else in the CRM.
//
// The token is `team_members.calendar_token` (migration 0096), made the first
// time someone asks for the link and replaced by `rotateCalendarToken` if it
// leaks. The link stops working the day the person is deactivated.
// The whole-company feed (env.CALENDAR_FEED_TOKEN) is separate and admin-only.
import { genToken } from "./tokens.js";
import { buildAppointmentFeed } from "./ics-feed.js";

const ORIGIN = "https://nationalclosetco.com";
export const feedUrl = (token) => `${ORIGIN}/api/public/calendar/${token}.ics`;

// The member's link, making their token on first ask.
export async function ensureCalendarToken(db, memberId) {
  const m = await db.prepare(`SELECT id, name, active, calendar_token FROM team_members WHERE id=?1`).bind(memberId).first();
  if (!m) return null;
  if (m.calendar_token) return { ...m, url: feedUrl(m.calendar_token) };
  return rotateCalendarToken(db, memberId, m);
}

// A new token: the old link stops working at once.
export async function rotateCalendarToken(db, memberId, row = null) {
  const m = row || await db.prepare(`SELECT id, name, active FROM team_members WHERE id=?1`).bind(memberId).first();
  if (!m) return null;
  const token = genToken(24);
  await db.prepare(`UPDATE team_members SET calendar_token=?1 WHERE id=?2`).bind(token, memberId).run();
  return { ...m, calendar_token: token, url: feedUrl(token) };
}

// The active team member a feed token belongs to, or null.
export async function memberForToken(db, token) {
  if (!token || token.length < 20) return null;
  return db.prepare(`SELECT id, name FROM team_members WHERE calendar_token=?1 AND active=1`)
    .bind(token).first().catch(() => null);
}

// Installs live as projects.install_date, not appointment rows: one all-day
// event per job. memberId limits them to the jobs that person is assigned to.
export async function loadInstalls(db, fromDay, toDay, memberId = null) {
  const mine = memberId ? `AND p.id IN (SELECT entity_id FROM assignments WHERE entity_type='project' AND team_member_id=?3)` : "";
  const stmt = db.prepare(
    `SELECT p.id, p.name AS project_name, p.install_date, p.status, p.updated_at,
            COALESCE(NULLIF(p.site_address, ''),
                     NULLIF(TRIM(COALESCE(c.address_street, '') || ', ' || COALESCE(c.address_city, '') || ' ' || COALESCE(c.address_zip, ''), ', '), '')
            ) AS site_address,
            c.name AS contact_name, c.phone AS contact_phone, c.email AS contact_email
       FROM projects p LEFT JOIN contacts c ON c.id = p.contact_id
      WHERE p.install_date IS NOT NULL AND p.install_date >= ?1 AND p.install_date <= ?2 ${mine}`
  );
  const rows = (await (memberId ? stmt.bind(fromDay, toDay, memberId) : stmt.bind(fromDay, toDay))
    .all().catch(() => ({ results: [] }))).results || [];
  return rows.map((p) => ({
    id: `install-${p.id}`,
    project_id: p.id,
    type: "install",
    all_day: true,
    start_at: p.install_date,          // date-only → an all-day VEVENT
    status: p.status,
    updated_at: p.updated_at,
    name: p.contact_name || p.project_name || "Install",
    phone: p.contact_phone || null,
    email: p.contact_email || null,
    site_address: p.site_address || null,
    notes: p.project_name ? `Project: ${p.project_name}` : null,
  }));
}

// The .ics for one person (Michael, 2026-11-28: "a link for each persons
// calendar that only show what they are assigned to"): every appointment they
// are on (consults, repairs, calls, meetings, their time off) and the install
// day of every job they are on, a year back to five ahead. Each with the
// client's name, phone, email, address, rooms and notes, and what they asked
// for on the lead. Canceled ones are dropped by the feed builder.
export async function buildMemberFeed(db, member) {
  const now = Date.now();
  const from = new Date(now - 365 * 86400e3).toISOString();
  const to = new Date(now + 5 * 365 * 86400e3).toISOString();
  const { results } = await db.prepare(
    `SELECT a.id, a.contact_id, a.project_id, a.lead_id, a.type, a.start_at, a.end_at, a.all_day,
            a.duration_min, a.status, a.name, a.email, a.phone, a.rooms, a.notes, a.updated_at,
            COALESCE(NULLIF(a.site_address, ''),
                     NULLIF(TRIM(COALESCE(c.address_street, '') || ', ' || COALESCE(c.address_city, '') || ' ' || COALESCE(c.address_zip, ''), ', '), '')
            ) AS site_address,
            l.interest AS lead_interest, l.location AS lead_location, l.message AS lead_message
       FROM assignments s
       JOIN appointments a ON a.id = s.entity_id
       LEFT JOIN contacts c ON c.id = a.contact_id
       LEFT JOIN leads l ON l.id = a.lead_id
      WHERE s.entity_type = 'appointment' AND s.team_member_id = ?1
        AND a.start_at >= ?2 AND a.start_at <= ?3
      ORDER BY a.start_at`
  ).bind(member.id, from, to).all();

  const events = (results || []).map((a) => {
    const extra = [
      a.lead_interest ? `Interested in: ${a.lead_interest}` : "",
      a.lead_location && !a.site_address ? `Area: ${a.lead_location}` : "",
      a.lead_message && a.lead_message !== a.notes ? `They wrote: ${a.lead_message}` : "",
    ].filter(Boolean).join("\n");
    return { ...a, notes: [a.notes, extra].filter(Boolean).join("\n") || null };
  });
  const installs = await loadInstalls(db, from.slice(0, 10), to.slice(0, 10), member.id);

  const first = String(member.name || "").split(/\s+/)[0] || "My";
  return buildAppointmentFeed([...events, ...installs], {
    name: `National Closet Company — ${first}'s calendar`,
    desc: `What ${member.name} is assigned to: visits, events and installs, with each client's details`,
  });
}
