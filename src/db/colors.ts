import { eq } from "drizzle-orm";
import { db } from "."
import { color_claimers, color_whitelist } from "./schema"
import { constants } from "../constants";

export const getHowManyClaimedColors = (): number => {
  return getAllClaimedColors().length;
}

export const getAllClaimedColors = (): (typeof color_claimers.$inferInsert)[] => {
  return db.select().from(color_claimers).all() || [];
}

export const getColorClaimByUserId = (id: string): typeof color_claimers.$inferInsert | null => {
  return db.select().from(color_claimers).where(eq(color_claimers.user_id, id)).get() || null;
}

export const getColorClaimByRoleId = (id: string): typeof color_claimers.$inferInsert | null => {
  return db.select().from(color_claimers).where(eq(color_claimers.role_id, id)).get() || null;
}

export const createColorClaim = (data: typeof color_claimers.$inferInsert): typeof color_claimers.$inferInsert => {
  const existing = getColorClaimByUserId(data.user_id);
  if(existing) return existing;
  return db.insert(color_claimers).values(data).returning().get();
}

export const updateColorClaim = (data: Partial<typeof color_claimers.$inferInsert>): typeof color_claimers.$inferInsert => {
  const existing = getColorClaimByUserId(data.user_id) || getColorClaimByRoleId(data.role_id) || null;
  if(!existing && data.color && data.role_id && data.user_id) return createColorClaim(data as typeof color_claimers.$inferInsert);
  return db.update(color_claimers).set({...data, user_id: existing.user_id }).where(eq(color_claimers.user_id, existing.user_id)).returning().get();
}

export const deleteColorClaim = (id: string): typeof color_claimers.$inferInsert | null => {
  const existing = getColorClaimByUserId(id) || getColorClaimByRoleId(id) || null;
  if(!existing) return null;
  return db.delete(color_claimers).where(eq(color_claimers.user_id, existing.user_id)).returning().get();
}

export const userCanClaimColors = (user_id: string): boolean => {
  if(getHowManyClaimedColors() < constants.max_claimed_colors) return true;
  return (getColorWhitelistEntry(user_id) || getColorClaimByUserId(user_id)) ? true : false;
}

export const getAllColorWhitelists = (): (typeof color_whitelist.$inferInsert)[] => {
  return db.select().from(color_whitelist).all() || [];
}

export const getColorWhitelistEntry = (user_id: string): typeof color_whitelist.$inferInsert | null => {
  return db.select().from(color_whitelist).where(eq(color_whitelist.user_id, user_id)).get() || null;
}

export const whitelistColorClaimer = (user_id: string): typeof color_whitelist.$inferInsert => {
  const existing = getColorWhitelistEntry(user_id);
  if(!existing) return db.insert(color_whitelist).values({user_id}).returning().get();
  return existing;
}

export const removeColorWhitelist = (user_id: string): typeof color_whitelist.$inferInsert | null => {
  const existing = getColorWhitelistEntry(user_id);
  if(existing) return db.delete(color_whitelist).where(eq(color_whitelist.user_id, user_id)).returning().get();
  return null;
}
