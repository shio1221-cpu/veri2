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
  
  // IHG-inspired fields for campaign discovery and application
  brand: varchar("brand").notNull(), // partner brand name
  region: varchar("region").notNull(), // geographic region
  perks: text("perks").array(), // campaign benefits/perks
  slotsTotal: integer("slots_total").notNull(), // total available slots
  slotsRemaining: integer("slots_remaining").notNull(), // remaining slots
  applicationStart: timestamp("application_start").notNull(), // application window start
  applicationEnd: timestamp("application_end").notNull(), // application window end
  bannerImageUrl: varchar("banner_image_url"), // hero image URL
  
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
export const usersRelations = relations(users, ({ one, many }) => ({
  campaignAssignments: many(campaignAssignments),
  reviews: many(reviews),
  communityPosts: many(communityPosts),
  communityComments: many(communityComments),
  userPoints: one(userPoints, {
    fields: [users.id],
    references: [userPoints.userId],
  }),
  pointTransactions: many(pointTransactions),
  userAchievements: many(userAchievements),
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

// Community Posts table
export const communityPosts = pgTable("community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  category: varchar("category").notNull(), // general, product-reviews, skincare-tips, ingredients, beginner-tips, troubleshooting
  tags: text("tags").array(),
  likes: integer("likes").default(0),
  commentsCount: integer("comments_count").default(0),
  isPublished: boolean("is_published").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Community Comments table
export const communityComments = pgTable("community_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  parentId: varchar("parent_id").references(() => communityComments.id),
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Community Post Likes table
export const communityPostLikes = pgTable("community_post_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Community Comment Likes table
export const communityCommentLikes = pgTable("community_comment_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  commentId: varchar("comment_id").notNull().references(() => communityComments.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Community relations
export const communityPostsRelations = relations(communityPosts, ({ one, many }) => ({
  author: one(users, {
    fields: [communityPosts.userId],
    references: [users.id],
  }),
  comments: many(communityComments),
  likes: many(communityPostLikes),
}));

export const communityCommentsRelations = relations(communityComments, ({ one, many }) => ({
  post: one(communityPosts, {
    fields: [communityComments.postId],
    references: [communityPosts.id],
  }),
  author: one(users, {
    fields: [communityComments.userId],
    references: [users.id],
  }),
  parent: one(communityComments, {
    fields: [communityComments.parentId],
    references: [communityComments.id],
  }),
  replies: many(communityComments),
  likes: many(communityCommentLikes),
}));

export const communityPostLikesRelations = relations(communityPostLikes, ({ one }) => ({
  post: one(communityPosts, {
    fields: [communityPostLikes.postId],
    references: [communityPosts.id],
  }),
  user: one(users, {
    fields: [communityPostLikes.userId],
    references: [users.id],
  }),
}));

export const communityCommentLikesRelations = relations(communityCommentLikes, ({ one }) => ({
  comment: one(communityComments, {
    fields: [communityCommentLikes.commentId],
    references: [communityComments.id],
  }),
  user: one(users, {
    fields: [communityCommentLikes.userId],
    references: [users.id],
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

// Campaign filter schema for discovery
export const campaignFiltersSchema = z.object({
  brand: z.string().optional(),
  region: z.string().optional(),
  category: z.string().optional(), // from product category
  skinType: z.string().optional(),
  status: z.string().optional(),
}).optional();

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
export type CampaignFilters = z.infer<typeof campaignFiltersSchema>;

// API DTO Types and Schemas
// These types match the shape of data returned by API endpoints (with string dates and nested structures)

// Product DTO schema for API responses (subset of product fields returned in campaign lists)
export const campaignProductDTOSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  targetSkinTypes: z.array(z.string()).nullable(),
  targetConcerns: z.array(z.string()).nullable(),
  imageUrl: z.string().nullable(),
});

// Campaign DTO schema for API responses (dates as strings, nested product)
export const campaignDTOSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  brand: z.string(),
  region: z.string(),
  perks: z.array(z.string()).nullable(),
  slotsTotal: z.number(),
  slotsRemaining: z.number(),
  applicationStart: z.string(), // ISO date string
  applicationEnd: z.string(),   // ISO date string
  bannerImageUrl: z.string().nullable(),
  status: z.string(),
  testingPeriodDays: z.number().nullable(),
  createdAt: z.string(),        // ISO date string
  product: campaignProductDTOSchema.nullable(),
});

// Campaign list response schema for paginated API responses
export const campaignListResponseSchema = z.object({
  campaigns: z.array(campaignDTOSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
});

// Campaign assignment DTO schema for API responses
export const campaignAssignmentDTOSchema = z.object({
  id: z.string(),
  campaignId: z.string(),
  userId: z.string(),
  status: z.string(),
  shippingAddress: z.any().nullable(),
  assignedAt: z.string(),
  acceptedAt: z.string().nullable(),
  shippingConfirmedAt: z.string().nullable(),
  reviewSubmittedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// User assignment with campaign details DTO schema
export const userCampaignAssignmentDTOSchema = campaignAssignmentDTOSchema.extend({
  campaign: campaignDTOSchema,
});

// API DTO Types
export type CampaignProductDTO = z.infer<typeof campaignProductDTOSchema>;
export type CampaignDTO = z.infer<typeof campaignDTOSchema>;
export type CampaignListResponse = z.infer<typeof campaignListResponseSchema>;
export type CampaignAssignmentDTO = z.infer<typeof campaignAssignmentDTOSchema>;
export type UserCampaignAssignmentDTO = z.infer<typeof userCampaignAssignmentDTOSchema>;

// Utility type to convert Date fields to strings (for API responses)
export type DateToString<T> = {
  [K in keyof T]: T[K] extends Date 
    ? string 
    : T[K] extends Date | null 
    ? string | null 
    : T[K] extends Date | undefined
    ? string | undefined
    : T[K];
};

// Community insert schemas
export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({
  id: true,
  likes: true,
  commentsCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCommunityCommentSchema = createInsertSchema(communityComments).omit({
  id: true,
  likes: true,
  createdAt: true,
  updatedAt: true,
});

// Community types
export type CommunityPost = typeof communityPosts.$inferSelect;
export type CommunityComment = typeof communityComments.$inferSelect;
export type CommunityPostLike = typeof communityPostLikes.$inferSelect;
export type CommunityCommentLike = typeof communityCommentLikes.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type InsertCommunityComment = z.infer<typeof insertCommunityCommentSchema>;

// Gamification Tables
export const userPoints = pgTable("user_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  totalPoints: integer("total_points").default(0),
  tierLevel: varchar("tier_level").default("bronze"), // bronze, silver, gold, platinum, diamond
  currentStreak: integer("current_streak").default(0), // consecutive days of activity
  longestStreak: integer("longest_streak").default(0),
  lastActivityDate: timestamp("last_activity_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const pointTransactions = pgTable("point_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  points: integer("points").notNull(),
  reason: varchar("reason").notNull(), // review_submitted, profile_completed, community_post, daily_login, etc.
  referenceId: varchar("reference_id"), // ID of related entity (reviewId, postId, etc.)
  referenceType: varchar("reference_type"), // review, post, comment, achievement, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key").unique().notNull(), // first_review, social_butterfly, streak_master, etc.
  name: varchar("name").notNull(),
  description: text("description").notNull(),
  icon: varchar("icon").notNull(), // FontAwesome icon class
  color: varchar("color").default("#3b82f6"), // badge color
  points: integer("points").default(0), // points awarded for earning this achievement
  category: varchar("category").notNull(), // engagement, milestone, social, streak
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userAchievements = pgTable("user_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  achievementId: varchar("achievement_id").notNull().references(() => achievements.id),
  earnedAt: timestamp("earned_at").defaultNow(),
  notified: boolean("notified").default(false),
});

export const tierRewards = pgTable("tier_rewards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tierLevel: varchar("tier_level").notNull(), // bronze, silver, gold, platinum, diamond
  minPoints: integer("min_points").notNull(),
  maxPoints: integer("max_points"),
  name: varchar("name").notNull(),
  description: text("description"),
  benefits: text("benefits").array(), // array of benefit strings
  color: varchar("color").notNull(), // tier color
  icon: varchar("icon").notNull(), // tier icon
  createdAt: timestamp("created_at").defaultNow(),
});

// Gamification Relations
export const userPointsRelations = relations(userPoints, ({ one, many }) => ({
  user: one(users, {
    fields: [userPoints.userId],
    references: [users.id],
  }),
  pointTransactions: many(pointTransactions),
}));

export const pointTransactionsRelations = relations(pointTransactions, ({ one }) => ({
  user: one(users, {
    fields: [pointTransactions.userId],
    references: [users.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, {
    fields: [userAchievements.userId],
    references: [users.id],
  }),
  achievement: one(achievements, {
    fields: [userAchievements.achievementId],
    references: [achievements.id],
  }),
}));

// Gamification insert schemas
export const insertUserPointsSchema = createInsertSchema(userPoints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPointTransactionSchema = createInsertSchema(pointTransactions).omit({
  id: true,
  createdAt: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  createdAt: true,
});

export const insertUserAchievementSchema = createInsertSchema(userAchievements).omit({
  id: true,
  earnedAt: true,
});

// Gamification types
export type UserPoints = typeof userPoints.$inferSelect;
export type PointTransaction = typeof pointTransactions.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type TierReward = typeof tierRewards.$inferSelect;
export type InsertUserPoints = z.infer<typeof insertUserPointsSchema>;
export type InsertPointTransaction = z.infer<typeof insertPointTransactionSchema>;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;
