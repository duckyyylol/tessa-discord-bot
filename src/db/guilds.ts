import { eq } from "drizzle-orm";
import { db } from ".";
import { guilds } from "./schema";

export const ensureGuild = (id: string): typeof guilds.$inferInsert => {
  const existing = db.select().from(guilds).where(eq(guilds.id, id)).get() || null;
  if(!existing) return db.insert(guilds).values({id}).returning().get();
  return existing;
}

export const updateGuild = (id: string, data: Partial<typeof guilds.$inferInsert>): typeof guilds.$inferInsert => {
  const existing = db.select().from(guilds).where(eq(guilds.id, id)).get() || null;
  if(!existing) return db.insert(guilds).values({id, ...data}).returning().get();
  return db.update(guilds).set(data).where(eq(guilds.id, id)).returning().get();
}
