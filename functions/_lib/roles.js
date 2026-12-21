// CRM roles (Michael, 2026-10-21). Every login in `admin_users` has one:
//
//   admin     — everything. hello@nationalclosetco.com and the owner's login.
//   sales     — leads, phone calls, clients, jobs, the calendar and scheduling, proposals,
//               contracts and invoices. No expenses/bills, vendors, reports,
//               traffic, inbox, team or template editing, lead import.
//   installer — only the jobs they are assigned to (team_members ↔ the login
//               by email, `assignments` for the job), read-only, no money; the
//               calendar shows only those jobs' installs and visits.
//
// The one gate is `requireAuth` (_lib/auth.js), which every CRM endpoint
// already calls: it asks `canCall()` before the endpoint runs, so a route
// added later is admin-only until it is listed here. The installer's
// per-job scoping is in the endpoints that serve them (`/api/crew/*`,
// `/api/appointments`, `/api/attachments/:id`) through the helpers below.
// The CRM pages hide what a role can't open (crm-app.js), but the server is
// what enforces it.

export const ROLES = ["admin", "sales", "installer"];
export const ROLE_LABEL = { admin: "Admin", sales: "Sales", installer: "Installer" };

export function normalizeRole(r) {
  const s = String(r || "").toLowerCase().trim();
  return ROLES.includes(s) ? s : null;
}

// Path rules: [prefix, methods] — methods "*" for every method, else a list.
// A prefix matches itself and anything under it ("/api/leads" covers
// "/api/leads/12/notes"). `DENY` wins over `ALLOW`.
const RULES = {
  sales: {
    ALLOW: [
      ["/api/leads", "*"],
      ["/api/calls", "*"],            // the phone calls and making a lead from one
      ["/api/contacts", "*"],
      ["/api/projects", "*"],
      ["/api/appointments", "*"],
      ["/api/calendar-feed-url", "*"],
      ["/api/proposals", "*"],
      ["/api/contracts", "*"],
      ["/api/invoices", "*"],
      ["/api/estimates", "*"],
      ["/api/attachments", "*"],
      ["/api/email-messages", "*"],   // a lead's and a job's Messages tab
      ["/api/dashboard", ["GET"]],
      ["/api/search", ["GET"]],
      ["/api/activity", ["GET"]],     // the job's and the lead's history
      ["/api/crew", ["GET"]],         // the install worksheet
      ["/api/team", ["GET"]],         // the assignee pickers
      ["/api/vendors", ["GET"]],      // the job's vendor picker
      ["/api/email-templates", ["GET"]],
      ["/api/document-templates", ["GET"]],
    ],
    DENY: [
      ["/api/leads/import", "*"],
    ],
  },
  installer: {
    ALLOW: [
      ["/api/crew", ["GET"]],
      ["/api/appointments", ["GET"]],
      ["/api/attachments", ["GET"]],
    ],
    DENY: [],
  },
};

function matches(rule, method, path) {
  const [prefix, methods] = rule;
  const hit = path === prefix || path.startsWith(prefix + "/");
  return hit && (methods === "*" || methods.includes(method));
}

// May this role call this endpoint at all? (Scoping to a job is the endpoint's.)
export function canCall(role, method, pathname) {
  if (role === "admin") return true;
  const r = RULES[role];
  if (!r) return false;
  const m = String(method || "GET").toUpperCase();
  const p = String(pathname || "").replace(/\/+$/, "");
  if (r.DENY.some((rule) => matches(rule, m, p))) return false;
  return r.ALLOW.some((rule) => matches(rule, m, p));
}

export const isInstaller = (user) => !!user && user.role === "installer";

// The jobs an installer is on: every project their team member is assigned to.
// A login with no team member (no roster row with its email) has none.
export async function assignedProjectIds(db, user) {
  if (!user || !user.teamMemberId) return [];
  const rows = (await db.prepare(
    `SELECT entity_id FROM assignments WHERE entity_type='project' AND team_member_id=?1`
  ).bind(user.teamMemberId).all().catch(() => ({ results: [] }))).results || [];
  return rows.map((r) => r.entity_id);
}

export async function canSeeProject(db, user, projectId) {
  if (!isInstaller(user)) return true;
  return (await assignedProjectIds(db, user)).includes(Number(projectId));
}

// An installer sees a visit when they are on it, or it belongs to one of their jobs.
export async function canSeeAppointment(db, user, appt) {
  if (!isInstaller(user)) return true;
  if (!appt) return false;
  if (appt.project_id && (await assignedProjectIds(db, user)).includes(Number(appt.project_id))) return true;
  const on = await db.prepare(
    `SELECT 1 FROM assignments WHERE entity_type='appointment' AND entity_id=?1 AND team_member_id=?2`
  ).bind(appt.id, user.teamMemberId || 0).first().catch(() => null);
  return !!on;
}

