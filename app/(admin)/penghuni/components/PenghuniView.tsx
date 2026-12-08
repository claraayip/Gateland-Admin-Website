"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownAZ,
  ArrowUpZA,
  CircleCheck,
  Clock,
  Download,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, type Column } from "@/components/ui/Table";
import { AddResidentModal } from "./AddResidentModal";
import { ResidentDetailModal } from "./ResidentDetailModal";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFilter } from "@/hooks/useFilter";
import { invalidateCacheByPrefix } from "@/lib/cache";
import { getInitials } from "@/lib/format";
import { downloadExcelFile } from "@/lib/export";
import type { PaymentState, Resident } from "@/lib/types";
import { cn } from "@/lib/cn";
import { addResidentAction, verifyResidentAction } from "../actions";

interface PenghuniViewProps {
  initialResidents: Resident[];
  totalAll: number;
  unitOptions: { value: string; label: string }[];
  period: string;
}

type ResidentFilterType = "semua" | "verifikasi";
type SortDirection = "asc" | "desc" | null;

const paymentPill: Record<PaymentState, { className: string; icon: LucideIcon }> = {
  lunas: { className: "bg-emerald-50 text-emerald-700", icon: CircleCheck },
  belum_lunas: { className: "bg-red-50 text-red-700", icon: Clock },
  menunggu_verifikasi: { className: "bg-amber-50 text-amber-700", icon: Clock },
  belum_ada_tagihan: { className: "bg-slate-100 text-slate-700", icon: Wallet },
};

