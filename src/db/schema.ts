import { randomUUID } from "crypto";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guilds = sqliteTable("guilds", {
  id: text().notNull().primaryKey(),
  responded: integer({mode: 'boolean'}).notNull().default(false),
  starboard_threshold: integer().notNull().default(5)
});

export const users = sqliteTable("users", {
  id: text().notNull().primaryKey(),
  starboard_authored: integer().notNull().default(0),
  starboard_voted: integer().notNull().default(0),
});

export const color_claimers = sqliteTable("color_claimers", {
  user_id: text().notNull().primaryKey(),
  role_id: text().notNull(),
  color: integer().notNull(),
  left_server_at: integer()
});

export const color_whitelist = sqliteTable("color_whitelist", {
  user_id: text().notNull().primaryKey(),
});

export const starred_messages = sqliteTable("starred_messages", {
  id: text().notNull().primaryKey(),
  channel_id: text().notNull(),
  author_id: text().notNull(),
  crossposted: integer({mode: "boolean"}).notNull().default(false),
  reactions: integer().notNull().default(0),
  crosspost_ready_at: integer(),
  remove_votes: integer().notNull().default(0),
  removed: integer({mode: "boolean"}).notNull().default(false)
});

export const star_emojis = sqliteTable("star_emojis", {
  uid: text().notNull().primaryKey().$defaultFn(randomUUID),
  name: text().notNull(),
  id: text(),
  animated: integer({mode: "boolean"}).default(false)
});

export const star_voters = sqliteTable("star_voters", {
  uid: text().notNull().primaryKey().$defaultFn(randomUUID),
  message_id: text().notNull(),
  user_id: text().notNull(),
});

export const star_blacklist = sqliteTable("star_blacklist", {
  uid: text().notNull().primaryKey().$defaultFn(randomUUID),
  user_id: text().notNull()
});

export const remove_voters = sqliteTable("remove_voters", {
  uid: text().notNull().primaryKey().$defaultFn(randomUUID),
  message_id: text().notNull(),
  user_id: text().notNull(),
});
