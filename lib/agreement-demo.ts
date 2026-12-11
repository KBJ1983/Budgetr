/**
 * The demo of /aftale (`/aftale?demo=bank` or `?demo=skole`, linked from /demodashboard): a made-up agreement –
 * "Eksempel Bank" (the same bank the demo family's seat comes from, demoSeat() in lib/demo-customer.ts) or
 * "Eksempel Skole" – shown with the real page, while every action is played out in the browser by demoAct().
 * Nothing is stored and no mail is sent. No server imports: the page and the browser both use it.
 */
import type { AgreementView, GrantRow } from "./agreement-admins";
import { parseEmails } from "./email-list";
import { addDays, MAX_ORG_ADMINS, today } from "./owner";
import { isEmail, normalizeEmail } from "./signup";

export type DemoKind = "bank" | "skole";
export const isDemoKind = (x: unknown): x is DemoKind => x === "bank" || x === "skole";

const MAX_BATCH = 50;
const MAX_NOTE = 80;

/** The made-up agreement as /aftale shows it, with dates around today. */
export function demoAgreement(kind: DemoKind, now = new Date()): AgreementView {
  const day = today(now);
  const at = (n: number) => `${addDays(day, n)}T09:30:00.000Z`;
  const school = kind === "skole";
  const me = school ? "administration@eksempelskole.dk" : "radgivning@eksempelbank.dk";
  const used = (id: string, email: string, sent: number, usedDay: number, months: number, note?: string): GrantRow => ({
    id,
    email,
    sentAt: at(sent),
    lastSentAt: at(sent),
    status: "active",
    usedAt: at(usedDay),
    until: school ? addDays(day, 230) : addDays(addDays(day, usedDay), months * 30),
    open: false,
    release: school,
    ...(note ? { note } : {}),
  });
  const sent = (id: string, email: string, n: number, note?: string): GrantRow => ({
    id,
    email,
    sentAt: at(n),
    lastSentAt: at(n),
    status: "sent",
    open: true,
    release: false,
    ...(note ? { note } : {}),
  });
  const grants: GrantRow[] = school
    ? [
        used("d-1", "anne.lund@eksempelskole.dk", -40, -39, 0),
        used("d-2", "peter.holm@eksempelskole.dk", -40, -38, 0),
        used("d-3", "sara.berg@eksempelskole.dk", -21, -20, 0),
        sent("d-4", "jonas.friis@eksempelskole.dk", -3),
      ]
    : [
        used("d-1", "maria.hansen@eksempel.dk", -60, -58, 12, "Sag 4711"),
        used("d-2", "kim.larsen@eksempel.dk", -45, -44, 12),
        used("d-3", "ali.yilmaz@eksempel.dk", -30, -27, 6, "Boligkøb"),
        used("d-4", "louise.berg@eksempel.dk", -14, -12, 12),
        sent("d-5", "henrik.poulsen@eksempel.dk", -6, "Sag 4790"),
        sent("d-6", "nadia.ahmed@eksempel.dk", -2),
      ];
  const pack = school
    ? { id: "p-demo", count: 12, months: 12, sendBy: addDays(day, 230), sent: grants.length, used: 3, open: true, classes: 12, classesUsed: 5, until: addDays(day, 231) }
    : { id: "p-demo", count: 25, months: 12, sendBy: addDays(day, 300), sent: grants.length, used: 4, open: true };
  const v: AgreementView = {
    id: `demo-${kind}`,
    name: school ? "Eksempel Skole" : "Eksempel Bank",
    category: school ? "skole" : "bank",
    me,
    admins: school ? [me] : [me, "filial.nord@eksempelbank.dk"],
    maxAdmins: MAX_ORG_ADMINS,
    packs: [pack],
    seats: { count: 0, sent: 0, used: 0, free: 0 },
    grants,
  };
  return recount(v);
}

