"use client";

<<<<<<< Updated upstream
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownAZ,
  ArrowUpZA,
  Calendar,
  CircleCheck,
  Clock,
  Download,
  Mail,
  Phone,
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
import { getInitials } from "@/lib/format";
import { downloadExcelFile } from "@/lib/export";
import type { PaymentState, Resident } from "@/lib/types";
import { cn } from "@/lib/cn";
import { addResidentAction, verifyResidentAction } from "../actions";
=======
import React, { useCallback, useMemo, useState } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFilter } from "@/hooks/useFilter";
import { invalidateCacheByPrefix } from "@/lib/cache";
import type { Resident } from "@/lib/types";
import { AddResidentModal } from "./AddResidentModal";
import { ResidentDetailModal } from "./ResidentDetailModal";
>>>>>>> Stashed changes

interface PenghuniViewProps {
  initialResidents?: Resident[];
}

type ResidentFilterType = "all" | "unverified";

<<<<<<< Updated upstream
const paymentPill: Record<PaymentState, { className: string; icon: LucideIcon }> = {
  lunas: { className: "bg-emerald-50 text-emerald-700", icon: CircleCheck },
  belum_lunas: { className: "bg-red-50 text-red-700", icon: Clock },
  menunggu_verifikasi: { className: "bg-amber-50 text-amber-700", icon: Clock },
  belum_ada_tagihan: { className: "bg-slate-100 text-slate-700", icon: Wallet },
};

