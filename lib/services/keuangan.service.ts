import { apiFetch } from "@/lib/api";
import { formatPeriodNow } from "./keuangan-helpers";
import type { IuranPost, PosRealization, Transaction } from "@/lib/types";

interface BackendUserRow {
  id: number;
  name: string;
  role: string;
}

interface BackendBillRow {
  id: number;
  userId?: number | null;
  residentName: string;
  unit: string;
  month: string;
  description?: string | null;
  amount: number;
  status: "UNPAID" | "PAID" | string;
  dueDate?: string | null;
  createdAt?: string;
}

interface BackendPaymentRow {
  id: string;
  residentName: string;
  unit: string;
  postName: string;
  amount: number;
  channel: string;
  status?: string;
  submittedAgo: string;
  paidAt?: string | null;
}

interface BackendPaymentsResponse {
  data?: BackendPaymentRow[];
  summary?: {
    totalCollected?: number;
    settledCount?: number;
    unpaidCount?: number;
    unpaidAmount?: number;
    paidBillsCount?: number;
    totalBilledAmount?: number;
    totalBillsCount?: number;
  };
}

export interface LiveIuranData {
  period: string;
  registeredResidentsCount: number;
  periodTarget: number;
  periodCollected: number;
  mandatoryPostsCount: number;
  incidentalPostsCount: number;
  hasBills: boolean;
  posts: IuranPost[];
}

export interface LiveLaporanData {
  period: string;
  registeredResidentsCount: number;
  cashIn: number;
  allocations: number;
  cashBalance: number;
  realizations: PosRealization[];
  transactions: Transaction[];
}

// kelompokkan tagihan riil dari database berdasarkan nama bulan/tagihan & nominal
function groupBillsByPost(bills: BackendBillRow[]) {
  const groups = new Map<
    string,
    {
      title: string;
      description: string | null;
      amount: number;
      dueDate: string | null;
      totalCount: number;
      paidCount: number;
      targetSum: number;
      collectedSum: number;
    }
  >();

  for (const bill of bills) {
    const key = `${bill.month}::${bill.amount}`;
    const existing = groups.get(key);
    const isPaid = bill.status === "PAID";

    if (existing) {
      existing.totalCount += 1;
      existing.targetSum += bill.amount;
      if (isPaid) {
        existing.paidCount += 1;
        existing.collectedSum += bill.amount;
      }
      if (!existing.description && bill.description) {
        existing.description = bill.description;
      }
      if (!existing.dueDate && bill.dueDate) {
        existing.dueDate = bill.dueDate;
      }
    } else {
      groups.set(key, {
        title: bill.month,
        description: bill.description ?? null,
        amount: bill.amount,
        dueDate: bill.dueDate ?? null,
        totalCount: 1,
        paidCount: isPaid ? 1 : 0,
        targetSum: bill.amount,
        collectedSum: isPaid ? bill.amount : 0,
      });
    }
  }

  return Array.from(groups.entries());
}

