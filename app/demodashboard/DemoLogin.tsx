"use client";

import { useState } from "react";
import { login } from "@/lib/store";
import s from "./demo.module.css";

/**
 * One-click logins on /demodashboard for the test users that only exist in the test period (the page shows them only
 * while testUsersOpen()): "guide" = the budget app's guide from the start, "laerer" = the demo teacher on Skole.
 */
export function DemoLogin({ kind, label }: { kind: "guide" | "laerer"; label: string }) {
  const [state, setState] = useState<"idle" | "busy" | "err">("idle");
  const go = async () => {
    setState("busy");
    if (kind === "guide") {
      if (login("GUIDE")) return window.location.assign("/app");
      return setState("err");
    }
    try {
      const r = await fetch("/api/skole/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "DEMOLÆRER" }) });
      const j = (await r.json().catch(() => ({}))) as { loggedIn?: boolean };
      if (j.loggedIn) return window.location.assign("/skole/laerer");
    } catch {}
    setState("err");
  };
  return (
    <>
      <button type="button" className={s.btn} onClick={() => void go()} disabled={state === "busy"} style={{ border: 0, cursor: "pointer", font: "inherit", fontWeight: 600 }}>
        {state === "busy" ? "Logger ind …" : label}
      </button>
      {state === "err" ? <span className={s.foot}>Det lykkedes ikke. Testlogins er kun åbne i testperioden.</span> : null}
    </>
  );
}
