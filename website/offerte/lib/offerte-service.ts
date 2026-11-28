import { db } from "@/offerte/db";
import { offertes } from "@/offerte/db/schema";

export async function saveOfferte(
  email: string,
  type: string,
  data: Record<string, any>,
) {
  return await db.insert(offertes).values({
    email,
    data: {
      type,
      configuratie: data,
      createdAt: new Date().toISOString(),
    },
  });
}
