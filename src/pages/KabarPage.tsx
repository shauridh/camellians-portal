import { useSearchParams } from "react-router-dom";
import { CalendarDays, Images, Newspaper, Vote } from "lucide-react";
import { usePortal } from "../app/portal";
import { InformasiPage } from "./InformasiPage";
import { AgendaPage } from "./AgendaPage";
import { GaleriPage } from "./GaleriPage";
import { PolingPage } from "./PolingPage";
import { isPollOpen } from "../domain/polls";
import { todayISO } from "../domain/format";

type TabId = "informasi" | "agenda" | "galeri" | "poling";

const TABS = [
  {
    id: "informasi" as const,
    label: "Informasi",
    icon: Newspaper,
    description: "Pengumuman & kabar pengurus",
  },
  {
    id: "agenda" as const,
    label: "Agenda",
    icon: CalendarDays,
    description: "Jadwal kegiatan & RSVP",
  },
  {
    id: "galeri" as const,
    label: "Galeri",
    icon: Images,
    description: "Dokumentasi kegiatan",
  },
  {
    id: "poling" as const,
    label: "Poling",
    icon: Vote,
    description: "Suara warga",
  },
];

export function KabarPage() {
  const { posts, agenda, gallery, polls } = usePortal();
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const active: TabId = TABS.some((tab) => tab.id === requested)
    ? (requested as TabId)
    : "informasi";

  const counts: Record<TabId, number> = {
    informasi: posts.length,
    agenda: agenda.filter((item) => item.date >= todayISO()).length,
    galeri: gallery.length,
    poling: polls.filter((poll) => isPollOpen(poll)).length,
  };

  return (
    <div className="stack">
      <section className="hub-head">
        <div>
          <h2>Satu tempat untuk semua kabar cluster</h2>
          <p>
            Informasi resmi, agenda kegiatan, dokumentasi, dan poling kini menyatu. Pilih tab
            yang Anda butuhkan tanpa berpindah menu.
          </p>
        </div>
      </section>

      <div className="hub-tabs" role="tablist" aria-label="Jenis kabar">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              className={`hub-tab ${active === tab.id ? "is-active" : ""}`}
              onClick={() => setParams({ tab: tab.id }, { replace: true })}
            >
              <span className="hub-tab-icon">
                <Icon size={18} />
              </span>
              <span className="hub-tab-text">
                <strong>{tab.label}</strong>
                <small>{tab.description}</small>
              </span>
              <span className="hub-tab-count">{counts[tab.id]}</span>
            </button>
          );
        })}
      </div>

      <div className="hub-panel">
        {active === "informasi" ? <InformasiPage embedded /> : null}
        {active === "agenda" ? <AgendaPage embedded /> : null}
        {active === "galeri" ? <GaleriPage embedded /> : null}
        {active === "poling" ? <PolingPage embedded /> : null}
      </div>
    </div>
  );
}