/** Seats and the pack's numbers follow the grants (one pack in the demo). */
function recount(v: AgreementView): AgreementView {
  const sent = v.grants.length;
  const used = v.grants.filter((g) => g.usedAt && g.status === "active").length;
  const packs = v.packs.map((p) => ({ ...p, sent, used }));
  const count = packs.reduce((s, p) => s + p.count, 0);
  return { ...v, packs, seats: { count, sent, used, free: Math.max(0, count - sent) }, grants: [...v.grants].sort((a, b) => b.lastSentAt.localeCompare(a.lastSentAt)) };
}

let nextId = 100;
const newGrant = (email: string, note: string | undefined, now: Date): GrantRow => ({
  id: `d-${nextId++}`,
  email,
  sentAt: now.toISOString(),
  lastSentAt: now.toISOString(),
  status: "sent",
  open: true,
  release: false,
  ...(note?.trim() ? { note: note.trim().slice(0, MAX_NOTE) } : {}),
});

/**
 * One /aftale action played out on the demo view, answering like /api/aftale does (`result`, the new `view`, and
 * for giveMany a `report`). Mails are never sent; "sent" only means the demo pretends it.
 */
export function demoAct(view: AgreementView, body: Record<string, unknown>, now = new Date()): { result: string; view: AgreementView; report?: { email: string; result: string }[] } {
  const done = (result: string, v = view) => ({ result, view: recount(v) });
  const grant = typeof body.grant === "string" ? view.grants.find((g) => g.id === body.grant) : undefined;
  switch (body.action) {
    case "give": {
      const email = normalizeEmail(String(body.email ?? ""));
      if (!isEmail(email)) return done("email");
      const had = view.grants.find((g) => g.email === email);
      if (had?.usedAt) return done("used");
      if (had) return done("again", { ...view, grants: view.grants.map((g) => (g === had ? { ...g, lastSentAt: now.toISOString() } : g)) });
      if (!view.seats.free) return done("full");
      return done("sent", { ...view, grants: [...view.grants, newGrant(email, typeof body.note === "string" ? body.note : undefined, now)] });
    }
    case "again":
      return grant?.open ? done("again", { ...view, grants: view.grants.map((g) => (g === grant ? { ...g, lastSentAt: now.toISOString() } : g)) }) : done("unknown");
    case "withdraw":
      return grant?.open ? done("withdrawn", { ...view, grants: view.grants.filter((g) => g !== grant) }) : done("unknown");
    case "release":
      return grant?.release ? done("released", { ...view, grants: view.grants.filter((g) => g !== grant) }) : done("unknown");
    case "note": {
      if (!grant) return done("unknown");
      const note = String(body.note ?? "").trim().slice(0, MAX_NOTE);
      const { note: _old, ...rest } = grant;
      return done("noted", { ...view, grants: view.grants.map((g) => (g === grant ? (note ? { ...rest, note } : rest) : g)) });
    }
    case "giveMany": {
      const { emails, invalid } = parseEmails(body.emails);
      if (!emails.length) return done("noEmails");
      const report: { email: string; result: string }[] = invalid.map((email) => ({ email, result: "email" }));
      let v = view;
      let free = view.seats.free;
      let n = 0;
      for (const email of emails) {
        const had = v.grants.find((g) => g.email === email);
        if (had) report.push({ email, result: had.usedAt ? "used" : "exists" });
        else if (!free || n >= MAX_BATCH) report.push({ email, result: "full" });
        else {
          v = { ...v, grants: [...v.grants, newGrant(email, typeof body.note === "string" ? body.note : undefined, now)] };
          free--;
          n++;
          report.push({ email, result: "sent" });
        }
      }
      return { result: "many", view: recount(v), report };
    }
    case "addAdmin": {
      const email = normalizeEmail(String(body.email ?? ""));
      if (!isEmail(email)) return done("email");
      if (view.admins.includes(email)) return done("exists");
      if (view.admins.length >= view.maxAdmins) return done("max");
      return done("adminAdded", { ...view, admins: [...view.admins, email] });
    }
    case "removeAdmin": {
      const email = normalizeEmail(String(body.email ?? ""));
      if (email === view.me) return done("self");
      return view.admins.includes(email) ? done("adminRemoved", { ...view, admins: view.admins.filter((a) => a !== email) }) : done("unknown");
    }
    default:
      return done("unknown");
  }
}
