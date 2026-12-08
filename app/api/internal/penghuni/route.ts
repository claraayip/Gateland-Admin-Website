import { NextRequest, NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import {
  createResident,
  getResidents,
  verifyResidentAccount,
  type CreateResidentInput,
} from "@/lib/services/penghuni.service";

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
    const residents = await getResidents(forceRefresh);
    return NextResponse.json(residents, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat daftar penghuni.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json(
      { message: "Sesi tidak valid atau telah berakhir." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as Partial<CreateResidentInput>;
    if (!body.name || !body.whatsapp || !body.block || !body.houseNumber) {
      return NextResponse.json(
        { message: "Nama, WhatsApp, blok, dan nomor rumah wajib diisi." },
        { status: 400 }
      );
    }

    const created = await createResident({
      name: body.name,
      whatsapp: body.whatsapp,
      block: body.block,
      houseNumber: body.houseNumber,
      email: body.email,
      occupancyStatus: body.occupancyStatus,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambahkan penghuni.";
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
    const body = (await request.json()) as { residentId?: string };
    if (!body.residentId) {
      return NextResponse.json(
        { message: "ID penghuni wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await verifyResidentAccount(body.residentId);
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memverifikasi penghuni.";
    return NextResponse.json({ message }, { status: 500 });
  }
}