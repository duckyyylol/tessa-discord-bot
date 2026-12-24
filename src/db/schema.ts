import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guilds = sqliteTable("guilds", {
  id: text().notNull().primaryKey(),
  responded: integer({mode: 'boolean'}).notNull().default(false)
});

export const color_claimers = sqliteTable("color_claimers", {
  user_id: text().notNull().primaryKey(),
  role_id: text().notNull(),
  color: integer().notNull(),
  left_server_at: integer()
});

export const color_whitelist = sqliteTable("color_whitelist", {
  user_id: text().notNull().primaryKey(),
})
