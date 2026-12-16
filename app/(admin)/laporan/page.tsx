import type { Metadata } from "next";
import { Suspense } from "react";
import { Landmark, TrendingUp } from "lucide-react";
import { TransactionLog } from "./components/TransactionLog";
import { LaporanActions } from "./components/LaporanActions";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { Table, type Column } from "@/components/ui/Table";
import { getLiveLaporanData } from "@/lib/services/keuangan.service";
import { formatRupiah, percentOf } from "@/lib/format";
import type { PosRealization } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Laporan Keuangan" };

const realizationColumns: Column<PosRealization>[] = [
  { key: "name", header: "Nama Tagihan", cell: (p) => <span className="font-semibold text-ink">{p.name}</span> },
  { key: "target", header: "Sasaran", cell: (p) => <span className="text-muted">{p.tariffLabel}</span> },
  { key: "targetAmount", header: "Target Nominal", cell: (p) => formatRupiah(p.target) },
  { key: "collected", header: "Total Terkumpul", cell: (p) => <strong>{formatRupiah(p.collected)}</strong> },
  {
    key: "ratio",
    header: "Capaian",
    className: "min-w-[180px]",
    cell: (p) => {
      const ratio = p.target > 0 ? percentOf(p.collected, p.target) : 0;
      return (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-ink">
            {ratio}% ({p.paidKK} Penghuni)
          </p>
          <ProgressBar value={ratio} tone={ratio >= 100 ? "success" : "primary"} label={`Capaian ${p.name}`} />
        </div>
      );
    },
  },
  {
    key: "arrears",
    header: "Sisa Tunggakan",
    cell: (p) => {
      const unpaid = Math.max(0, p.totalKK - p.paidKK);
      const diff = Math.max(0, p.target - p.collected);
      return diff === 0 ? (
        <span className="text-muted">Rp 0</span>
      ) : (
        <span className="font-semibold text-red-600">
          {formatRupiah(diff)} ({unpaid} Tagihan)
        </span>
      );
    },
  },
  { key: "status", header: "Status", cell: (p) => <Badge tone={p.statusTone}>{p.statusLabel}</Badge> },
];

async function LaporanContent() {
  const data = await getLiveLaporanData();
  const { cashIn, allocations, cashBalance, period, registeredResidentsCount, realizations, transactions } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Badge tone="purple">Keuangan Kas</Badge>}
        title="Laporan Keuangan Cluster GateLand"
        description="Rekapitulasi iuran warga dan riwayat kas masuk Cluster GateLand."
        actions={
          <>
            <Badge tone="gray">Periode: {period}</Badge>
            <LaporanActions
              period={period}
              cashIn={cashIn}
              allocations={allocations}
              cashBalance={cashBalance}
              realizations={realizations}
              transactions={transactions}
            />
          </>
        }
      />

      <section aria-label="Ringkasan kas" className="grid gap-5 md:grid-cols-2">
        <StatCard
          label="Kas Masuk"
          value={formatRupiah(cashIn)}
          hint={cashIn === 0 ? "Belum ada pembayaran lunas" : "Dari pembayaran warga lunas"}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Total Kas Tersimpan"
          value={formatRupiah(cashBalance)}
          hint={`Saldo bersih kas • ${period}`}
          icon={Landmark}
          inverted
        />
      </section>

      <Card>
        <div className="p-5 sm:p-6">
          <h2 className="text-base font-bold text-ink">Rekapitulasi Target vs Realisasi</h2>
          <p className="mt-1 text-xs text-muted">
            Ringkasan capaian tagihan Cluster GateLand ({registeredResidentsCount} Penghuni Terdaftar)
          </p>
        </div>
        <Table
          columns={realizationColumns}
          rows={realizations}
          getRowKey={(p) => p.id}
          caption="Target vs realisasi tagihan"
          emptyMessage="Belum ada data tagihan pada periode ini."
        />
      </Card>

      <TransactionLog transactions={transactions} />
    </div>
  );
}

export default function LaporanPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">Memuat laporan keuangan...</div>}>
      <LaporanContent />
    </Suspense>
  );
}
