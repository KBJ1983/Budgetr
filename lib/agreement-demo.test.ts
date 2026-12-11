import { describe, expect, it } from "vitest";
import { demoAct, demoAgreement } from "./agreement-demo";

const now = new Date("2026-12-11T10:00:00Z");

describe("demo agreement (/aftale?demo=…)", () => {
  it("counts the seats from the made-up grants", () => {
    const v = demoAgreement("bank", now);
    expect(v.name).toBe("Eksempel Bank");
    expect(v.seats).toEqual({ count: 25, sent: 6, used: 4, free: 19 });
    expect(demoAgreement("skole", now).packs[0]!.classes).toBe(12);
  });

  it("gives, sends again and withdraws without storing anything", () => {
    const v = demoAgreement("bank", now);
    const a = demoAct(v, { action: "give", email: "Ny@Eksempel.dk" }, now);
    expect(a.result).toBe("sent");
    expect(a.view.seats.free).toBe(18);
    expect(demoAct(a.view, { action: "give", email: "ny@eksempel.dk" }, now).result).toBe("again");
    expect(demoAct(a.view, { action: "give", email: "maria.hansen@eksempel.dk" }, now).result).toBe("used");
    expect(demoAct(a.view, { action: "give", email: "ikke-en-mail" }, now).result).toBe("email");
    const g = a.view.grants.find((x) => x.email === "ny@eksempel.dk")!;
    const w = demoAct(a.view, { action: "withdraw", grant: g.id }, now);
    expect(w.result).toBe("withdrawn");
    expect(w.view.seats.free).toBe(19);
    expect(v.grants).toHaveLength(6);
  });

  it("reports a pasted list like the real route", () => {
    const r = demoAct(demoAgreement("bank", now), { action: "giveMany", emails: "a@x.dk, b@x.dk\nnadia.ahmed@eksempel.dk\nfoo" }, now);
    expect(r.report?.map((x) => x.result).sort()).toEqual(["exists", "sent", "sent"]);
    expect(r.view.seats.free).toBe(17);
  });

  it("lets a school take a teacher's seat back, and keeps the kundeadmin", () => {
    const v = demoAgreement("skole", now);
    const t = v.grants.find((g) => g.release)!;
    expect(demoAct(v, { action: "release", grant: t.id }, now).result).toBe("released");
    expect(demoAct(v, { action: "removeAdmin", email: v.me }, now).result).toBe("self");
  });
});
