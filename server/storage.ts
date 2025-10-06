import {
  users,
  clientProfiles,
  editorProfiles,
  priceGroups,
  groupMemberships,
  projects,
  bids,
  messages,
  escrowPayments,
  reels,
  reelLikes,
  reelMentions,
  type User,
  type UpsertUser,
  type ClientProfile,
  type InsertClientProfile,
  type EditorProfile,
  type InsertEditorProfile,
  type PriceGroup,
  type InsertPriceGroup,
  type GroupMembership,
  type InsertGroupMembership,
  type Project,
  type InsertProject,
  type Bid,
  type InsertBid,
  type Message,
  type InsertMessage,
  type EscrowPayment,
  type InsertEscrowPayment,
  type Reel,
  type ReelLike,
  type ReelMention,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Client profile operations
  getClientProfile(userId: string): Promise<ClientProfile | undefined>;
  createClientProfile(profile: InsertClientProfile): Promise<ClientProfile>;
  
  // Editor profile operations
  getEditorProfile(userId: string): Promise<EditorProfile | undefined>;
  createEditorProfile(profile: InsertEditorProfile): Promise<EditorProfile>;
  updateEditorProfile(userId: string, updates: Partial<InsertEditorProfile>): Promise<EditorProfile>;
  
  // Price group operations
  getAllPriceGroups(): Promise<PriceGroup[]>;
  getPriceGroup(id: string): Promise<PriceGroup | undefined>;
  createPriceGroup(group: InsertPriceGroup): Promise<PriceGroup>;
  updatePriceGroup(id: string, updates: Partial<InsertPriceGroup>): Promise<PriceGroup>;
  
  // Group membership operations
  getUserGroupMemberships(userId: string): Promise<GroupMembership[]>;
  joinGroup(membership: InsertGroupMembership): Promise<GroupMembership>;
  leaveGroup(userId: string, groupId: string): Promise<boolean>;
  
  // Project operations
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: string): Promise<Project | undefined>;
  getProjectsByGroup(groupId: string): Promise<Project[]>;
  getProjectsByClient(clientId: string): Promise<Project[]>;
  updateProject(id: string, updates: Partial<InsertProject>): Promise<Project>;
  
  // Bid operations
  createBid(bid: InsertBid): Promise<Bid>;
  getBidsByProject(projectId: string): Promise<Bid[]>;
  getBid(id: string): Promise<Bid | undefined>;
  updateBidStatus(id: string, status: 'pending' | 'accepted' | 'rejected'): Promise<Bid>;
  
  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByGroup(groupId: string, limit?: number): Promise<Message[]>;
  
  // Escrow operations
  createEscrowPayment(payment: InsertEscrowPayment): Promise<EscrowPayment>;
  getEscrowPayment(projectId: string): Promise<EscrowPayment | undefined>;
  updateEscrowStatus(projectId: string, status: 'pending' | 'deposited' | 'released' | 'refunded'): Promise<EscrowPayment>;
  
  // Reel operations
  getUserReels(userId: string): Promise<Reel[]>;
  getUserLikedReels(userId: string): Promise<Reel[]>;
  getUserMentions(userId: string): Promise<(ReelMention & { reel?: Reel; mentioner?: User })[]>;
  getReelLikesByReelId(reelId: string): Promise<ReelLike[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getClientProfile(userId: string): Promise<ClientProfile | undefined> {
    const [profile] = await db
      .select()
      .from(clientProfiles)
      .where(eq(clientProfiles.userId, userId));
    return profile;
  }

  async createClientProfile(profile: InsertClientProfile): Promise<ClientProfile> {
    const [created] = await db
      .insert(clientProfiles)
      .values(profile)
      .returning();
    return created;
  }

  // Editor profile operations
  async getEditorProfile(userId: string): Promise<EditorProfile | undefined> {
    const [profile] = await db
      .select()
      .from(editorProfiles)
      .where(eq(editorProfiles.userId, userId));
    return profile;
  }

  async createEditorProfile(profile: InsertEditorProfile): Promise<EditorProfile> {
    const [created] = await db
      .insert(editorProfiles)
      .values(profile)
      .returning();
    return created;
  }

  async updateEditorProfile(userId: string, updates: Partial<InsertEditorProfile>): Promise<EditorProfile> {
    const [updated] = await db
      .update(editorProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(editorProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Price group operations
  async getAllPriceGroups(): Promise<PriceGroup[]> {
    return await db.select().from(priceGroups);
  }

  async getPriceGroup(id: string): Promise<PriceGroup | undefined> {
    const [group] = await db
      .select()
      .from(priceGroups)
      .where(eq(priceGroups.id, id));
    return group;
  }

  async createPriceGroup(group: InsertPriceGroup): Promise<PriceGroup> {
    const [created] = await db
      .insert(priceGroups)
      .values(group)
      .returning();
    return created;
  }

  async updatePriceGroup(id: string, updates: Partial<InsertPriceGroup>): Promise<PriceGroup> {
    const [updated] = await db
      .update(priceGroups)
      .set(updates)
      .where(eq(priceGroups.id, id))
      .returning();
    return updated;
  }

  // Group membership operations
  async getUserGroupMemberships(userId: string): Promise<GroupMembership[]> {
    return await db
      .select()
      .from(groupMemberships)
      .where(eq(groupMemberships.userId, userId));
  }

  async joinGroup(membership: InsertGroupMembership): Promise<GroupMembership> {
    const [created] = await db
      .insert(groupMemberships)
      .values(membership)
      .returning();
    return created;
  }

  async leaveGroup(userId: string, groupId: string): Promise<boolean> {
    const result = await db
      .delete(groupMemberships)
      .where(
        and(
          eq(groupMemberships.userId, userId),
          eq(groupMemberships.groupId, groupId)
        )
      );
    return (result.rowCount ?? 0) > 0;
  }

  // Project operations
  async createProject(project: InsertProject): Promise<Project> {
    const [created] = await db
      .insert(projects)
      .values(project)
      .returning();
    return created;
  }

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));
    return project;
  }

  async getProjectsByGroup(groupId: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.groupId, groupId))
      .orderBy(desc(projects.createdAt));
  }

  async getProjectsByClient(clientId: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.clientId, clientId))
      .orderBy(desc(projects.createdAt));
  }

  async updateProject(id: string, updates: Partial<InsertProject>): Promise<Project> {
    const [updated] = await db
      .update(projects)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updated;
  }

  // Bid operations
  async createBid(bid: InsertBid): Promise<Bid> {
    const [created] = await db
      .insert(bids)
      .values(bid)
      .returning();
    return created;
  }

  async getBidsByProject(projectId: string): Promise<Bid[]> {
    return await db
      .select()
      .from(bids)
      .where(eq(bids.projectId, projectId))
      .orderBy(desc(bids.createdAt));
  }

  async getBid(id: string): Promise<Bid | undefined> {
    const [bid] = await db
      .select()
      .from(bids)
      .where(eq(bids.id, id));
    return bid;
  }

  async updateBidStatus(id: string, status: 'pending' | 'accepted' | 'rejected'): Promise<Bid> {
    const [updated] = await db
      .update(bids)
      .set({ status, updatedAt: new Date() })
      .where(eq(bids.id, id))
      .returning();
    return updated;
  }

  // Message operations
  async createMessage(message: InsertMessage): Promise<Message> {
    const [created] = await db
      .insert(messages)
      .values(message)
      .returning();
    return created;
  }

  async getMessagesByGroup(groupId: string, limit: number = 50): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.groupId, groupId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  }

  // Escrow operations
  async createEscrowPayment(payment: InsertEscrowPayment): Promise<EscrowPayment> {
    const [created] = await db
      .insert(escrowPayments)
      .values(payment)
      .returning();
    return created;
  }

  async getEscrowPayment(projectId: string): Promise<EscrowPayment | undefined> {
    const [payment] = await db
      .select()
      .from(escrowPayments)
      .where(eq(escrowPayments.projectId, projectId));
    return payment;
  }

  async updateEscrowStatus(projectId: string, status: 'pending' | 'deposited' | 'released' | 'refunded'): Promise<EscrowPayment> {
    const [updated] = await db
      .update(escrowPayments)
      .set({ 
        status, 
        updatedAt: new Date(),
        ...(status === 'deposited' && { depositedAt: new Date() }),
        ...(status === 'released' && { releasedAt: new Date() }),
      })
      .where(eq(escrowPayments.projectId, projectId))
      .returning();
    return updated;
  }

  async getUserReels(userId: string): Promise<Reel[]> {
    return await db
      .select()
      .from(reels)
      .where(eq(reels.userId, userId))
      .orderBy(desc(reels.createdAt));
  }

  async getUserLikedReels(userId: string): Promise<Reel[]> {
    const likedReels = await db
      .select({
        reel: reels,
      })
      .from(reelLikes)
      .innerJoin(reels, eq(reelLikes.reelId, reels.id))
      .where(eq(reelLikes.userId, userId))
      .orderBy(desc(reelLikes.createdAt));
    
    return likedReels.map(item => item.reel);
  }

  async getUserMentions(userId: string): Promise<(ReelMention & { reel?: Reel; mentioner?: User })[]> {
    const mentions = await db
      .select({
        mention: reelMentions,
        reel: reels,
        mentioner: users,
      })
      .from(reelMentions)
      .leftJoin(reels, eq(reelMentions.reelId, reels.id))
      .leftJoin(users, eq(reelMentions.mentionerUserId, users.id))
      .where(eq(reelMentions.mentionedUserId, userId))
      .orderBy(desc(reelMentions.createdAt));
    
    return mentions.map(item => ({
      ...item.mention,
      reel: item.reel || undefined,
      mentioner: item.mentioner || undefined,
    }));
  }

  async getReelLikesByReelId(reelId: string): Promise<ReelLike[]> {
    return await db
      .select()
      .from(reelLikes)
      .where(eq(reelLikes.reelId, reelId))
      .orderBy(desc(reelLikes.createdAt));
  }
}

export const storage = new DatabaseStorage();
