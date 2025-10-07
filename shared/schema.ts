import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  boolean,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enums
export const userRoleEnum = pgEnum('user_role', ['client', 'editor', 'admin']);
export const projectStatusEnum = pgEnum('project_status', ['active', 'assigned', 'completed', 'cancelled']);
export const bidStatusEnum = pgEnum('bid_status', ['pending', 'accepted', 'rejected']);
export const escrowStatusEnum = pgEnum('escrow_status', ['pending', 'deposited', 'released', 'refunded']);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username").unique().notNull(),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role"),
  anonymousName: varchar("anonymous_name"),
  phone: varchar("phone"),
  instagram: varchar("instagram"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Client profiles
export const clientProfiles = pgTable("client_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  editPreferences: text("edit_preferences"),
  editorTypeNeeded: varchar("editor_type_needed"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Editor profiles
export const editorProfiles = pgTable("editor_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title"),
  bio: text("bio"),
  specialties: text("specialties").array(),
  portfolioUrls: text("portfolio_urls").array(),
  rating: decimal("rating", { precision: 3, scale: 2 }).default('0'),
  totalProjects: integer("total_projects").default(0),
  completionRate: decimal("completion_rate", { precision: 5, scale: 2 }).default('0'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Price category groups
export const priceGroups = pgTable("price_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  minBudget: decimal("min_budget", { precision: 10, scale: 2 }),
  maxBudget: decimal("max_budget", { precision: 10, scale: 2 }),
  description: text("description"),
  color: varchar("color").default('blue'),
  icon: varchar("icon").default('fas fa-users'),
  logoUrl: varchar("logo_url"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Group memberships
export const groupMemberships = pgTable("group_memberships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  groupId: varchar("group_id").notNull().references(() => priceGroups.id),
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Projects
export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").notNull().references(() => users.id),
  groupId: varchar("group_id").notNull().references(() => priceGroups.id),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  budget: decimal("budget", { precision: 10, scale: 2 }).notNull(),
  deadline: timestamp("deadline").notNull(),
  requirements: text("requirements").array(),
  tags: text("tags").array(),
  status: projectStatusEnum("status").notNull().default('active'),
  assignedEditorId: varchar("assigned_editor_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bids
export const bids = pgTable("bids", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => projects.id),
  editorId: varchar("editor_id").notNull().references(() => users.id),
  shroudId: varchar("shroud_id").notNull(), // Anonymous identifier
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  deliveryTime: integer("delivery_time").notNull(), // in days
  pitch: text("pitch").notNull(),
  status: bidStatusEnum("status").notNull().default('pending'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => priceGroups.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  messageType: varchar("message_type").notNull().default('text'), // text, project, bid
  relatedProjectId: varchar("related_project_id").references(() => projects.id),
  isAnonymous: boolean("is_anonymous").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Escrow payments
export const escrowPayments = pgTable("escrow_payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => projects.id),
  clientId: varchar("client_id").notNull().references(() => users.id),
  editorId: varchar("editor_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).notNull(),
  status: escrowStatusEnum("status").notNull().default('pending'),
  depositedAt: timestamp("deposited_at"),
  releasedAt: timestamp("released_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reels
export const reels = pgTable("reels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  videoUrl: varchar("video_url").notNull(),
  thumbnailUrl: varchar("thumbnail_url"),
  caption: text("caption"),
  tags: text("tags").array(),
  likesCount: integer("likes_count").default(0),
  viewsCount: integer("views_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Reel likes
export const reelLikes = pgTable("reel_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reelId: varchar("reel_id").notNull().references(() => reels.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Reel mentions
export const reelMentions = pgTable("reel_mentions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reelId: varchar("reel_id").references(() => reels.id),
  messageId: varchar("message_id").references(() => messages.id),
  mentionedUserId: varchar("mentioned_user_id").notNull().references(() => users.id),
  mentionerUserId: varchar("mentioner_user_id").notNull().references(() => users.id),
  content: text("content"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  clientProfile: one(clientProfiles, {
    fields: [users.id],
    references: [clientProfiles.userId],
  }),
  editorProfile: one(editorProfiles, {
    fields: [users.id],
    references: [editorProfiles.userId],
  }),
  groupMemberships: many(groupMemberships),
  projects: many(projects, { relationName: "clientProjects" }),
  assignedProjects: many(projects, { relationName: "assignedProjects" }),
  bids: many(bids),
  messages: many(messages),
  escrowPaymentsAsClient: many(escrowPayments, { relationName: "clientEscrow" }),
  escrowPaymentsAsEditor: many(escrowPayments, { relationName: "editorEscrow" }),
  reels: many(reels),
  reelLikes: many(reelLikes),
  mentionsReceived: many(reelMentions, { relationName: "mentionedUser" }),
  mentionsGiven: many(reelMentions, { relationName: "mentionerUser" }),
}));

export const clientProfilesRelations = relations(clientProfiles, ({ one }) => ({
  user: one(users, {
    fields: [clientProfiles.userId],
    references: [users.id],
  }),
}));

export const editorProfilesRelations = relations(editorProfiles, ({ one }) => ({
  user: one(users, {
    fields: [editorProfiles.userId],
    references: [users.id],
  }),
}));

export const priceGroupsRelations = relations(priceGroups, ({ one, many }) => ({
  creator: one(users, {
    fields: [priceGroups.createdBy],
    references: [users.id],
  }),
  memberships: many(groupMemberships),
  projects: many(projects),
  messages: many(messages),
}));

export const groupMembershipsRelations = relations(groupMemberships, ({ one }) => ({
  user: one(users, {
    fields: [groupMemberships.userId],
    references: [users.id],
  }),
  group: one(priceGroups, {
    fields: [groupMemberships.groupId],
    references: [priceGroups.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(users, {
    fields: [projects.clientId],
    references: [users.id],
    relationName: "clientProjects",
  }),
  assignedEditor: one(users, {
    fields: [projects.assignedEditorId],
    references: [users.id],
    relationName: "assignedProjects",
  }),
  group: one(priceGroups, {
    fields: [projects.groupId],
    references: [priceGroups.id],
  }),
  bids: many(bids),
  messages: many(messages),
  escrowPayment: one(escrowPayments, {
    fields: [projects.id],
    references: [escrowPayments.projectId],
  }),
}));

export const bidsRelations = relations(bids, ({ one }) => ({
  project: one(projects, {
    fields: [bids.projectId],
    references: [projects.id],
  }),
  editor: one(users, {
    fields: [bids.editorId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  group: one(priceGroups, {
    fields: [messages.groupId],
    references: [priceGroups.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
  relatedProject: one(projects, {
    fields: [messages.relatedProjectId],
    references: [projects.id],
  }),
}));

export const escrowPaymentsRelations = relations(escrowPayments, ({ one }) => ({
  project: one(projects, {
    fields: [escrowPayments.projectId],
    references: [projects.id],
  }),
  client: one(users, {
    fields: [escrowPayments.clientId],
    references: [users.id],
    relationName: "clientEscrow",
  }),
  editor: one(users, {
    fields: [escrowPayments.editorId],
    references: [users.id],
    relationName: "editorEscrow",
  }),
}));

export const reelsRelations = relations(reels, ({ one, many }) => ({
  user: one(users, {
    fields: [reels.userId],
    references: [users.id],
  }),
  likes: many(reelLikes),
  mentions: many(reelMentions),
}));

export const reelLikesRelations = relations(reelLikes, ({ one }) => ({
  reel: one(reels, {
    fields: [reelLikes.reelId],
    references: [reels.id],
  }),
  user: one(users, {
    fields: [reelLikes.userId],
    references: [users.id],
  }),
}));

export const reelMentionsRelations = relations(reelMentions, ({ one }) => ({
  reel: one(reels, {
    fields: [reelMentions.reelId],
    references: [reels.id],
  }),
  message: one(messages, {
    fields: [reelMentions.messageId],
    references: [messages.id],
  }),
  mentionedUser: one(users, {
    fields: [reelMentions.mentionedUserId],
    references: [users.id],
    relationName: "mentionedUser",
  }),
  mentionerUser: one(users, {
    fields: [reelMentions.mentionerUserId],
    references: [users.id],
    relationName: "mentionerUser",
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClientProfileSchema = createInsertSchema(clientProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEditorProfileSchema = createInsertSchema(editorProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPriceGroupSchema = createInsertSchema(priceGroups).omit({
  id: true,
  createdAt: true,
});

export const insertGroupMembershipSchema = createInsertSchema(groupMemberships).omit({
  id: true,
  joinedAt: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBidSchema = createInsertSchema(bids).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertEscrowPaymentSchema = createInsertSchema(escrowPayments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReelSchema = createInsertSchema(reels).omit({
  id: true,
  createdAt: true,
});

export const insertReelLikeSchema = createInsertSchema(reelLikes).omit({
  id: true,
  createdAt: true,
});

export const insertReelMentionSchema = createInsertSchema(reelMentions).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type ClientProfile = typeof clientProfiles.$inferSelect;
export type InsertClientProfile = z.infer<typeof insertClientProfileSchema>;

export type EditorProfile = typeof editorProfiles.$inferSelect;
export type InsertEditorProfile = z.infer<typeof insertEditorProfileSchema>;

export type PriceGroup = typeof priceGroups.$inferSelect;
export type InsertPriceGroup = z.infer<typeof insertPriceGroupSchema>;

export type GroupMembership = typeof groupMemberships.$inferSelect;
export type InsertGroupMembership = z.infer<typeof insertGroupMembershipSchema>;

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;

export type Bid = typeof bids.$inferSelect;
export type InsertBid = z.infer<typeof insertBidSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type EscrowPayment = typeof escrowPayments.$inferSelect;
export type InsertEscrowPayment = z.infer<typeof insertEscrowPaymentSchema>;

export type Reel = typeof reels.$inferSelect;
export type InsertReel = z.infer<typeof insertReelSchema>;

export type ReelLike = typeof reelLikes.$inferSelect;
export type InsertReelLike = z.infer<typeof insertReelLikeSchema>;

export type ReelMention = typeof reelMentions.$inferSelect;
export type InsertReelMention = z.infer<typeof insertReelMentionSchema>;
