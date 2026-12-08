import { NextRequest, NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import {
  getDashboardData,
  verifyPaymentById,
} from "@/lib/services/dashboard.service";

export async function GET(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json(
      { message: "Sesi tidak valid atau telah berakhir." },
      { status: 401 }
    );
  }

  try {
    const forceRefresh =
      request.nextUrl.searchParams.get("refresh") === "true";
    const data = await getDashboardData(forceRefresh);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil data dashboard.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json(
      { message: "Sesi tidak valid atau telah berakhir." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      paymentId?: string;
      action?: "approve" | "reject";
      notes?: string;
    };

    if (!body.paymentId || !body.action) {
      return NextResponse.json(
        { message: "Parameter paymentId dan action wajib diisi." },
        { status: 400 }
      );
    }

    const result = await verifyPaymentById(
      body.paymentId,
      body.action,
      body.notes
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memverifikasi pembayaran.";
    return NextResponse.json({ message }, { status: 500 });
  }
}