import { database } from "@/lib/db";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    await database().$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", database: "connected" },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
