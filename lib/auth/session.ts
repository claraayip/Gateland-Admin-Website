import { cookies } from "next/headers";

export interface SessionUser {
  id: number | string;
  name: string;
  email: string;
  role: string;
}

interface BackendMeResponse {
  status?: string;
  data?: Partial<SessionUser>;
  user?: Partial<SessionUser>;
  id?: number | string;
  name?: string;
  email?: string;
  role?: string;
}

function decodeJwtPayload(token: string): SessionUser | null {
  try {
    const base64Payload = token.split(".")[1];
    if (!base64Payload) return null;

    const decoded = JSON.parse(
      Buffer.from(base64Payload, "base64url").toString("utf-8")
    ) as Partial<SessionUser>;

    return {
      id: decoded.id ?? "admin",
      name: decoded.name ?? "Bpk. Andi Putra Wijaya",
      email: decoded.email ?? "admin@gmail.com",
      role: decoded.role ?? "ADMIN",
    };
  } catch {
    return null;
  }
}

export async function getSessionToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("gateland_token");
    return token?.value || null;
  } catch {
    // Pada saat static build / prerender, cookies() belum tersedia
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getSessionToken();
  if (!token) {
    return null;
  }

  // Jika menggunakan token fallback lokal (saat backend offline), langsung decode payload
  if (token.endsWith(".offline")) {
    return decodeJwtPayload(token);
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const res = await fetch(`${apiUrl}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as BackendMeResponse;
      const rawUser = json.data ?? json.user ?? json;

      if (rawUser && (rawUser.email || rawUser.id)) {
        return {
          id: rawUser.id ?? "admin",
          name: rawUser.name ?? "Admin GateLand",
          email: rawUser.email ?? "admin@gmail.com",
          role: rawUser.role ?? "ADMIN",
        };
      }
    }
  } catch {
    // Backend offline
  }

  // Fallback decode JWT jika endpoint /api/auth/me tidak tersedia
  return decodeJwtPayload(token);
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED: Anda belum login atau sesi telah berakhir!");
  }

  const roleUpper = String(user.role).toUpperCase();
  if (roleUpper !== "ADMIN") {
    throw new Error("FORBIDDEN: Anda tidak memiliki akses admin website!");
  }

  return user;
}