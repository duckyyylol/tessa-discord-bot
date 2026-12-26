import { eq } from "drizzle-orm";
import { db } from ".";
import { users } from "./schema";

export const getUser = (id: string): typeof users.$inferInsert | null => {
  return db.select().from(users).where(eq(users.id, id)).get() || null;
}

export const ensureUser = (id: string): typeof users.$inferInsert => {
  const existing = db.select().from(users).where(eq(users.id, id)).get() || null;
  if(!existing) return db.insert(users).values({id}).returning().get();
  return existing;
}

export const updateUser = (id: string, data: Partial<typeof users.$inferInsert>): typeof users.$inferInsert => {
  const existing = db.select().from(users).where(eq(users.id, id)).get() || null;
  if(!existing) return db.insert(users).values({id, ...data}).returning().get();
  return db.update(users).set(data).where(eq(users.id, id)).returning().get();
}

export const deleteUser = (id: string): typeof users.$inferInsert | null => {
  const existing = getUser(id);
  if(!existing) return null;
  return db.delete(users).where(eq(users.id, id)).returning().get();
}
