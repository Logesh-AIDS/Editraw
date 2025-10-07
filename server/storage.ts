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
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined>;
  createUser(user: Partial<User>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Client profile operations
  getClientProfile(userId: string): Promise<ClientProfile | undefined>;
  createClientProfile(profile: InsertClientProfile): Promise<ClientProfile>;
  updateClientProfile(userId: string, updates: Partial<InsertClientProfile>): Promise<ClientProfile>;
  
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
  getGroupMembers(groupId: string): Promise<Array<{ user: User; membership: GroupMembership; clientProfile?: ClientProfile; editorProfile?: EditorProfile }>>;
  joinGroup(membership: InsertGroupMembership): Promise<GroupMembership>;
  leaveGroup(userId: string, groupId: string): Promise<boolean>;
  removeMemberFromGroup(userId: string, groupId: string): Promise<boolean>;
  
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

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      sql`${users.email} = ${emailOrUsername} OR ${users.username} = ${emailOrUsername}`
    );
    return user;
  }

  async createUser(user: Partial<User>): Promise<User> {
    const [created] = await db.insert(users).values(user as any).returning();
    return created;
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

  async updateClientProfile(userId: string, updates: Partial<InsertClientProfile>): Promise<ClientProfile> {
    const [updated] = await db
      .update(clientProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(clientProfiles.userId, userId))
      .returning();
    return updated;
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

  async getGroupMembers(groupId: string): Promise<Array<{ user: User; membership: GroupMembership; clientProfile?: ClientProfile; editorProfile?: EditorProfile }>> {
    const memberships = await db
      .select()
      .from(groupMemberships)
      .where(eq(groupMemberships.groupId, groupId));

    const members = await Promise.all(
      memberships.map(async (membership) => {
        const user = await this.getUser(membership.userId);
        if (!user) {
          throw new Error(`User not found: ${membership.userId}`);
        }
        
        let clientProfile: ClientProfile | undefined;
        let editorProfile: EditorProfile | undefined;
        
        if (user.role === 'client') {
          clientProfile = await this.getClientProfile(user.id);
        } else if (user.role === 'editor') {
          editorProfile = await this.getEditorProfile(user.id);
        }
        
        return { user, membership, clientProfile, editorProfile };
      })
    );

    return members;
  }

  async removeMemberFromGroup(userId: string, groupId: string): Promise<boolean> {
    return this.leaveGroup(userId, groupId);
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

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private clientProfiles: Map<string, ClientProfile> = new Map();
  private editorProfiles: Map<string, EditorProfile> = new Map();
  private priceGroups: Map<string, PriceGroup> = new Map();
  private groupMemberships: Map<string, GroupMembership> = new Map();
  private projectsMap: Map<string, Project> = new Map();
  private bidsMap: Map<string, Bid> = new Map();
  private messagesMap: Map<string, Message> = new Map();
  private escrowPayments: Map<string, EscrowPayment> = new Map();
  private reelsMap: Map<string, Reel> = new Map();
  private reelLikesMap: Map<string, ReelLike> = new Map();
  private reelMentionsMap: Map<string, ReelMention> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      u => u.email === emailOrUsername || u.username === emailOrUsername
    );
  }

  async createUser(userData: Partial<User>): Promise<User> {
    const now = new Date();
    const id = `user_${Math.random().toString(36).substr(2, 9)}`;
    const user: User = {
      id,
      username: userData.username!,
      email: userData.email!,
      password: userData.password!,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      role: userData.role || null,
      anonymousName: userData.anonymousName || null,
      phone: userData.phone || null,
      instagram: userData.instagram || null,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(id, user);
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const now = new Date();
    const existingUser = this.users.get(userData.id!);
    const user: User = {
      id: userData.id!,
      username: userData.username || existingUser?.username || '',
      email: userData.email || existingUser?.email || '',
      password: userData.password || existingUser?.password || '',
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      role: userData.role || existingUser?.role || null,
      anonymousName: userData.anonymousName || existingUser?.anonymousName || null,
      phone: userData.phone || existingUser?.phone || null,
      instagram: userData.instagram || existingUser?.instagram || null,
      createdAt: existingUser?.createdAt || now,
      updatedAt: now,
    };
    this.users.set(userData.id!, user);
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getClientProfile(userId: string): Promise<ClientProfile | undefined> {
    return Array.from(this.clientProfiles.values()).find(p => p.userId === userId);
  }

  async createClientProfile(profile: InsertClientProfile): Promise<ClientProfile> {
    const now = new Date();
    const id = `cp_${Math.random().toString(36).substr(2, 9)}`;
    const created: ClientProfile = {
      id,
      userId: profile.userId,
      editPreferences: profile.editPreferences || null,
      editorTypeNeeded: profile.editorTypeNeeded || null,
      createdAt: now,
      updatedAt: now,
    };
    this.clientProfiles.set(id, created);
    return created;
  }

  async updateClientProfile(userId: string, updates: Partial<InsertClientProfile>): Promise<ClientProfile> {
    const existing = await this.getClientProfile(userId);
    if (!existing) throw new Error('Profile not found');
    const updated: ClientProfile = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.clientProfiles.set(existing.id, updated);
    return updated;
  }

  async getEditorProfile(userId: string): Promise<EditorProfile | undefined> {
    return Array.from(this.editorProfiles.values()).find(p => p.userId === userId);
  }

  async createEditorProfile(profile: InsertEditorProfile): Promise<EditorProfile> {
    const now = new Date();
    const id = `ep_${Math.random().toString(36).substr(2, 9)}`;
    const created: EditorProfile = {
      id,
      userId: profile.userId,
      title: profile.title || null,
      bio: profile.bio || null,
      specialties: profile.specialties || null,
      portfolioUrls: profile.portfolioUrls || null,
      rating: profile.rating || null,
      totalProjects: profile.totalProjects || null,
      completionRate: profile.completionRate || null,
      createdAt: now,
      updatedAt: now,
    };
    this.editorProfiles.set(id, created);
    return created;
  }

  async updateEditorProfile(userId: string, updates: Partial<InsertEditorProfile>): Promise<EditorProfile> {
    const existing = await this.getEditorProfile(userId);
    if (!existing) throw new Error('Profile not found');
    const updated: EditorProfile = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.editorProfiles.set(existing.id, updated);
    return updated;
  }

  async getAllPriceGroups(): Promise<PriceGroup[]> {
    return Array.from(this.priceGroups.values());
  }

  async getPriceGroup(id: string): Promise<PriceGroup | undefined> {
    return this.priceGroups.get(id);
  }

  async createPriceGroup(group: InsertPriceGroup): Promise<PriceGroup> {
    const now = new Date();
    const id = `pg_${Math.random().toString(36).substr(2, 9)}`;
    const created: PriceGroup = {
      id,
      name: group.name,
      minBudget: group.minBudget || null,
      maxBudget: group.maxBudget || null,
      description: group.description || null,
      color: group.color || null,
      icon: group.icon || null,
      logoUrl: group.logoUrl || null,
      createdBy: group.createdBy || null,
      createdAt: now,
    };
    this.priceGroups.set(id, created);
    return created;
  }

  async updatePriceGroup(id: string, updates: Partial<InsertPriceGroup>): Promise<PriceGroup> {
    const existing = this.priceGroups.get(id);
    if (!existing) throw new Error('Group not found');
    const updated: PriceGroup = {
      ...existing,
      name: updates.name || existing.name,
      minBudget: updates.minBudget !== undefined ? updates.minBudget : existing.minBudget,
      maxBudget: updates.maxBudget !== undefined ? updates.maxBudget : existing.maxBudget,
      description: updates.description !== undefined ? updates.description : existing.description,
      color: updates.color !== undefined ? updates.color : existing.color,
      icon: updates.icon !== undefined ? updates.icon : existing.icon,
      logoUrl: updates.logoUrl !== undefined ? updates.logoUrl : existing.logoUrl,
      createdBy: updates.createdBy !== undefined ? updates.createdBy : existing.createdBy,
    };
    this.priceGroups.set(id, updated);
    return updated;
  }

  async getUserGroupMemberships(userId: string): Promise<GroupMembership[]> {
    return Array.from(this.groupMemberships.values()).filter(m => m.userId === userId);
  }

  async joinGroup(membership: InsertGroupMembership): Promise<GroupMembership> {
    const now = new Date();
    const id = `gm_${Math.random().toString(36).substr(2, 9)}`;
    const created: GroupMembership = {
      id,
      ...membership,
      joinedAt: now,
    };
    this.groupMemberships.set(id, created);
    return created;
  }

  async leaveGroup(userId: string, groupId: string): Promise<boolean> {
    const membership = Array.from(this.groupMemberships.entries()).find(
      ([_, m]) => m.userId === userId && m.groupId === groupId
    );
    if (membership) {
      this.groupMemberships.delete(membership[0]);
      return true;
    }
    return false;
  }

  async getGroupMembers(groupId: string): Promise<Array<{ user: User; membership: GroupMembership; clientProfile?: ClientProfile; editorProfile?: EditorProfile }>> {
    const memberships = Array.from(this.groupMemberships.values()).filter(m => m.groupId === groupId);
    
    const members = await Promise.all(
      memberships.map(async (membership) => {
        const user = await this.getUser(membership.userId);
        if (!user) {
          throw new Error(`User not found: ${membership.userId}`);
        }
        
        let clientProfile: ClientProfile | undefined;
        let editorProfile: EditorProfile | undefined;
        
        if (user.role === 'client') {
          clientProfile = await this.getClientProfile(user.id);
        } else if (user.role === 'editor') {
          editorProfile = await this.getEditorProfile(user.id);
        }
        
        return { user, membership, clientProfile, editorProfile };
      })
    );

    return members;
  }

  async removeMemberFromGroup(userId: string, groupId: string): Promise<boolean> {
    return this.leaveGroup(userId, groupId);
  }

  async createProject(project: InsertProject): Promise<Project> {
    const now = new Date();
    const id = `proj_${Math.random().toString(36).substr(2, 9)}`;
    const created: Project = {
      id,
      clientId: project.clientId,
      groupId: project.groupId,
      title: project.title,
      description: project.description,
      budget: project.budget,
      deadline: project.deadline,
      requirements: project.requirements || null,
      tags: project.tags || null,
      status: project.status || 'active',
      assignedEditorId: project.assignedEditorId || null,
      createdAt: now,
      updatedAt: now,
    };
    this.projectsMap.set(id, created);
    return created;
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projectsMap.get(id);
  }

  async getProjectsByGroup(groupId: string): Promise<Project[]> {
    return Array.from(this.projectsMap.values())
      .filter(p => p.groupId === groupId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getProjectsByClient(clientId: string): Promise<Project[]> {
    return Array.from(this.projectsMap.values())
      .filter(p => p.clientId === clientId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async updateProject(id: string, updates: Partial<InsertProject>): Promise<Project> {
    const existing = this.projectsMap.get(id);
    if (!existing) throw new Error('Project not found');
    const updated: Project = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.projectsMap.set(id, updated);
    return updated;
  }

  async createBid(bid: InsertBid): Promise<Bid> {
    const now = new Date();
    const id = `bid_${Math.random().toString(36).substr(2, 9)}`;
    const created: Bid = {
      id,
      projectId: bid.projectId,
      editorId: bid.editorId,
      shroudId: bid.shroudId,
      amount: bid.amount,
      deliveryTime: bid.deliveryTime,
      pitch: bid.pitch,
      status: bid.status || 'pending',
      createdAt: now,
      updatedAt: now,
    };
    this.bidsMap.set(id, created);
    return created;
  }

  async getBidsByProject(projectId: string): Promise<Bid[]> {
    return Array.from(this.bidsMap.values())
      .filter(b => b.projectId === projectId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getBid(id: string): Promise<Bid | undefined> {
    return this.bidsMap.get(id);
  }

  async updateBidStatus(id: string, status: 'pending' | 'accepted' | 'rejected'): Promise<Bid> {
    const existing = this.bidsMap.get(id);
    if (!existing) throw new Error('Bid not found');
    const updated: Bid = {
      ...existing,
      status,
      updatedAt: new Date(),
    };
    this.bidsMap.set(id, updated);
    return updated;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const now = new Date();
    const id = `msg_${Math.random().toString(36).substr(2, 9)}`;
    const created: Message = {
      id,
      groupId: message.groupId,
      senderId: message.senderId,
      content: message.content,
      messageType: message.messageType || 'text',
      relatedProjectId: message.relatedProjectId || null,
      isAnonymous: message.isAnonymous || null,
      createdAt: now,
    };
    this.messagesMap.set(id, created);
    return created;
  }

  async getMessagesByGroup(groupId: string, limit: number = 50): Promise<Message[]> {
    return Array.from(this.messagesMap.values())
      .filter(m => m.groupId === groupId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async createEscrowPayment(payment: InsertEscrowPayment): Promise<EscrowPayment> {
    const now = new Date();
    const id = `esc_${Math.random().toString(36).substr(2, 9)}`;
    const created: EscrowPayment = {
      id,
      projectId: payment.projectId,
      clientId: payment.clientId,
      editorId: payment.editorId,
      amount: payment.amount,
      platformFee: payment.platformFee,
      status: payment.status || 'pending',
      depositedAt: null,
      releasedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.escrowPayments.set(id, created);
    return created;
  }

  async getEscrowPayment(projectId: string): Promise<EscrowPayment | undefined> {
    return Array.from(this.escrowPayments.values()).find(p => p.projectId === projectId);
  }

  async updateEscrowStatus(projectId: string, status: 'pending' | 'deposited' | 'released' | 'refunded'): Promise<EscrowPayment> {
    const existing = await this.getEscrowPayment(projectId);
    if (!existing) throw new Error('Escrow payment not found');
    const now = new Date();
    const updated: EscrowPayment = {
      ...existing,
      status,
      updatedAt: now,
      depositedAt: status === 'deposited' ? now : existing.depositedAt,
      releasedAt: status === 'released' ? now : existing.releasedAt,
    };
    this.escrowPayments.set(existing.id, updated);
    return updated;
  }

  async getUserReels(userId: string): Promise<Reel[]> {
    return Array.from(this.reelsMap.values())
      .filter(r => r.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getUserLikedReels(userId: string): Promise<Reel[]> {
    const likedReelIds = Array.from(this.reelLikesMap.values())
      .filter(l => l.userId === userId)
      .map(l => l.reelId);
    return Array.from(this.reelsMap.values())
      .filter(r => likedReelIds.includes(r.id))
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getUserMentions(userId: string): Promise<(ReelMention & { reel?: Reel; mentioner?: User })[]> {
    return Array.from(this.reelMentionsMap.values())
      .filter(m => m.mentionedUserId === userId)
      .map(mention => ({
        ...mention,
        reel: mention.reelId ? this.reelsMap.get(mention.reelId) : undefined,
        mentioner: this.users.get(mention.mentionerUserId),
      }))
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getReelLikesByReelId(reelId: string): Promise<ReelLike[]> {
    return Array.from(this.reelLikesMap.values())
      .filter(l => l.reelId === reelId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }
}

export const storage = new MemStorage();
