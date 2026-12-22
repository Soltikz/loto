import Link from "next/link";
import { notFound } from "next/navigation";
import { EyeOff, ShieldCheck, Trash2, Undo2 } from "lucide-react";
import { auth } from "@/auth";
import { moderateEventAction, moderateReviewAction } from "@/actions/moderation";
import { ReviewCard } from "@/components/ReviewCard";
import { EmptyState } from "@/components/ui";
import { formatDateShort } from "@/lib/format";
import {
  AUTO_HIDE_THRESHOLD,
  EVENT_REPORT_REASONS,
  REPORT_REASONS,
  type EventReportReason,
  type ReportReason,
} from "@/lib/moderation";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Modération", robots: { index: false } };

export default async function ModerationPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();

  const reviews = await prisma.review.findMany({
    where: { OR: [{ reports: { some: { status: "OPEN" } } }, { hidden: true }] },
    include: {
      user: { select: { name: true, email: true } },
      organizer: { select: { slug: true, name: true, city: true } },
      reports: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const events = await prisma.event.findMany({
    where: { OR: [{ reports: { some: { status: "OPEN" } } }, { hidden: true }] },
    include: { reports: { where: { status: "OPEN" }, include: { user: { select: { name: true } } } } },
    orderBy: { startsAt: "desc" },
    take: 100,
  });
  const pending = reviews.filter((r) => r.reports.some((x) => x.status === "OPEN"));
  const hiddenOnly = reviews.filter((r) => r.hidden && !r.reports.some((x) => x.status === "OPEN"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          <ShieldCheck className="text-brand-600" /> Modération
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Un avis signalé par {AUTO_HIDE_THRESHOLD} personnes différentes est masqué automatiquement en attendant votre
          décision. Les avis masqués ne comptent plus dans la note de l&apos;organisateur.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">À traiter ({pending.length})</h2>
        {pending.length === 0 ? (
          <EmptyState title="Aucun signalement en attente 🎉" />
        ) : (
          <div className="space-y-4">
            {pending.map((r) => (
              <div key={r.id} className="space-y-2">
                {r.hidden && (
                  <p className="text-xs font-bold text-red-700 uppercase">Masqué automatiquement</p>
                )}
                <ReviewCard review={r} showOrganizer />
                <div className="card space-y-2 p-3">
                  <p className="text-sm font-semibold">
                    {r.reports.filter((x) => x.status === "OPEN").length} signalement(s) · auteur : {r.user.name} ({r.user.email})
                  </p>
                  <ul className="space-y-1 text-sm text-slate-700">
                    {r.reports
                      .filter((x) => x.status === "OPEN")
                      .map((x) => (
                        <li key={x.id}>
                          <strong>{REPORT_REASONS[x.reason as ReportReason] ?? x.reason}</strong> — par {x.user.name},{" "}
                          {formatDateShort(x.createdAt)}
                          {x.details && <span className="block text-slate-500">« {x.details} »</span>}
                        </li>
                      ))}
                  </ul>
                  <Decision reviewId={r.id} hidden={r.hidden} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {hiddenOnly.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Avis masqués ({hiddenOnly.length})</h2>
          <div className="space-y-4">
            {hiddenOnly.map((r) => (
              <div key={r.id} className="space-y-2">
                <ReviewCard review={r} showOrganizer detailed={false} />
                <Decision reviewId={r.id} hidden />
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">Annonces de lotos signalées ou masquées ({events.length})</h2>
        {events.length === 0 ? (
          <EmptyState title="Aucune annonce à examiner" />
        ) : (
          <div className="space-y-3">
            {events.map((e) => (
              <div key={e.id} className="card space-y-2 p-3">
                <Link href={`/lotos/${e.id}`} className="font-bold text-slate-900">
                  {e.title} — {e.city} · {formatDateShort(e.startsAt)}
                </Link>
                {e.hidden && <p className="text-xs font-bold text-red-700 uppercase">Masquée</p>}
                <ul className="text-sm text-slate-700">
                  {e.reports.map((x) => (
                    <li key={x.id}>
                      <strong>{EVENT_REPORT_REASONS[x.reason as EventReportReason] ?? x.reason}</strong> — par {x.user.name}
                      {x.details && <span className="block text-slate-500">« {x.details} »</span>}
                    </li>
                  ))}
                </ul>
                <form action={moderateEventAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="eventId" value={e.id} />
                  <button name="decision" value="restore" className="btn-secondary py-1.5! text-sm">
                    <Undo2 size={15} /> {e.hidden ? "Réafficher" : "Conserver"}
                  </button>
                  {!e.hidden && (
                    <button name="decision" value="hide" className="btn-secondary py-1.5! text-sm">
                      <EyeOff size={15} /> Masquer
                    </button>
                  )}
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-sm">
        <Link href="/" className="font-semibold text-brand-700">
          ← Retour au site
        </Link>
      </p>
    </div>
  );
}

function Decision({ reviewId, hidden }: { reviewId: string; hidden: boolean }) {
  const btn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ring-1";
  return (
    <form action={moderateReviewAction} className="flex flex-wrap gap-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      <button name="decision" value="restore" className={`${btn} text-emerald-700 ring-emerald-200 hover:bg-emerald-50`}>
        <Undo2 size={15} /> {hidden ? "Réafficher (conforme)" : "Conserver (conforme)"}
      </button>
      {!hidden && (
        <button name="decision" value="hide" className={`${btn} text-amber-700 ring-amber-200 hover:bg-amber-50`}>
          <EyeOff size={15} /> Masquer
        </button>
      )}
      <button name="decision" value="delete" className={`${btn} text-red-700 ring-red-200 hover:bg-red-50`}>
        <Trash2 size={15} /> Supprimer définitivement
      </button>
    </form>
  );
}
