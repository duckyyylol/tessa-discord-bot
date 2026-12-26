import { and, eq } from "drizzle-orm";
import { db } from ".";
import { remove_voters, star_blacklist, star_emojis, star_voters, starred_messages } from "./schema";
import { APIPartialEmoji } from "discord.js";
import { ensureUser, updateUser } from "./users";

export const ensureStarboardEntry = (messageId: string, channelId: string, authorId: string): typeof starred_messages.$inferInsert | null => {
  const existing = db.select().from(starred_messages).where(eq(starred_messages.id, messageId)).get() || null;
  if(!existing) return db.insert(starred_messages).values({id: messageId, channel_id: channelId, author_id: authorId}).returning().get();
  return existing;
}

export const getStarboardEntry = (messageId: string): typeof starred_messages.$inferInsert | null => {
  return db.select().from(starred_messages).where(eq(starred_messages.id, messageId)).get() || null;
}

export const getAllStarboardEntries = (): (typeof starred_messages.$inferInsert)[] => {
  return db.select().from(starred_messages).all() || [];
}

export const updateStarboardEntry = (messageId: string, channelId: string, authorId: string, data: Partial<typeof starred_messages.$inferInsert>): typeof starred_messages.$inferInsert => {
  const existing = ensureStarboardEntry(messageId, channelId, authorId);
  if(!existing?.crossposted && data?.crossposted) {
    const dbUser = ensureUser(authorId);
    updateUser(dbUser.id, {starboard_authored: (dbUser?.starboard_authored || 0) + 1});
  }
  return db.update(starred_messages).set(data).where(eq(starred_messages.id, existing.id)).returning().get();
}

export const deleteStarboardEntry = (messageId: string): typeof starred_messages.$inferInsert | null => {
  const existing = getStarboardEntry(messageId);
  if(!existing) return null;
  return db.delete(starred_messages).where(eq(starred_messages.id, messageId)).returning().get();
}

export const getStarboardEmoji = (emoji: APIPartialEmoji): typeof star_emojis.$inferInsert | null => {
  let existing = null;
  if(emoji?.id) existing = db.select().from(star_emojis).where(eq(star_emojis.id, emoji.id)).get() || null;
  if(!existing && emoji?.name) existing = db.select().from(star_emojis).where(eq(star_emojis.name, emoji.name)).get() || null;
  return existing;
}

export const getStarboardEmojiByUid = (uid: string): typeof star_emojis.$inferInsert | null => {
  return db.select().from(star_emojis).where(eq(star_emojis.uid, uid)).get() || null;
}

export const getAllStarboardEmojis = (): (typeof star_emojis.$inferInsert)[] => {
  return db.select().from(star_emojis).all() || [];
}

export const addStarboardEmoji = (emoji: APIPartialEmoji): typeof star_emojis.$inferInsert => {
  const existing = getStarboardEmoji(emoji);
  if(existing) return existing;
  return db.insert(star_emojis).values(emoji).returning().get();
}

export const removeStarboardEmoji = (emoji: APIPartialEmoji): typeof star_emojis.$inferInsert | null => {
  const existing = getStarboardEmoji(emoji);
  if(!existing) return null;
  return db.delete(star_emojis).where(eq(star_emojis.uid, existing.uid)).returning().get();
}

export const emojiIsStarboardEmoji = (emoji: APIPartialEmoji): boolean => {
  const existing = getStarboardEmoji(emoji);
  return existing ? true : false;
}

export const getVoter = (user_id: string, message_id: string): typeof star_voters.$inferInsert | null => {
  return db.select().from(star_voters).where(and(eq(star_voters.message_id, message_id), eq(star_voters.user_id, user_id))).get() || null;
}

export const ensureVoter = (user_id: string, message_id: string): typeof star_voters.$inferInsert => {
  const existing = db.select().from(star_voters).where(and(eq(star_voters.message_id, message_id), eq(star_voters.user_id, user_id))).get() || null;
  if(!existing) return db.insert(star_voters).values({user_id, message_id}).returning().get();
  return existing;
}

export const deleteVoter = (user_id: string, message_id: string): typeof star_voters.$inferInsert | null => {
  const existing = getVoter(user_id, message_id);
  if(!existing) return null;
  return db.delete(star_voters).where(and(eq(star_voters.message_id, message_id), eq(star_voters.user_id, user_id))).returning().get() || null;
}

export const userHasStarred = (user_id: string, message_id: string): boolean => {
  return getVoter(user_id, message_id) ? true : false;
}

export const pruneVoters = (message_id: string): (typeof star_voters.$inferInsert)[] => {
  for(const voter of db.select().from(star_voters).all() || []) {
    const dbUser = ensureUser(voter.user_id);
    updateUser(dbUser.id, {starboard_voted: (dbUser?.starboard_voted || 0) + 1});
  }
  return db.delete(star_voters).where(eq(star_voters.message_id, message_id)).returning().all() || [];
}

export const canAuthorBeStarred = (user_id: string): boolean => {
  return getBlacklist(user_id) ? false : true;
}

export const getBlacklist = (user_id: string): typeof star_blacklist.$inferInsert | null => {
  return db.select().from(star_blacklist).where(eq(star_blacklist.user_id, user_id)).get() || null;
}

export const blacklistUser = (user_id: string): typeof star_blacklist.$inferInsert => {
  const existing = getBlacklist(user_id);
  if(!existing) return db.insert(star_blacklist).values({user_id}).returning().get();
  return existing;
}

export const whitelistUser = (user_id: string): typeof star_blacklist.$inferInsert | null => {
  const existing = getBlacklist(user_id);
  if(!existing) return null;
  return db.delete(star_blacklist).where(eq(star_blacklist.user_id, user_id)).returning().get();
}


export const getRemoveVoter = (user_id: string, message_id: string): typeof remove_voters.$inferInsert | null => {
  return db.select().from(remove_voters).where(and(eq(remove_voters.message_id, message_id), eq(remove_voters.user_id, user_id))).get() || null;
}

export const ensureRemoveVoter = (user_id: string, message_id: string): typeof remove_voters.$inferInsert => {
  const existing = db.select().from(remove_voters).where(and(eq(remove_voters.message_id, message_id), eq(remove_voters.user_id, user_id))).get() || null;
  if(!existing) return db.insert(remove_voters).values({user_id, message_id}).returning().get();
  return existing;
}

export const deleteRemoveVoter = (user_id: string, message_id: string): typeof remove_voters.$inferInsert | null => {
  const existing = getRemoveVoter(user_id, message_id);
  if(!existing) return null;
  return db.delete(remove_voters).where(and(eq(remove_voters.message_id, message_id), eq(remove_voters.user_id, user_id))).returning().get() || null;
}

export const userHasVotedToRemove = (user_id: string, message_id: string): boolean => {
  return getRemoveVoter(user_id, message_id) ? true : false;
}

export const pruneRemoveVoters = (message_id: string): (typeof remove_voters.$inferInsert)[] => {
  return db.delete(remove_voters).where(eq(remove_voters.message_id, message_id)).returning().all() || [];
}
