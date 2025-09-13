import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  boolean,
  integer,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth and profile data
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  
  // Profile setup fields
  skinType: varchar("skin_type"), // dry, oily, combination, normal, sensitive
  skinConcerns: text("skin_concerns").array(), // acne, pores, wrinkles, firmness, pigmentation, redness, dullness, texture, dehydration
  birthYear: integer("birth_year"),
  birthMonth: integer("birth_month"),
  country: varchar("country"),
  state: varchar("state"),
  city: varchar("city"),
  
  // Status fields
  profileCompleted: boolean("profile_completed").default(false),
  isAdmin: boolean("is_admin").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products table for beauty products to be tested
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(), // skincare, makeup
  targetSkinTypes: text("target_skin_types").array(),
  targetConcerns: text("target_concerns").array(),
  imageUrl: varchar("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Campaigns table for product testing campaigns
export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  name: varchar("name").notNull(),
  description: text("description"),
  status: varchar("status").notNull().default("active"), // active, paused, completed
  testingPeriodDays: integer("testing_period_days").default(14),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Campaign assignments linking users to campaigns
export const campaignAssignments = pgTable("campaign_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default("invited"), // invited, accepted, shipping_confirmed, in_progress, review_submitted, completed
  shippingAddress: jsonb("shipping_address"),
  assignedAt: timestamp("assigned_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  shippingConfirmedAt: timestamp("shipping_confirmed_at"),
  reviewSubmittedAt: timestamp("review_submitted_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reviews table for submitted product reviews
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignmentId: varchar("assignment_id").notNull().references(() => campaignAssignments.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  
  // Rating and recommendation
  overallRating: integer("overall_rating").notNull(),
  recommendation: varchar("recommendation").notNull(), // definitely, probably, maybe, no
  
  // Detailed review data (stored as JSONB for flexibility)
  reviewData: jsonb("review_data").notNull(),
  
  // Text review
  overallReview: text("overall_review").notNull(),
  
  // Photo URLs
  photoUrls: text("photo_urls").array(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  campaignAssignments: many(campaignAssignments),
  reviews: many(reviews),
}));

export const productsRelations = relations(products, ({ many }) => ({
  campaigns: many(campaigns),
  reviews: many(reviews),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  product: one(products, {
    fields: [campaigns.productId],
    references: [products.id],
  }),
  assignments: many(campaignAssignments),
}));

export const campaignAssignmentsRelations = relations(campaignAssignments, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignAssignments.campaignId],
    references: [campaigns.id],
  }),
  user: one(users, {
    fields: [campaignAssignments.userId],
    references: [users.id],
  }),
  review: one(reviews, {
    fields: [campaignAssignments.id],
    references: [reviews.assignmentId],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  assignment: one(campaignAssignments, {
    fields: [reviews.assignmentId],
    references: [campaignAssignments.id],
  }),
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignAssignmentSchema = createInsertSchema(campaignAssignments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Profile setup schema
export const profileSetupSchema = z.object({
  skinType: z.enum(["dry", "oily", "combination", "normal", "sensitive"]),
  skinConcerns: z.array(z.enum(["acne", "pores", "wrinkles", "firmness", "pigmentation", "redness", "dullness", "texture", "dehydration"])).max(3),
  birthYear: z.number().optional(),
  birthMonth: z.number().min(1).max(12).optional(),
  country: z.string().min(1),
  state: z.string(),
  city: z.string(),
});

// Shipping address schema
export const shippingAddressSchema = z.object({
  fullName: z.string().min(1),
  streetAddress: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  zipCode: z.string().min(1),
});

// Review submission schema
export const reviewSubmissionSchema = z.object({
  overallRating: z.number().min(1).max(5),
  recommendation: z.enum(["definitely", "probably", "maybe", "no"]),
  reviewData: z.object({
    colorPayoff: z.string().optional(),
    longevity: z.string().optional(),
    textureDescription: z.string().optional(),
  }),
  overallReview: z.string().min(10),
  photoUrls: z.array(z.string()).optional(),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type CampaignAssignment = typeof campaignAssignments.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type ProfileSetup = z.infer<typeof profileSetupSchema>;
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;
export type ReviewSubmission = z.infer<typeof reviewSubmissionSchema>;
