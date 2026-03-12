import { pgTable, serial, text, real, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const portfolioAssetsTable = pgTable("portfolio_assets", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  assetName: text("asset_name").notNull(),
  assetType: text("asset_type").notNull(),
  symbol: text("symbol").notNull(),
  quantity: real("quantity").notNull(),
  buyPrice: real("buy_price").notNull(),
  currentPrice: real("current_price").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPortfolioAssetSchema = createInsertSchema(portfolioAssetsTable).omit({
  id: true,
  createdAt: true,
  currentPrice: true,
  userId: true,
});

export type InsertPortfolioAsset = z.infer<typeof insertPortfolioAssetSchema>;
export type PortfolioAsset = typeof portfolioAssetsTable.$inferSelect;
