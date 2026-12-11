import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { siteLinks } from "@/lib/site-host";
import { testUsersOpen } from "@/lib/users";
import { DemoLogin } from "./DemoLogin";
import s from "./demo.module.css";

export const metadata: Metadata = { title: "budgetpro – demo-oversigt", robots: { index: false, follow: false } };

/**
 * /demodashboard (also /DEMODASHBOARD, proxy.ts): every demo in one place, for showing budgetpro to a possible
 * customer without clicking around – the demo family, a bank's and a school's /aftale with a made-up agreement
 * (lib/agreement-demo.ts), the teacher's demo class and board, and the pupil's steps (?demo=1). Everything is made
 * up and nothing a visitor does here is mailed. The one-click test logins (the guide, the demo teacher) only show
 * while testUsersOpen(). When a new door or demo comes, add it here.
 */
export default async function DemoDashboard() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const sites = siteLinks({ protocol: `${proto}:`, host });
  const test = testUsersOpen();

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <header className={s.top}>
          <Logo fontSize={20} />
          <span className={s.tag}>Demo-oversigt</span>
        </header>
        <h1 className={s.title}>Vis budgetpro frem</h1>
        <p className={s.lead}>
          Her ligger alle demoerne samlet, så du kan vise de forskellige løsninger for en kunde uden at skulle logge ind eller lede efter dem. Alle
          navne, tal og e-mails er opdigtede, og der bliver ikke sendt nogen mails herfra.
        </p>

        <Group title="Privat" note="Den almindelige bruger af budgetværktøjet">
          <Card role="Privatkunde" title="Demo-familien" open="/demobruger" label="Åbn demoen">
            En familie med alle funktioner i brug: budgetposter, hvem betaler hvad, opsparing, lån, scenarier og kladder. Budgettet nulstilles, hver gang
            demoen startes.
          </Card>
          {test ? (
            <Card role="Ny bruger" title="Start et nyt budget" action={<DemoLogin kind="guide" label="Start guiden" />}>
              Guiden fra første skridt: tomt budget, fra et budget i Excel eller fra netbanken. Starter forfra hver gang. Kun i testperioden.
            </Card>
          ) : null}
          <Card role="Hjemmeside" title="Forsiden for privatkunder" open={sites.privat} label="Åbn forsiden" quiet>
            Det, en privatkunde ser først, med film, funktioner og priser.
          </Card>
        </Group>

        <Group title="Erhverv" note="Banker og ejendomsmæglere, der giver kunder adgang">
          <Card role="Bankens administrator" title="Giv kunder adgang" open="/aftale?demo=bank" label="Åbn som Eksempel Bank">
            Den side, banken bruger: frie pladser, giv en kunde adgang med en e-mail eller en hel liste, send igen og træk tilbage. Prøv det hele – intet
            bliver gemt.
          </Card>
          <Card role="Bankens kunde" title="Kunden med adgang fra banken" open="/demobruger" label="Åbn kundens budget">
            Demo-familien har fået sin adgang af Eksempel Bank. Under Indstillinger &gt; Din bruger står, hvem der betaler, og hvor længe.
          </Card>
          <Card role="Hjemmeside" title="Forsiden for erhverv" open={sites.erhverv} label="Åbn forsiden" quiet extra={{ href: "/guides/budgetpro-kom-godt-i-gang-erhverv.pdf", label: "Kom godt i gang (PDF)" }}>
            Erhvervssiden med film, priser og prisforespørgsel, og vejledningen til bankens administratorer.
          </Card>
        </Group>

        <Group title="Skole" note="Lærere, elever og skolens administrator">
          <Card role="Lærer" title="Klasseoverblikket" open="/skole/klasse/demo" label="Åbn demoklassen" extra={{ href: "/skole/klasse/demo/tavle", label: "Vis på tavlen" }}>
            En opdigtet 9. klasse: hvor langt eleverne er nået, om budgettet går op, og hvad de har svaret. Tavlevisningen er den, læreren viser i klassen.
          </Card>
          {test ? (
            <Card role="Lærer" title="Mine klasser" action={<DemoLogin kind="laerer" label="Log ind som lærer" />}>
              Logget ind som Demolærer på Testskolen: opret en klasse, se elevkoderne, og åbn trinene lektion for lektion. Kun i testperioden.
            </Card>
          ) : null}
          <Card role="Elev" title="Elevens forløb" open="/skole/elev?demo=1" label="Åbn som elev">
            De otte trin, hvor eleven lægger et månedsbudget for en ung voksen, og bagefter Mit budget. Uden kode – intet bliver gemt.
          </Card>
          <Card role="Skolens administrator" title="Giv lærere adgang" open="/aftale?demo=skole" label="Åbn som Eksempel Skole">
            Skolens side: klasser og lærerpladser i pakken, giv en lærer adgang, eller fjern en lærer, så pladsen bliver fri.
          </Card>
          <Card role="Lærer" title="Undervisningsmateriale" open="/skole/materiale" label="Åbn materialet" quiet extra={{ href: "/guides/budgetpro-kom-godt-i-gang-skole.pdf", label: "Kom godt i gang (PDF)" }}>
            Forløbsbeskrivelse, lærervejledning og elevark til de fire lektioner, og vejledningen til skolens administrator.
          </Card>
          <Card role="Hjemmeside" title="Forsiden for skoler" open={sites.skole} label="Åbn forsiden" quiet>
            budgetpro Skole, som lærere og skoler ser det.
          </Card>
        </Group>

        <p className={s.foot}>Siden vises ikke i søgemaskiner. Del adressen med dem, der skal vise budgetpro frem.</p>
      </div>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className={s.group}>
      <div className={s.groupHead}>
        <h2>{title}</h2>
        <span>{note}</span>
      </div>
      <div className={s.grid}>{children}</div>
    </section>
  );
}

function Card({
  role,
  title,
  open,
  label,
  action,
  extra,
  quiet,
  children,
}: {
  role: string;
  title: string;
  open?: string;
  label?: string;
  action?: ReactNode;
  extra?: { href: string; label: string };
  quiet?: boolean;
  children: ReactNode;
}) {
  return (
    <article className={s.card}>
      <span className={s.role}>{role}</span>
      <h3>{title}</h3>
      <p>{children}</p>
      <div className={s.actions}>
        {open && label ? (
          <a className={quiet ? s.btn2 : s.btn} href={open} target="_blank" rel="noopener">
            {label}
          </a>
        ) : null}
        {action}
        {extra ? (
          <a className={s.btn2} href={extra.href} target="_blank" rel="noopener">
            {extra.label}
          </a>
        ) : null}
      </div>
    </article>
  );
}
