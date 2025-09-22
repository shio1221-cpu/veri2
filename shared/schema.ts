import { sql } from 'drizzle-orm';
import {
  index,
  uniqueIndex,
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
  streetAddress: varchar("street_address"), // 상세 주소 (거리명, 건물번호)
  postalCode: varchar("postal_code"), // 우편번호
  addressVerified: boolean("address_verified").default(false), // 주소 검증 상태
  addressVerifiedAt: timestamp("address_verified_at"), // 주소 검증 일시
  
  // Status fields
  profileCompleted: boolean("profile_completed").default(false),
  isAdmin: boolean("is_admin").default(false),
  isBanned: boolean("is_banned").default(false),
  bannedAt: timestamp("banned_at"),
  accountStatus: varchar("account_status").default("active"), // active, suspended, pending, restricted
  
  // RBAC fields
  roles: text("roles").array(), // Array of role strings for RBAC system
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products table for beauty products to be tested
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  brandId: varchar("brand_id").notNull().references(() => brands.id), // FK to brands table
  name: varchar("name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(), // skincare, makeup
  targetSkinTypes: text("target_skin_types").array(),
  targetConcerns: text("target_concerns").array(),
  imageUrl: varchar("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Brands table for K-beauty partner brands
export const brands = pgTable("brands", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  description: text("description"),
  logoUrl: varchar("logo_url"),
  website: varchar("website"),
  country: varchar("country").default("South Korea"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Survey Forms table for campaign review templates
export const surveyForms = pgTable("survey_forms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(), // skincare, makeup, general
  questions: jsonb("questions").notNull(), // array of question objects
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Campaigns table for product testing campaigns
export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  brandId: varchar("brand_id").notNull().references(() => brands.id), // Required FK to brands table
  surveyFormId: varchar("survey_form_id").references(() => surveyForms.id),
  name: varchar("name").notNull(),
  description: text("description"),
  internalNotes: text("internal_notes"), // admin-only notes
  status: varchar("status").notNull().default("draft"), // draft, active, paused, completed
  testingPeriodDays: integer("testing_period_days").default(14),
  
  // IHG-inspired fields for campaign discovery and application
  brand: varchar("brand"), // partner brand name (legacy field for backward compatibility, now nullable)
  region: varchar("region").notNull(), // geographic region
  perks: text("perks").array(), // campaign benefits/perks
  slotsTotal: integer("slots_total").notNull(), // total available slots
  slotsRemaining: integer("slots_remaining"), // remaining slots (defaults to slotsTotal in application logic)
  applicationStart: timestamp("application_start").notNull(), // application window start
  applicationEnd: timestamp("application_end").notNull(), // application window end
  bannerImageUrl: varchar("banner_image_url"), // hero image URL
  
  // Admin targeting conditions for crew selection
  targetingConditions: jsonb("targeting_conditions"), // location, skin type, concerns, tier
  
  // Admin metrics tracking
  totalApplicants: integer("total_applicants").default(0),
  totalInvited: integer("total_invited").default(0),
  totalAccepted: integer("total_accepted").default(0),
  totalCompleted: integer("total_completed").default(0),
  reviewSubmissionRate: integer("review_submission_rate").default(0), // percentage
  
  // Premium campaign eligibility fields
  requiredTier: varchar("required_tier"), // bronze, silver, gold, platinum, diamond - null for regular campaigns
  requiredVerry: integer("required_verry").default(0), // minimum points required - 0 for regular campaigns
  isPremium: boolean("is_premium").default(false), // explicit premium campaign marker
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Campaign Invitations for invitation-based campaigns (Outbound strategy)
export const campaignInvitations = pgTable("campaign_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id), // invited crew member
  status: varchar("status").notNull().default("sent"), // sent, accepted, completed, expired
  expiresAt: timestamp("expires_at").notNull(),
  uniqueLink: varchar("unique_link").unique().notNull(), // unique invitation path like "A7bC3dE9fG"
  invitationData: jsonb("invitation_data"), // additional invitation context (custom message, special conditions)
  sentAt: timestamp("sent_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Ensure unique invitation per user per campaign
  index("unique_campaign_user_invitation").on(table.campaignId, table.userId),
]);

// Campaign Applications for tracking campaign applications separately from assignments
export const campaignApplications = pgTable("campaign_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default("applied"), // applied, reviewed, accepted, rejected
  applicationData: jsonb("application_data"), // Additional application information
  appliedAt: timestamp("applied_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: varchar("reviewed_by"), // Admin user ID who reviewed the application
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Ensure unique application per user per campaign
  index("unique_campaign_user_application").on(table.campaignId, table.userId),
]);

// Campaign assignments linking users to campaigns
export const campaignAssignments = pgTable("campaign_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default("invited"), // invited, accepted, declined, shipping_confirmed, in_progress, review_submitted, completed, cancelled
  shippingAddress: jsonb("shipping_address"),
  assignedAt: timestamp("assigned_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  shippingConfirmedAt: timestamp("shipping_confirmed_at"),
  reviewSubmittedAt: timestamp("review_submitted_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Ensure unique assignment per user per campaign
  index("unique_campaign_user_assignment").on(table.campaignId, table.userId),
]);

// Reviews table for submitted product reviews
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignmentId: varchar("assignment_id").notNull().references(() => campaignAssignments.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  
  // Rating and recommendation
  overallRating: integer("overall_rating").notNull(),
  recommendation: varchar("recommendation").notNull(), // definitely, probably, maybe, no
  
  // Satisfaction score for brand recommendation system (1-5 scale)
  satisfactionScore: integer("satisfaction_score").notNull(), // 1-5, derived from overallRating and recommendation
  
  // Detailed review data (stored as JSONB for flexibility)
  reviewData: jsonb("review_data").notNull(),
  
  // Text review
  overallReview: text("overall_review").notNull(),
  
  // Photo URLs
  photoUrls: text("photo_urls").array(),
  
  // Helpful votes count
  helpfulCount: integer("helpful_count").default(0).notNull(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Review votes table for "helpful" voting system
export const reviewVotes = pgTable("review_votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reviewId: varchar("review_id").notNull().references(() => reviews.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Ensure one vote per user per review (composite unique constraint)
  uniqueIndex("unique_review_user_vote").on(table.reviewId, table.userId),
]);

// Participation History table for tracking completed campaigns and preventing repeat participation
export const participationHistory = pgTable("participation_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id),
  brandId: varchar("brand_id").notNull().references(() => brands.id),
  assignmentId: varchar("assignment_id").notNull().references(() => campaignAssignments.id),
  reviewId: varchar("review_id").references(() => reviews.id), // nullable if completed without review
  
  // Completion details
  completedAt: timestamp("completed_at").notNull(),
  satisfactionScore: integer("satisfaction_score"), // copied from review if available
  
  // Campaign context for recommendations
  productCategory: varchar("product_category"), // skincare, makeup
  productType: varchar("product_type"), // serum, cream, cleanser, etc.
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Ensure unique participation record per user per campaign
  uniqueIndex("unique_user_campaign_participation").on(table.userId, table.campaignId),
  // Index for brand-based recommendations
  index("idx_participation_user_brand").on(table.userId, table.brandId),
  // Index for satisfaction-based queries
  index("idx_participation_satisfaction").on(table.userId, table.satisfactionScore),
]);

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  campaignApplications: many(campaignApplications),
  campaignAssignments: many(campaignAssignments),
  campaignInvitations: many(campaignInvitations),
  reviews: many(reviews),
  reviewVotes: many(reviewVotes),
  participationHistory: many(participationHistory),
  communityPosts: many(communityPosts),
  communityComments: many(communityComments),
  userPoints: one(userPoints, {
    fields: [users.id],
    references: [userPoints.userId],
  }),
  pointTransactions: many(pointTransactions),
  userAchievements: many(userAchievements),
  skinQuizResponses: many(skinQuizResponses),
  skinQuizResults: many(skinQuizResults),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, {
    fields: [products.brandId],
    references: [brands.id],
  }),
  campaigns: many(campaigns),
  reviews: many(reviews),
}));

// Add brands and survey forms relations
export const brandsRelations = relations(brands, ({ many }) => ({
  products: many(products),
  campaigns: many(campaigns),
}));

export const surveyFormsRelations = relations(surveyForms, ({ many }) => ({
  campaigns: many(campaigns),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  product: one(products, {
    fields: [campaigns.productId],
    references: [products.id],
  }),
  brand: one(brands, {
    fields: [campaigns.brandId],
    references: [brands.id],
  }),
  surveyForm: one(surveyForms, {
    fields: [campaigns.surveyFormId],
    references: [surveyForms.id],
  }),
  applications: many(campaignApplications),
  assignments: many(campaignAssignments),
  invitations: many(campaignInvitations),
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

export const campaignInvitationsRelations = relations(campaignInvitations, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignInvitations.campaignId],
    references: [campaigns.id],
  }),
  user: one(users, {
    fields: [campaignInvitations.userId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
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
  votes: many(reviewVotes),
}));

// Review votes relations
export const reviewVotesRelations = relations(reviewVotes, ({ one }) => ({
  review: one(reviews, {
    fields: [reviewVotes.reviewId],
    references: [reviews.id],
  }),
  user: one(users, {
    fields: [reviewVotes.userId],
    references: [users.id],
  }),
}));

// Participation History relations
export const participationHistoryRelations = relations(participationHistory, ({ one }) => ({
  user: one(users, {
    fields: [participationHistory.userId],
    references: [users.id],
  }),
  campaign: one(campaigns, {
    fields: [participationHistory.campaignId],
    references: [campaigns.id],
  }),
  brand: one(brands, {
    fields: [participationHistory.brandId],
    references: [brands.id],
  }),
  assignment: one(campaignAssignments, {
    fields: [participationHistory.assignmentId],
    references: [campaignAssignments.id],
  }),
  review: one(reviews, {
    fields: [participationHistory.reviewId],
    references: [reviews.id],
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
  parentId: varchar("parent_id"),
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

// Skin Quiz tables for progressive profiling system
export const skinQuizzes = pgTable("skin_quizzes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  type: varchar("type").notNull().default("monthly"), // monthly, seasonal, special
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  maxRewardPoints: integer("max_reward_points").default(50), // points awarded for completion
  validFrom: timestamp("valid_from").defaultNow(),
  validUntil: timestamp("valid_until"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const skinQuizQuestions = pgTable("skin_quiz_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quizId: varchar("quiz_id").notNull().references(() => skinQuizzes.id),
  questionText: text("question_text").notNull(),
  questionType: varchar("question_type").notNull(), // single_choice, multiple_choice, scale, text
  options: jsonb("options"), // for choice questions: {options: [{value: "dry", label: "건성", emoji: "🏜️"}]}
  category: varchar("category").notNull(), // skin_type, concerns, routine, lifestyle, environment
  displayOrder: integer("display_order").default(0),
  isRequired: boolean("is_required").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const skinQuizResponses = pgTable("skin_quiz_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  quizId: varchar("quiz_id").notNull().references(() => skinQuizzes.id),
  questionId: varchar("question_id").notNull().references(() => skinQuizQuestions.id),
  response: jsonb("response").notNull(), // flexible storage for any answer type
  responseText: text("response_text"), // for text answers or additional notes
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Ensure unique response per user per question
  uniqueIndex("unique_user_question_response").on(table.userId, table.questionId),
]);

export const skinQuizResults = pgTable("skin_quiz_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  quizId: varchar("quiz_id").notNull().references(() => skinQuizzes.id),
  completedAt: timestamp("completed_at").defaultNow(),
  
  // Profile changes detected from quiz
  profileChanges: jsonb("profile_changes"), // {skinType: {old: "dry", new: "combination"}, skinConcerns: {added: ["pores"], removed: ["wrinkles"]}}
  confidenceScore: integer("confidence_score").default(100), // 0-100, how confident the system is in the results
  
  // Reward tracking
  pointsAwarded: integer("points_awarded").default(0),
  pointsTransactionId: varchar("points_transaction_id"), // FK to point_transactions if points were awarded
  
  // Result summary for user display
  resultSummary: jsonb("result_summary"), // {title: "피부 타입이 변화했어요!", description: "..."}
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // One result per user per quiz completion
  index("idx_user_quiz_results").on(table.userId, table.quizId, table.completedAt),
]);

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

// Skin Quiz Relations
export const skinQuizzesRelations = relations(skinQuizzes, ({ many }) => ({
  questions: many(skinQuizQuestions),
  responses: many(skinQuizResponses),
  results: many(skinQuizResults),
}));

export const skinQuizQuestionsRelations = relations(skinQuizQuestions, ({ one, many }) => ({
  quiz: one(skinQuizzes, {
    fields: [skinQuizQuestions.quizId],
    references: [skinQuizzes.id],
  }),
  responses: many(skinQuizResponses),
}));

export const skinQuizResponsesRelations = relations(skinQuizResponses, ({ one }) => ({
  user: one(users, {
    fields: [skinQuizResponses.userId],
    references: [users.id],
  }),
  quiz: one(skinQuizzes, {
    fields: [skinQuizResponses.quizId],
    references: [skinQuizzes.id],
  }),
  question: one(skinQuizQuestions, {
    fields: [skinQuizResponses.questionId],
    references: [skinQuizQuestions.id],
  }),
}));

export const skinQuizResultsRelations = relations(skinQuizResults, ({ one }) => ({
  user: one(users, {
    fields: [skinQuizResults.userId],
    references: [users.id],
  }),
  quiz: one(skinQuizzes, {
    fields: [skinQuizResults.quizId],
    references: [skinQuizzes.id],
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

// Campaign Applications Relations
export const campaignApplicationsRelations = relations(campaignApplications, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignApplications.campaignId],
    references: [campaigns.id],
  }),
  user: one(users, {
    fields: [campaignApplications.userId],
    references: [users.id],
  }),
}));

// Insert schemas for admin tables
export const insertBrandSchema = createInsertSchema(brands).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignApplicationSchema = createInsertSchema(campaignApplications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSurveyFormSchema = createInsertSchema(surveyForms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertParticipationHistorySchema = createInsertSchema(participationHistory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).extend({
  // Date field coercion to handle string -> Date conversion
  applicationStart: z.coerce.date(),
  applicationEnd: z.coerce.date(),
  
  // Premium campaign fields with proper defaults
  isPremium: z.boolean().default(false),
  requiredTier: z.enum(['bronze', 'silver', 'gold', 'platinum', 'diamond']).nullable().default(null),
  requiredVerry: z.number().min(0).default(0),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignAssignmentSchema = createInsertSchema(campaignAssignments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignInvitationSchema = createInsertSchema(campaignInvitations).omit({
  id: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReviewVoteSchema = createInsertSchema(reviewVotes).omit({
  id: true,
  createdAt: true,
});

// Skin Quiz Insert Schemas
export const insertSkinQuizSchema = createInsertSchema(skinQuizzes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkinQuizQuestionSchema = createInsertSchema(skinQuizQuestions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkinQuizResponseSchema = createInsertSchema(skinQuizResponses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSkinQuizResultSchema = createInsertSchema(skinQuizResults).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Skin Quiz API Schemas
export const skinQuizSubmissionSchema = z.object({
  quizId: z.string(),
  responses: z.array(z.object({
    questionId: z.string(),
    response: z.any(), // flexible for different question types
    responseText: z.string().optional(),
  })),
});

export const skinQuizProfileUpdateSchema = z.object({
  quizResultId: z.string(),
  applyChanges: z.boolean().default(true),
});

// Profile setup schema
export const profileSetupSchema = z.object({
  profileImageUrl: z.string().url().optional(), // Firebase Storage 이미지 URL
  skinType: z.enum(["dry", "oily", "combination", "normal", "sensitive"]),
  skinConcerns: z.array(z.enum(["acne", "pores", "wrinkles", "firmness", "pigmentation", "redness", "dullness", "texture", "dehydration"])).max(3),
  birthYear: z.number().optional(),
  birthMonth: z.number().min(1).max(12).optional(),
  country: z.string().min(1),
  state: z.string(),
  city: z.string(),
  streetAddress: z.string().min(1),
  postalCode: z.string().min(1),
  addressVerified: z.boolean().optional(),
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
export type ReviewVote = typeof reviewVotes.$inferSelect;
export type ParticipationHistory = typeof participationHistory.$inferSelect;
export type InsertParticipationHistory = z.infer<typeof insertParticipationHistorySchema>;
export type InsertReviewVote = z.infer<typeof insertReviewVoteSchema>;
export type ProfileSetup = z.infer<typeof profileSetupSchema>;
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;
export type ReviewSubmission = z.infer<typeof reviewSubmissionSchema>;
export type CampaignFilters = z.infer<typeof campaignFiltersSchema>;

// Admin types
export type Brand = typeof brands.$inferSelect;
export type SurveyForm = typeof surveyForms.$inferSelect;
export type CampaignApplication = typeof campaignApplications.$inferSelect;
export type CampaignInvitation = typeof campaignInvitations.$inferSelect;
export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type InsertSurveyForm = z.infer<typeof insertSurveyFormSchema>;
export type InsertCampaignApplication = z.infer<typeof insertCampaignApplicationSchema>;
export type InsertCampaignInvitation = z.infer<typeof insertCampaignInvitationSchema>;

// AI Crew Recommendation System Schemas
export const crewRecommendationScoreSchema = z.object({
  userId: z.string(),
  profileScore: z.number(), // Pre-qualification filter score
  trustScore: z.number(), // Trust factors (completion rate, tier, account status)
  loyaltyScore: z.number(), // Brand satisfaction and review quality
  totalScore: z.number(), // Combined score
  scoreBreakdown: z.object({
    profileMatch: z.boolean(),
    completionRate: z.number().optional(),
    crewTier: z.string().optional(),
    accountStatus: z.string(),
    pastBrandSatisfaction: z.number().optional(),
    reviewQuality: z.number().optional(),
  }),
  reasons: z.array(z.object({
    category: z.enum(['profile', 'trust', 'loyalty']),
    reason: z.string(),
    points: z.number(),
  })),
});

export const campaignRecommendationRequestSchema = z.object({
  campaignId: z.string(),
  limit: z.number().default(20),
  filters: z.object({
    minScore: z.number().optional(),
    requireProfileMatch: z.boolean().default(true),
    excludeRecentParticipants: z.boolean().default(true),
  }).optional(),
});

// AI Recommendation System Types
export type CrewRecommendationScore = z.infer<typeof crewRecommendationScoreSchema>;
export type CampaignRecommendationRequest = z.infer<typeof campaignRecommendationRequestSchema>;

// Admin campaign creation schemas  
export const adminCampaignBasicInfoSchema = z.object({
  name: z.string().min(1),
  brandId: z.string().min(1), // Now required since campaigns.brandId is NOT NULL
  productId: z.string().min(1),
  description: z.string().optional(),
  internalNotes: z.string().optional(),
});

export const adminTargetingConditionsSchema = z.object({
  locations: z.array(z.object({
    country: z.string(),
    states: z.array(z.string()).optional(),
    cities: z.array(z.string()).optional(),
  })).optional(),
  skinTypes: z.array(z.string()).optional(),
  skinConcerns: z.array(z.string()).optional(),
  tierLevels: z.array(z.string()).optional(),
  ageRange: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
  }).optional(),
});

export const adminCampaignDetailsSchema = z.object({
  slotsTotal: z.number().min(1),
  region: z.string().min(1),
  perks: z.array(z.string()).optional(),
  applicationStart: z.string(), // ISO date string
  applicationEnd: z.string(),   // ISO date string  
  testingPeriodDays: z.number().min(1),
  bannerImageUrl: z.string().optional(),
  surveyFormId: z.string().optional(),
  targetingConditions: adminTargetingConditionsSchema.optional(),
});

// Admin dashboard metrics schema
export const campaignMetricsSchema = z.object({
  totalCampaigns: z.number(),
  activeCampaigns: z.number(), 
  draftCampaigns: z.number(),
  completedCampaigns: z.number(),
  totalApplicants: z.number(),
  totalReviews: z.number(),
  avgCompletionRate: z.number(),
});

// Admin types
export type AdminCampaignBasicInfo = z.infer<typeof adminCampaignBasicInfoSchema>;
export type AdminTargetingConditions = z.infer<typeof adminTargetingConditionsSchema>;
export type AdminCampaignDetails = z.infer<typeof adminCampaignDetailsSchema>;
export type CampaignMetrics = z.infer<typeof campaignMetricsSchema>;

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
  // Premium campaign eligibility fields - optional with defaults for backward compatibility
  requiredTier: z.string().nullable().optional().default(null),
  requiredVerry: z.number().optional().default(0),
  isPremium: z.boolean().optional().default(false),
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
  icon: varchar("icon").notNull(), // Icon identifier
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

// QR Codes table for crew recruitment and tracking
export const qrCodes = pgTable("qr_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(), // unique QR code identifier
  type: varchar("type").notNull().default("recruitment"), // recruitment, campaign, etc.
  title: varchar("title"), // optional title for the QR code
  description: text("description"), // optional description
  data: jsonb("data"), // additional data stored as JSONB (campaigns, regions, etc.)
  createdBy: varchar("created_by").notNull().references(() => users.id), // admin who created it
  isActive: boolean("is_active").default(true), // whether QR code is still valid
  expiresAt: timestamp("expires_at"), // optional expiration timestamp
  maxUses: integer("max_uses"), // optional maximum number of uses (null = unlimited)
  currentUses: integer("current_uses").default(0), // current usage count
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// QR Code Usage Tracking table for analytics
export const qrCodeUsage = pgTable("qr_code_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  qrCodeId: varchar("qr_code_id").notNull().references(() => qrCodes.id),
  userId: varchar("user_id").references(() => users.id), // null if not registered yet
  ipAddress: varchar("ip_address"), // for tracking before registration
  userAgent: text("user_agent"), // browser info
  scannedAt: timestamp("scanned_at").defaultNow(),
  registrationCompleted: boolean("registration_completed").default(false),
  registrationCompletedAt: timestamp("registration_completed_at"),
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

// QR Code Relations
export const qrCodesRelations = relations(qrCodes, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [qrCodes.createdBy],
    references: [users.id],
  }),
  usage: many(qrCodeUsage),
}));

export const qrCodeUsageRelations = relations(qrCodeUsage, ({ one }) => ({
  qrCode: one(qrCodes, {
    fields: [qrCodeUsage.qrCodeId],
    references: [qrCodes.id],
  }),
  user: one(users, {
    fields: [qrCodeUsage.userId],
    references: [users.id],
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

// QR Code insert schemas
export const insertQRCodeSchema = createInsertSchema(qrCodes).omit({
  id: true,
  currentUses: true,
  createdAt: true,
  updatedAt: true,
});

export const insertQRCodeUsageSchema = createInsertSchema(qrCodeUsage).omit({
  id: true,
  scannedAt: true,
  registrationCompleted: true,
  registrationCompletedAt: true,
});

// QR Code validation schemas
export const qrCodeValidationSchema = z.object({
  code: z.string().min(1, "QR code is required"),
});

export const qrCodeGenerationSchema = z.object({
  type: z.enum(["recruitment", "campaign"]).default("recruitment"),
  title: z.string().optional(),
  description: z.string().optional(),
  data: z.record(z.any()).optional(), // flexible data storage
  expiresAt: z.string().datetime().optional(),
  maxUses: z.number().positive().optional(),
});

// QR Code consume schema for atomic validation + increment
export const qrCodeConsumeSchema = z.object({
  code: z.string().min(1, "QR code is required"),
  userId: z.string().optional(), // For authenticated consumption
});

// QR Code error codes for standardized responses
export const QR_CODE_ERROR_CODES = {
  SUCCESS: 'SUCCESS',
  NOT_FOUND: 'NOT_FOUND',
  EXPIRED: 'EXPIRED',
  INACTIVE: 'INACTIVE',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  ALREADY_USED: 'ALREADY_USED',
  UNAUTHORIZED: 'UNAUTHORIZED',
} as const;

export type QRCodeErrorCode = typeof QR_CODE_ERROR_CODES[keyof typeof QR_CODE_ERROR_CODES];

// QR Code consume response schema
export const qrCodeConsumeResponseSchema = z.object({
  success: z.boolean(),
  code: z.nativeEnum(QR_CODE_ERROR_CODES),
  message: z.string().optional(),
  qrCode: z.object({
    id: z.string(),
    type: z.string(),
    title: z.string().nullable(),
    description: z.string().nullable(),
    data: z.record(z.any()).nullable(),
  }).optional(),
  usage: z.object({
    id: z.string(),
    qrCodeId: z.string(),
    userId: z.string().nullable(),
    scannedAt: z.string(),
  }).optional(),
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

// QR Code types
export type QRCode = typeof qrCodes.$inferSelect;
export type QRCodeUsage = typeof qrCodeUsage.$inferSelect;
export type InsertQRCode = z.infer<typeof insertQRCodeSchema>;
export type InsertQRCodeUsage = z.infer<typeof insertQRCodeUsageSchema>;
export type QRCodeGeneration = z.infer<typeof qrCodeGenerationSchema>;
export type QRCodeValidation = z.infer<typeof qrCodeValidationSchema>;
export type QRCodeConsume = z.infer<typeof qrCodeConsumeSchema>;
export type QRCodeConsumeResponse = z.infer<typeof qrCodeConsumeResponseSchema>;

// Premium campaign tier hierarchy and validation logic
export const TIER_HIERARCHY = {
  'bronze': 1,
  'silver': 2, 
  'gold': 3,
  'platinum': 4,
  'diamond': 5
} as const;

export type TierLevel = keyof typeof TIER_HIERARCHY;

// Premium campaign eligibility validation schema
export const premiumCampaignEligibilitySchema = z.object({
  requiredTier: z.enum(['bronze', 'silver', 'gold', 'platinum', 'diamond']).nullable(),
  requiredVerry: z.number().min(0).default(0),
  isPremium: z.boolean().default(false),
});

// Campaign eligibility check helper function
export function checkCampaignEligibility(
  userTier: string | null, 
  userPoints: number, 
  requiredTier: string | null, 
  requiredVerry: number
): boolean {
  // Check tier requirements (if requiredTier is set)
  let tierOk = true;
  if (requiredTier) {
    // User must have a valid tier to participate in tier-restricted campaigns
    if (!userTier || !(userTier in TIER_HIERARCHY)) {
      return false;
    }
    
    const userTierLevel = TIER_HIERARCHY[userTier as keyof typeof TIER_HIERARCHY];
    const requiredTierLevel = TIER_HIERARCHY[requiredTier as keyof typeof TIER_HIERARCHY];
    tierOk = userTierLevel >= requiredTierLevel;
  }
  
  // Check points requirements (if requiredVerry > 0)
  const pointsOk = requiredVerry > 0 ? userPoints >= requiredVerry : true;
  
  // Both conditions must be satisfied
  return tierOk && pointsOk;
}

export type PremiumCampaignEligibility = z.infer<typeof premiumCampaignEligibilitySchema>;

// Skin Quiz Types
export type SkinQuiz = typeof skinQuizzes.$inferSelect;
export type SkinQuizQuestion = typeof skinQuizQuestions.$inferSelect;
export type SkinQuizResponse = typeof skinQuizResponses.$inferSelect;
export type SkinQuizResult = typeof skinQuizResults.$inferSelect;

export type InsertSkinQuiz = z.infer<typeof insertSkinQuizSchema>;
export type InsertSkinQuizQuestion = z.infer<typeof insertSkinQuizQuestionSchema>;
export type InsertSkinQuizResponse = z.infer<typeof insertSkinQuizResponseSchema>;
export type InsertSkinQuizResult = z.infer<typeof insertSkinQuizResultSchema>;

export type SkinQuizSubmission = z.infer<typeof skinQuizSubmissionSchema>;
export type SkinQuizProfileUpdate = z.infer<typeof skinQuizProfileUpdateSchema>;