async function fetchResidentsFromInternalApi(signal: AbortSignal): Promise<Resident[]> {
  const response = await fetch("/api/internal/penghuni?refresh=true", {
    method: "GET",
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(errBody.message ?? "Gagal memuat data penghuni.");
  }

  return (await response.json()) as Resident[];
}

export function PenghuniView({ initialResidents, totalAll, unitOptions, period }: PenghuniViewProps) {
  const router = useRouter();
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetcher = useCallback(
    (signal: AbortSignal) => fetchResidentsFromInternalApi(signal),
    [],
  );

  const {
    data: residentsData,
    status,
    error,
    isLoading,
    refetch,
    setData: setResidentsData,
  } = useAsyncData<Resident[]>(fetcher, {
    initialData: initialResidents,
  });

  // sinkronkan ulang data kalau server component ngirim prop baru
  useEffect(() => {
    setResidentsData(initialResidents);
  }, [initialResidents, setResidentsData]);

  // polling periodik agar warga yang baru registrasi di aplikasi mobile langsung tampil di web admin
  useEffect(() => {
    if (addOpen || selectedId !== null) return;
    const timer = setInterval(() => {
      router.refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [addOpen, selectedId, router]);

  const residents = useMemo(() => residentsData ?? [], [residentsData]);
  const pendingVerification = useMemo(
    () => residents.filter((resident) => resident.status === "baru_registrasi").length,
    [residents],
  );
  const selected = useMemo(
    () => residents.find((resident) => resident.id === selectedId) ?? null,
    [residents, selectedId],
  );

  const sortedResidents = useMemo(() => {
    if (!sortDirection) return residents;
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...residents].sort(
      (a, b) =>
        `${a.block} ${a.number}`.localeCompare(`${b.block} ${b.number}`, "id", { numeric: true }) * factor,
    );
  }, [residents, sortDirection]);

  const searchPredicate = useCallback((resident: Resident, keyword: string) => {
    return [
      resident.name,
      resident.email ?? resident.detail?.email ?? "",
      resident.phone,
      resident.block,
      resident.number,
      resident.detail?.address ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(keyword);
  }, []);

  const filterPredicate = useCallback(
    (resident: Resident, activeFilter: ResidentFilterType) => {
      if (activeFilter === "verifikasi") {
        return resident.status === "baru_registrasi";
      }
      return true;
    },
    [],
  );

  const {
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    filteredItems: visible,
  } = useFilter<Resident, ResidentFilterType>({
    items: sortedResidents,
    initialFilter: "semua",
    searchPredicate,
    filterPredicate,
  });

  const handleRefresh = useCallback(async () => {
    invalidateCacheByPrefix("penghuni:");
    await refetch();
  }, [refetch]);

  async function handleAdd(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const [block = "", number = ""] = text("unit").split("-");

    const residentName = text("name");
    const rawEmail = text("email");
    const slug = residentName.toLowerCase().replace(/[^a-z0-9]/g, "") || "warga";
    const residentEmail = rawEmail || `${slug}${Date.now().toString().slice(-4)}@gmail.com`;
    const addressText = text("address");
    const whatsappText = text("whatsapp");
    const fullAddress = addressText || (block ? `Blok ${block} No. ${number}` : "Klaster GateLand");

    setIsAdding(true);
    setAddError(null);

    const res = await addResidentAction({
      name: residentName,
      email: residentEmail,
      phone: whatsappText,
      address: fullAddress,
    });

    setIsAdding(false);

    if (!res.success) {
      setAddError(res.error || "Gagal menyimpan data penghuni ke database.");
      return;
    }

    const dbUser = res.data?.user;
    const created: Resident = {
      id: dbUser?.id ? `db-user-${dbUser.id}` : `r-${Date.now()}`,
      dbId: dbUser?.id,
      name: dbUser?.name || residentName,
      email: dbUser?.email || residentEmail,
      phone: whatsappText || "Belum diisi",
      block: block ? `Blok ${block}` : fullAddress,
      number: number ? `No. ${number}` : "Klaster GateLand",
      memberCount: Number(text("members")) || 1,
      memberSummary: "Akun Warga Terdaftar",
      status: "baru_registrasi",
      payment: { state: "belum_ada_tagihan", label: "Tagihan Rp 0" },
    };

    invalidateCacheByPrefix("penghuni:");
    setResidentsData((list) => [created, ...(list ?? [])]);
    setAddOpen(false);
    setNotice({
      type: "success",
      text: `${created.name} berhasil ditambahkan dan disinkronkan ke database.`,
    });
    router.refresh();
  }

  async function handleVerify(resident: Resident) {
    if (resident.dbId) {
      setVerifyingId(resident.id);
      const res = await verifyResidentAction(resident.dbId, true);
      setVerifyingId(null);

      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || `Gagal memverifikasi akun ${resident.name}.`,
        });
        return;
      }
    }

    invalidateCacheByPrefix("penghuni:");
    setResidentsData((list) =>
      (list ?? []).map((item) => (item.id === resident.id ? { ...item, status: "aktif" } : item)),
    );
    setNotice({
      type: "success",
      text: `Akun ${resident.name} berhasil diverifikasi.`,
    });
    router.refresh();
  }

  function handleExportExcel() {
    const headers = [
      "No",
      "Nama Lengkap",
      "Email",
      "No. WhatsApp",
      "Blok / Unit",
      "Keterangan Unit",
      "Anggota Keluarga",
      "Status Akun",
      "Status Pembayaran",
    ];
    const rows = visible.map((r, index) => [
      index + 1,
      r.name,
      r.email || r.detail?.email || "-",
      r.phone,
      r.block,
      r.number,
      `${r.memberCount} jiwa (${r.memberSummary})`,
      r.status === "aktif" ? "Aktif / Terverifikasi" : "Menunggu Verifikasi",
      r.payment.label,
    ]);
    downloadExcelFile(
      `Data_Penghuni_Cluster_GateLand_${period.replace(/\s+/g, "_")}.xls`,
      `Daftar Penghuni Cluster GateLand (${period})`,
      headers,
      rows,
    );
    setNotice({
      type: "success",
      text: `Data ${visible.length} penghuni berhasil diekspor ke format Excel (.xls).`,
    });
  }

  const columns: Column<Resident>[] = [
    {
      key: "account",
      header: "Akun Warga & Kontak",
      cell: (resident) => {
        const displayEmail = resident.email || resident.detail?.email;
        return (
          <div className="flex items-center gap-3">
            <Avatar initials={getInitials(resident.name)} tone="navy" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(resident.id)}
                  className="cursor-pointer text-left font-semibold text-ink hover:text-primary hover:underline"
                >
                  {resident.name}
                </button>
                <Badge tone={resident.status === "aktif" ? "green" : "darkred"}>
                  {resident.status === "aktif" ? "Aktif" : "BARU REGISTRASI"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                <span className="flex items-center gap-1">
                  <Phone className="size-3" aria-hidden="true" /> {resident.phone}
                </span>
                {displayEmail && displayEmail !== "-" && (
                  <span className="flex items-center gap-1">
                    <Mail className="size-3" aria-hidden="true" /> {displayEmail}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "unit",
      header: "Unit / Blok / Alamat",
      cell: (resident) => (
        <div>
          <p className="font-semibold text-ink">{resident.block}</p>
          <p className="text-xs text-muted">{resident.number}</p>
        </div>
      ),
    },
    {
      key: "family",
      header: "Anggota Keluarga",
      cell: (resident) => (
        <div>
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <Users className="size-3.5 text-muted" aria-hidden="true" /> {resident.memberCount} jiwa
          </p>
          <p className="text-xs text-muted">{resident.memberSummary}</p>
        </div>
      ),
    },
    {
      key: "payment",
      header: "Status Pembayaran",
      cell: (resident) => {
        const { className, icon: Icon } = paymentPill[resident.payment.state];
        return (
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", className)}>
            <Icon className="size-3.5" aria-hidden="true" /> {resident.payment.label}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: <span className="sr-only">Aksi</span>,
      cell: (resident) =>
        resident.status === "baru_registrasi" ? (
          <Button
            size="sm"
            disabled={verifyingId === resident.id}
            onClick={() => handleVerify(resident)}
          >
            {verifyingId === resident.id ? "Memverifikasi..." : "Verifikasi Akun"}
          </Button>
        ) : null,
    },
  ];

  const totalCount = residents.length || totalAll;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <>
            <Badge tone="purple">• Cluster GateLand</Badge>
            <Badge tone="gray">• Database Warga Aktif</Badge>
          </>
        }
        title="Manajemen Data Penghuni"
        description="Kelola direktori warga, status kependudukan dan pembayaran, verifikasi akun registrasi, dan akses administrasi Cluster GateLand."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void handleRefresh()}
              disabled={isLoading}
              className="no-print"
            >
              <RefreshCw className={cn("size-4", isLoading && "animate-spin")} aria-hidden="true" />
              {isLoading ? "Memuat..." : "Muat Ulang"}
            </Button>
            <Button variant="outline" onClick={handleExportExcel} className="no-print">
              <Download className="size-4" aria-hidden="true" /> Ekspor Data (Excel)
            </Button>
            <Button
              onClick={() => {
                setAddError(null);
                setAddOpen(true);
              }}
            >
              <UserPlus className="size-4" aria-hidden="true" /> Tambah Penghuni Baru
            </Button>
          </>
        }
      />

      {notice && (
        <p
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-medium",
            notice.type === "error"
              ? "bg-red-50 text-red-800"
              : "bg-emerald-50 text-emerald-800",
          )}
        >
          {notice.text}
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer font-semibold underline">
            Tutup
          </button>
        </p>
      )}

      {/* filter & pencarian pakai debounce */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter("semua")}
            className={cn(
              "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition",
              activeFilter === "semua"
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
          >
            Semua Penghuni ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("verifikasi")}
            className={cn(
              "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition",
              activeFilter === "verifikasi"
                ? "bg-amber-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
          >
            Perlu Verifikasi ({pendingVerification})
          </button>
        </div>

        <label className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, WhatsApp, blok, atau unit..."
            className="w-full rounded-xl border border-line bg-white py-2 pr-3.5 pl-10 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      {/* state conditional: loading */}
      {status === "loading" && (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-16 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      )}

      {/* state conditional: error */}
      {status === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">
            {error ?? "Gagal memuat data penghuni."}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleRefresh()}
            className="mt-3"
          >
            Coba Lagi
          </Button>
        </div>
      )}

      {/* state conditional: empty */}
      {status === "empty" && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada data penghuni yang terdaftar.
          </p>
        </div>
      )}

      {/* state conditional: success */}
      {status === "success" && (
        <Card>
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-bold text-ink">Daftar Penghuni GateLand</h2>
              <Badge tone="purple">
                Menampilkan {visible.length} dari {totalCount} Penghuni
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
            >
              {sortDirection === "desc" ? (
                <ArrowUpZA className="size-4" aria-hidden="true" />
              ) : (
                <ArrowDownAZ className="size-4" aria-hidden="true" />
              )}
              Urutkan Unit
            </Button>
          </div>

          <Table
            columns={columns}
            rows={visible}
            getRowKey={(resident) => resident.id}
            caption="Daftar penghuni Cluster GateLand"
            emptyMessage="Tidak ditemukan penghuni yang cocok dengan filter atau kata kunci."
          />
        </Card>
      )}

      <AddResidentModal
        open={addOpen}
        onClose={() => {
          setAddError(null);
          setAddOpen(false);
        }}
        onSubmit={handleAdd}
        unitOptions={unitOptions}
        error={addError}
        submitting={isAdding}
      />
      <ResidentDetailModal resident={selected} onClose={() => setSelectedId(null)} />
    </div>
  );
}