// ---------------------------------------------------------------------------
// Sales logins see only what they are assigned to (Michael, 2026-12-02: "limit
// them" — a sales rep sees and sends proposals only on their own leads and jobs).
//
// A sales login's book, through its team member (the roster row with its email):
//   - visits: every appointment they are assigned to;
//   - leads:  the leads of those visits, the leads of their jobs, and any lead
//             they are on (`assignments`, 'lead': the Team & vendors dialog, or
//             a lead they added);
//   - jobs:   every project they are assigned to, the projects of their visits,
//             and every project that came from one of their leads;
//   - clients (contacts): the contacts of those leads, jobs and visits.
// Everything under a job (proposals, contracts, invoices, estimates, drawings,
// mail, history) follows the job. A sales login with no roster row sees nothing.
// `requireAuth` checks every record a sales request names (path id, query and
// JSON body ids) through `salesCanReach`; the list endpoints filter with
// `salesScope` + `sqlIn`. Admin and installer are untouched by this.
export const isSales = (user) => !!user && user.role === "sales";

const EMPTY_SCOPE = () => ({ leads: [], projects: [], contacts: [], appointments: [] });

async function ids(db, sql, ...binds) {
  const rows = (await db.prepare(sql).bind(...binds).all().catch(() => ({ results: [] }))).results || [];
  return rows.map((r) => Number(r.id)).filter((n) => Number.isFinite(n) && n > 0);
}

// null = no restriction (admin, installer); otherwise the id lists. Cached on
// the user object for the life of the request.
export async function salesScope(db, user) {
  if (!isSales(user)) return null;
  if (user._scope) return user._scope;
  const t = user.teamMemberId;
  if (!t) return (user._scope = EMPTY_SCOPE());
  const myVisits = await ids(db,
    `SELECT entity_id AS id FROM assignments WHERE entity_type='appointment' AND team_member_id=?1`, t);
  const myJobs = await ids(db,
    `SELECT entity_id AS id FROM assignments WHERE entity_type='project' AND team_member_id=?1`, t);
  const v = sqlIn(myVisits), j = sqlIn(myJobs);
  const leads = new Set(await ids(db,
    `SELECT entity_id AS id FROM assignments WHERE entity_type='lead' AND team_member_id = ?1
     UNION SELECT lead_id AS id FROM appointments WHERE id IN ${v} AND lead_id IS NOT NULL
     UNION SELECT lead_id AS id FROM projects WHERE id IN ${j} AND lead_id IS NOT NULL
     UNION SELECT p.lead_id AS id FROM projects p JOIN appointments a ON a.project_id = p.id
            WHERE a.id IN ${v} AND p.lead_id IS NOT NULL`, t));
  const l = sqlIn([...leads]);
  const projects = new Set(await ids(db,
    `SELECT id FROM projects WHERE id IN ${j} OR lead_id IN ${l}
     UNION SELECT project_id AS id FROM appointments WHERE id IN ${v} AND project_id IS NOT NULL`));
  const p = sqlIn([...projects]);
  const contacts = await ids(db,
    `SELECT contact_id AS id FROM leads WHERE id IN ${l} AND contact_id IS NOT NULL
     UNION SELECT contact_id AS id FROM projects WHERE id IN ${p} AND contact_id IS NOT NULL
     UNION SELECT contact_id AS id FROM appointments WHERE id IN ${v} AND contact_id IS NOT NULL`);
  // Visits: their own, plus every visit on one of their leads or jobs.
  const appointments = await ids(db,
    `SELECT id FROM appointments WHERE id IN ${v} OR lead_id IN ${l} OR project_id IN ${p}`);
  return (user._scope = { leads: [...leads], projects: [...projects], contacts, appointments });
}

// "(1,2,3)" for a list of integer ids — safe to inline (numbers only); an empty
// list is "(NULL)", which matches nothing.
export function sqlIn(list) {
  const nums = [...new Set((list || []).map(Number).filter((n) => Number.isFinite(n) && n > 0))];
  return nums.length ? `(${nums.join(",")})` : "(NULL)";
}

const has = (list, id) => list.includes(Number(id));

