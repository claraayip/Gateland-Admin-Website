import type { Metadata } from "next";
import { Suspense } from "react";
import { Calendar, ChevronRight, FileText, HandCoins, ShieldCheck, TrendingUp } from "lucide-react";
import { IuranItemCard } from "./components/IuranItemCard";
import { IuranActions } from "./components/IuranActions";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { getLiveIuranData } from "@/lib/services/keuangan.service";
import { formatRupiah, percentOf } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kelola Iuran" };

async function IuranContent() {
  const data = await getLiveIuranData();
  const remaining = Math.max(0, data.periodTarget - data.periodCollected);
  const collectedPercent = data.periodTarget > 0 ? percentOf(data.periodCollected, data.periodTarget) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <span>Cluster GateLand</span>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span>Manajemen Iuran</span>
          </>
        }
        title={
          <>
            Kelola Iuran{" "}
            <span className="ml-1 inline-block rounded-full bg-indigo-100 px-3 py-1 align-middle text-xs font-semibold text-primary">
              Cluster GateLand
            </span>
          </>
        }
        actions={
          <>
            <div className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs text-muted">
              <Calendar className="size-4" aria-hidden="true" />
              <span>
                Periode: <strong className="text-ink">{data.period}</strong>
              </span>
              <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            </div>
            <IuranActions
              period={data.period}
              registeredCount={data.registeredResidentsCount}
              posts={data.posts}
            />
          </>
        }
      />

      <section aria-label="Ringkasan iuran" className="grid gap-5 md:grid-cols-2">
        <StatCard
          label="Target Periode Berjalan"
          value={formatRupiah(data.periodCollected)}
          hint={
            data.hasBills
              ? `dari target total ${formatRupiah(data.periodTarget)}`
              : "Belum ada tagihan diterbitkan"
          }
          icon={HandCoins}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 text-green-600">
                <TrendingUp className="size-3.5" aria-hidden="true" /> {collectedPercent}% Terkumpul
              </span>
              <span className="text-muted">Sisa {formatRupiah(remaining)}</span>
            </div>
            <ProgressBar value={collectedPercent} label="Iuran periode berjalan" />
          </div>
        </StatCard>

        <StatCard
          label="Tagihan Iuran Aktif"
          value={`${data.mandatoryPostsCount} Tagihan`}
          hint="Tagihan yang diterbitkan oleh admin"
          icon={ShieldCheck}
          tone="secondary"
        >
          <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-[11px]">
            <span className="text-muted">Periode {data.period}</span>
            <span className="font-semibold text-muted">{data.registeredResidentsCount} Penghuni Terdaftar</span>
          </div>
        </StatCard>
      </section>

      <section aria-label="Daftar tagihan iuran" className="space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-bold text-ink">Daftar Tagihan Iuran</h2>
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {data.posts.length}
          </span>
        </div>

        {data.posts.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
            Belum ada tagihan iuran yang diterbitkan. Klik &ldquo;Buat Iuran&rdquo; di kanan atas untuk membuat tagihan baru.
          </p>
        ) : (
          <div className="space-y-5">
            {data.posts.map((post) => (
              <IuranItemCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function IuranPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">Memuat data iuran...</div>}>
      <IuranContent />
    </Suspense>
  );
}
