import { getAuth } from "@/lib/auth";

type Ctx = { params: Promise<{ path: string[] }> };

const handle = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") => (req: Request, ctx: Ctx) =>
  getAuth().handler()[method](req, ctx);

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const DELETE = handle("DELETE");
export const PATCH = handle("PATCH");