// The record kinds a sales request can name, and how each one resolves to the
// book above. Returns true when the record is theirs (or doesn't exist, which
// the endpoint answers with its own 404).
async function reachable(db, sc, kind, id) {
  id = Number(id);
  if (!Number.isFinite(id) || id <= 0) return true;
  const row = (sql) => db.prepare(sql).bind(id).first().catch(() => null);
  switch (kind) {
    case "lead": return has(sc.leads, id);
    case "project": return has(sc.projects, id);
    case "contact": return has(sc.contacts, id);
    case "appointment": return has(sc.appointments, id);
    case "proposal": case "contract": case "estimate": {
      const r = await row(`SELECT project_id FROM ${kind}s WHERE id=?1`);
      return !r || has(sc.projects, r.project_id);
    }
    case "invoice": {
      const r = await row(`SELECT project_id, contact_id FROM invoices WHERE id=?1`);
      return !r || has(sc.projects, r.project_id) || (!r.project_id && has(sc.contacts, r.contact_id));
    }
    case "email": {
      const r = await row(`SELECT lead_id, project_id, contact_id FROM email_messages WHERE id=?1`);
      return !r || has(sc.leads, r.lead_id) || has(sc.projects, r.project_id) || has(sc.contacts, r.contact_id);
    }
    case "call": {
      const r = await row(`SELECT lead_id, contact_id FROM calls WHERE id=?1`);
      return !r || has(sc.leads, r.lead_id) || has(sc.contacts, r.contact_id);
    }
    case "attachment": {
      const r = await row(`SELECT project_id FROM proposal_attachments WHERE id=?1`);
      return !r || has(sc.projects, r.project_id);
    }
    default: return true;
  }
}

// /api/<segment>/<id>/… → the kind of record the id names.
const PATH_KIND = {
  leads: "lead", projects: "project", contacts: "contact", appointments: "appointment",
  proposals: "proposal", contracts: "contract", estimates: "estimate", invoices: "invoice",
  "email-messages": "email", calls: "call", attachments: "attachment",
};
// ?x= / {"x": …} → the kind of record it names.
const FIELD_KIND = {
  lead_id: "lead", project_id: "project", contact_id: "contact", appointment_id: "appointment",
  proposal_id: "proposal", contract_id: "contract", estimate_id: "estimate", invoice_id: "invoice",
  parent_message_id: "email",
};
// activity.js: ?entity_type=&entity_id=
const ENTITY_KIND = {
  lead: "lead", project: "project", contact: "contact", appointment: "appointment",
  proposal: "proposal", contract: "contract", estimate: "estimate", invoice: "invoice",
  email: "email", email_message: "email",
};

// The activity_log rows in a sales login's book, as a SQL condition (the
// dashboard's feed and /crm/activity).
export function activityScopeSql(sc) {
  const P = sqlIn(sc.projects);
  return `((entity_type='lead' AND entity_id IN ${sqlIn(sc.leads)})
    OR (entity_type='project' AND entity_id IN ${P})
    OR (entity_type='contact' AND entity_id IN ${sqlIn(sc.contacts)})
    OR (entity_type='appointment' AND entity_id IN ${sqlIn(sc.appointments)})
    ${["proposal", "contract", "estimate", "invoice"].map((k) =>
      `OR (entity_type='${k}' AND entity_id IN (SELECT id FROM ${k}s WHERE project_id IN ${P}))`).join(" ")})`;
}

// May this sales request go ahead? Every record it names must be in the book.
// Lists that would otherwise show everything (the inbox, the whole activity
// log) need a record to scope them; the list endpoints filter the rest.
export async function salesCanReach(db, user, request) {
  const sc = await salesScope(db, user);
  if (!sc) return true;
  const url = new URL(request.url);
  const parts = url.pathname.replace(/\/+$/, "").split("/");   // ["", "api", seg, id, …]
  let seg = parts[2], idPart = parts[3];
  if (seg === "crew" && parts[3] === "jobs") { seg = "projects"; idPart = parts[4]; }
  const kind = PATH_KIND[seg];
  if (kind && /^\d+$/.test(idPart || "") && !(await reachable(db, sc, kind, idPart))) return false;

  const q = url.searchParams;
  for (const [f, k] of Object.entries(FIELD_KIND)) {
    if (q.has(f) && !(await reachable(db, sc, k, q.get(f)))) return false;
  }
  if (seg === "email-messages" && request.method === "GET" && !idPart) {
    if (q.has("inbox")) return false;
    if (!["lead_id", "project_id", "contact_id"].some((f) => q.has(f))) return false;
  }
  if (seg === "activity") {
    const et = q.get("entity_type"), eid = q.get("entity_id");
    if (et && eid && !(await reachable(db, sc, ENTITY_KIND[et] || "none", eid))) return false;
  }

  if (!["GET", "HEAD", "DELETE"].includes(request.method)
      && (request.headers.get("content-type") || "").includes("application/json")) {
    const body = await request.clone().json().catch(() => null);
    if (body && typeof body === "object") {
      for (const [f, k] of Object.entries(FIELD_KIND)) {
        if (body[f] != null && body[f] !== "" && !(await reachable(db, sc, k, body[f]))) return false;
      }
    }
  }
  return true;
}