export async function getLiveIuranData(): Promise<LiveIuranData> {
  const period = formatPeriodNow();
  let registeredResidentsCount = 0;
  let periodTarget = 0;
  let periodCollected = 0;
  let hasBills = false;

  try {
    const [usersRes, paymentsRes, billsRes] = await Promise.all([
      apiFetch<BackendUserRow[]>("/api/users").catch(() => ({ data: [] as BackendUserRow[] })),
      apiFetch<BackendPaymentsResponse>("/api/payments/admin/list", { requireAuth: false }).catch(() => ({ data: undefined })),
      apiFetch<BackendBillRow[]>("/api/payments/bills", { requireAuth: false }).catch(() => ({ data: [] as BackendBillRow[] })),
    ]);

    const users = Array.isArray(usersRes.data)
      ? usersRes.data.filter((u) => String(u.role).toUpperCase() !== "ADMIN")
      : [];
    registeredResidentsCount = users.length;

    const bills = Array.isArray(billsRes.data) ? billsRes.data : [];
    hasBills = bills.length > 0;
    periodTarget = bills.reduce((sum, b) => sum + b.amount, 0);

    const summary = paymentsRes.data?.summary;
    periodCollected = summary?.totalCollected ?? 0;

    const groupedBills = groupBillsByPost(bills);
    const posts: IuranPost[] = groupedBills.map(([key, group], index) => {
      const pct = group.totalCount > 0 ? Math.round((group.paidCount / group.totalCount) * 100) : 0;
      const allPaid = group.paidCount >= group.totalCount && group.totalCount > 0;

      return {
        id: `bill-post-${index}-${key}`,
        title: group.title,
        icon: "shield",
        accent: "indigo",
        description: group.description || "Tagihan iuran warga Cluster GateLand.",
        badges: [
          { label: "Tagihan Aktif", tone: "indigo" },
          { label: allPaid ? "Lunas" : "Berjalan", tone: allPaid ? "green" : "gray" },
        ],
        price: group.amount,
        priceUnit: "/ penghuni",
        details: [
          {
            label: "Sasaran Tagihan",
            value: `${group.totalCount} Penghuni`,
          },
          {
            label: "Jatuh Tempo",
            value: group.dueDate || "Sesuai jadwal",
          },
          {
            label: "Terkumpul",
            value: `${group.paidCount} / ${group.totalCount} Penghuni (${pct}%)`,
            positive: group.paidCount > 0,
          },
          {
            label: "Metode Bayar",
            value: "QRIS / Transfer",
          },
        ],
        actions: [{ label: "Rincian", icon: "eye" }],
      };
    });

    return {
      period,
      registeredResidentsCount,
      periodTarget,
      periodCollected,
      mandatoryPostsCount: posts.length,
      incidentalPostsCount: 0,
      hasBills,
      posts,
    };
  } catch {
    return {
      period,
      registeredResidentsCount,
      periodTarget: 0,
      periodCollected: 0,
      mandatoryPostsCount: 0,
      incidentalPostsCount: 0,
      hasBills: false,
      posts: [],
    };
  }
}

export async function getLiveLaporanData(): Promise<LiveLaporanData> {
  const period = formatPeriodNow();
  let registeredResidentsCount = 0;
  let cashIn = 0;
  const allocations = 0;
  let realizations: PosRealization[] = [];
  let transactions: Transaction[] = [];

  try {
    const [usersRes, paymentsRes, billsRes] = await Promise.all([
      apiFetch<BackendUserRow[]>("/api/users").catch(() => ({ data: [] as BackendUserRow[] })),
      apiFetch<BackendPaymentsResponse>("/api/payments/admin/list", { requireAuth: false }).catch(() => ({ data: undefined })),
      apiFetch<BackendBillRow[]>("/api/payments/bills", { requireAuth: false }).catch(() => ({ data: [] as BackendBillRow[] })),
    ]);

    const users = Array.isArray(usersRes.data)
      ? usersRes.data.filter((u) => String(u.role).toUpperCase() !== "ADMIN")
      : [];
    registeredResidentsCount = users.length;

    const bills = Array.isArray(billsRes.data) ? billsRes.data : [];
    const paymentList = Array.isArray(paymentsRes.data?.data) ? paymentsRes.data!.data! : [];
    const settledTx = paymentList.filter((t) => t.status === "SETTLEMENT");
    cashIn = settledTx.reduce((sum, t) => sum + t.amount, 0);

    // rekap realisasi murni dari tagihan yang benar-benar ada di database
    const groupedBills = groupBillsByPost(bills);
    realizations = groupedBills.map(([key, g], idx) => {
      const pct = g.targetSum > 0 ? Math.round((g.collectedSum / g.targetSum) * 100) : 0;
      return {
        id: `real-${idx}-${key}`,
        name: g.title,
        tariffLabel: `${g.totalCount} Tagihan`,
        target: g.targetSum,
        collected: g.collectedSum,
        paidKK: g.paidCount,
        totalKK: g.totalCount,
        statusLabel: `${pct}% Terealisasi`,
        statusTone: pct >= 100 ? "green" : "indigo",
      };
    });

    // mutasi kas murni dari transaksi lunas di database
    transactions = settledTx.map((t) => ({
      id: t.id,
      date: t.submittedAgo.replace(/^Lunas\s*•\s*/i, ""),
      description: `Pembayaran ${t.residentName} (${t.unit})`,
      post: t.postName || "Iuran Warga",
      account: t.channel,
      amount: t.amount,
      verification: "Lunas",
    }));
  } catch {
    realizations = [];
    transactions = [];
  }

  return {
    period,
    registeredResidentsCount,
    cashIn,
    allocations,
    cashBalance: cashIn - allocations,
    realizations,
    transactions,
  };
}
