import { createNeonAuth, type NeonAuth } from "@neondatabase/auth/next/server";
import { redirect } from "next/navigation";

let instance: NeonAuth | null = null;

export function getAuth(): NeonAuth {
  if (!instance) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    const secret = process.env.NEON_AUTH_COOKIE_SECRET;
    if (!baseUrl || !secret) throw new Error("Neon Auth environment is not configured");
    instance = createNeonAuth({ baseUrl, cookies: { secret } });
  }
  return instance;
}

export async function getUser() {
  const { data } = await getAuth().getSession();
  return data?.user ?? null;
}

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in");
  return user;
}