export function PenghuniView({ initialResidents, totalAll, unitOptions, period }: PenghuniViewProps) {
  const router = useRouter();
  const [residents, setResidents] = useState(initialResidents);
  const [prevInitial, setPrevInitial] = useState(initialResidents);
  const [filter, setFilter] = useState<Filter>("semua");
  const [query, setQuery] = useState("");
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (initialResidents !== prevInitial) {
    setPrevInitial(initialResidents);
    setResidents(initialResidents);
  }

  // Polling periodik agar warga yang baru registrasi di aplikasi mobile langsung tampil di web admin
  useEffect(() => {
    if (addOpen || selectedId !== null) return;
    const timer = setInterval(() => {
      router.refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [addOpen, selectedId, router]);

  const pendingVerification = residents.filter((resident) => resident.status === "baru_registrasi").length;
  const selected = residents.find((resident) => resident.id === selectedId) ?? null;

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const filtered = residents.filter((resident) => {
      if (filter === "verifikasi" && resident.status !== "baru_registrasi") return false;
      if (!keyword) return true;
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
    });
    if (!sortDirection) return filtered;
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort(
      (a, b) =>
        `${a.block} ${a.number}`.localeCompare(`${b.block} ${b.number}`, "id", { numeric: true }) * factor,
    );
  }, [residents, filter, query, sortDirection]);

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

    setResidents((list) => [created, ...list]);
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

    setResidents((list) =>
      list.map((item) => (item.id === resident.id ? { ...item, status: "aktif" } : item)),
    );
    setNotice({
      type: "success",
      text: `Akun ${resident.name} berhasil diverifikasi.`,
    });
    router.refresh();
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
=======
async function fetchResidentsFromInternalApi(
  signal: AbortSignal
): Promise<Resident[]> {
  const response = await fetch("/api/internal/penghuni", {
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

export function PenghuniView({ initialResidents }: PenghuniViewProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedResident, setSelectedResident] = useState<Resident | null>(
    null
  );
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
>>>>>>> Stashed changes

  const fetcher = useCallback(
    (signal: AbortSignal) => fetchResidentsFromInternalApi(signal),
    []
  );

  const {
    data: residentsData,
    status,
    error,
    isLoading,
    refetch,
  } = useAsyncData<Resident[]>(fetcher, {
    initialData: initialResidents,
  });

  const sortedResidents = useMemo(() => {
    const list = residentsData ?? [];
    return [...list].sort((a, b) => {
      const blockCompare = a.block.localeCompare(b.block, "id", {
        numeric: true,
      });
      if (blockCompare !== 0) return blockCompare;
      return a.houseNumber.localeCompare(b.houseNumber, "id", {
        numeric: true,
      });
    });
  }, [residentsData]);

  const searchPredicate = useCallback((resident: Resident, query: string) => {
    const houseCode = `${resident.block}${resident.houseNumber}`.toLowerCase();
    return (
      resident.name.toLowerCase().includes(query) ||
      resident.whatsapp.toLowerCase().includes(query) ||
      resident.block.toLowerCase().includes(query) ||
      resident.houseNumber.toLowerCase().includes(query) ||
      houseCode.includes(query)
    );
  }, []);

  const filterPredicate = useCallback(
    (resident: Resident, activeFilter: ResidentFilterType) => {
      if (activeFilter === "unverified") {
        return !resident.isVerified;
      }
      return true;
    },
    []
  );

  const {
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    filteredItems: filteredResidents,
  } = useFilter<Resident, ResidentFilterType>({
    items: sortedResidents,
    initialFilter: "all",
    searchPredicate,
    filterPredicate,
  });

  const handleRefresh = useCallback(async () => {
    invalidateCacheByPrefix("penghuni:");
    await refetch();
  }, [refetch]);

  const handleVerifyResident = async (residentId: string) => {
    setVerifyingId(residentId);
    setMutationError(null);

    try {
      const response = await fetch("/api/internal/penghuni", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ residentId }),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(errBody.message ?? "Gagal memverifikasi penghuni.");
      }

      await handleRefresh();
    } catch (err) {
      setMutationError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat verifikasi."
      );
    } finally {
      setVerifyingId(null);
    }
  };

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

  return (
    <div className="space-y-6">
<<<<<<< Updated upstream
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
=======
      {/* Header & Tombol Aksi */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Penghuni</h1>
          <p className="text-sm text-slate-500">
            Kelola direktori warga, unit rumah, dan verifikasi akun aplikasi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isLoading}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {isLoading ? "Memuat..." : "Muat Ulang"}
>>>>>>> Stashed changes
          </button>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Tambah Penghuni
          </button>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeFilter === "all"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Semua Penghuni ({sortedResidents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("unverified")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeFilter === "unverified"
                ? "bg-amber-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Perlu Verifikasi (
            {sortedResidents.filter((r) => !r.isVerified).length})
          </button>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama, WhatsApp, blok, atau no. rumah..."
          className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:w-72"
        />
      </div>

      {mutationError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {mutationError}
        </div>
      )}

      {/* State: Loading */}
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

<<<<<<< Updated upstream
      <Card>
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-bold text-ink">Daftar Penghuni GateLand</h2>
            <Badge tone="purple">
              Menampilkan {visible.length} dari {totalAll} Penghuni
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortDirection((current) => (current === "asc" ? "desc" : "asc"))}
=======
      {/* State: Error */}
      {status === "error" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">
            {error ?? "Gagal memuat data penghuni."}
          </p>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
>>>>>>> Stashed changes
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* State: Empty */}
      {status === "empty" && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada data penghuni yang terdaftar.
          </p>
        </div>
      )}

      {/* State: Success */}
      {status === "success" && (
        <>
          {filteredResidents.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Tidak ditemukan penghuni yang cocok dengan filter atau kata kunci.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Nama Penghuni</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResidents.map((resident) => (
                    <tr key={resident.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        Blok {resident.block} No. {resident.houseNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {resident.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {resident.whatsapp}
                      </td>
                      <td className="px-4 py-3">
                        {resident.isVerified ? (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            Terverifikasi
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            Menunggu Verifikasi
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!resident.isVerified && (
                            <button
                              type="button"
                              disabled={verifyingId === resident.id}
                              onClick={() =>
                                void handleVerifyResident(resident.id)
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {verifyingId === resident.id
                                ? "Memproses..."
                                : "Verifikasi"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedResident(resident)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Modal Tambah & Detail */}
      {isAddOpen && (
        <AddResidentModal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          onSuccess={async () => {
            setIsAddOpen(false);
            await handleRefresh();
          }}
        />
      )}

<<<<<<< Updated upstream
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
=======
      {selectedResident && (
        <ResidentDetailModal
          resident={selectedResident}
          isOpen={Boolean(selectedResident)}
          onClose={() => setSelectedResident(null)}
        />
      )}
>>>>>>> Stashed changes
    </div>
  );
}