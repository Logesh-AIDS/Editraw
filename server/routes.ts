import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, hashPassword, comparePassword } from "./auth";
import { insertProjectSchema, insertBidSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import { isAdmin } from "./adminUtils";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  setupAuth(app);

  // Auth routes
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const { email, password, role, mobile, editorTypeNeeded, editingTypes } = req.body;

      // Validate required fields
      if (!email || !password || !role) {
        return res.status(400).json({ message: "Email, password, and role are required" });
      }

      if (role !== 'client' && role !== 'editor') {
        return res.status(400).json({ message: "Role must be either 'client' or 'editor'" });
      }

      // Check if email already exists
      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Auto-generate username based on role
      const allUsers = await storage.getAllUsers();
      const usersOfRole = allUsers.filter(u => u.role === role);
      const nextNumber = usersOfRole.length + 1;
      const username = role === 'client' 
        ? `Client#${nextNumber.toString().padStart(4, '0')}`
        : `Editor#${nextNumber.toString().padStart(4, '0')}`;

      // Generate anonymous name for clients
      const anonymousName = role === 'client' 
        ? `Anonymous#${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`
        : username;

      // Hash password and create user
      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        role,
        phone: mobile || null,
        anonymousName,
      });

      // Create profile based on role
      if (role === 'client') {
        await storage.createClientProfile({
          userId: user.id,
          editorTypeNeeded: editorTypeNeeded || null,
        });
      } else if (role === 'editor') {
        await storage.createEditorProfile({
          userId: user.id,
          specialties: editingTypes || [],
        });
      }

      // Set session (auto-login)
      req.session.userId = user.id;

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error during signup:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { emailOrUsername, password } = req.body;

      if (!emailOrUsername || !password) {
        return res.status(400).json({ message: "Username/email and password are required" });
      }

      // Find user by email or username
      const user = await storage.getUserByEmailOrUsername(emailOrUsername);
      if (!user) {
        return res.status(401).json({ message: "Invalid username/email or password" });
      }

      // Verify password
      const isValid = await comparePassword(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid username/email or password" });
      }

      // Set session
      req.session.userId = user.id;

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({ message: "Failed to login" });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get('/api/auth/user', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get client profile if user is a client
      let clientProfile = null;
      if (user.role === 'client') {
        clientProfile = await storage.getClientProfile(userId);
      }

      // Get editor profile if user is an editor
      let editorProfile = null;
      if (user.role === 'editor') {
        editorProfile = await storage.getEditorProfile(userId);
      }

      // Return user without password
      const { password: _, ...userWithoutPassword } = user;
      res.json({ ...userWithoutPassword, clientProfile, editorProfile });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User registration/profile setup
  app.post('/api/users/setup', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { role, anonymousName, phone, instagram, clientProfile, editorProfile } = req.body;
      
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update user with role and personal details
      await storage.upsertUser({
        id: userId,
        username: currentUser.username,
        email: currentUser.email,
        password: currentUser.password,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        profileImageUrl: currentUser.profileImageUrl,
        role,
        anonymousName,
        phone,
        instagram,
      });

      // Create client profile if role is client
      if (role === 'client' && clientProfile) {
        await storage.createClientProfile({
          userId,
          editPreferences: clientProfile.editPreferences,
        });
      }

      // Create editor profile if role is editor
      if (role === 'editor' && editorProfile) {
        await storage.createEditorProfile({
          userId,
          ...editorProfile,
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error setting up user:", error);
      res.status(500).json({ message: "Failed to setup user" });
    }
  });

  // Get user's group memberships
  app.get('/api/user/memberships', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const memberships = await storage.getUserGroupMemberships(userId);
      res.json(memberships);
    } catch (error) {
      console.error("Error fetching memberships:", error);
      res.status(500).json({ message: "Failed to fetch memberships" });
    }
  });

  // Update user profile
  app.post('/api/users/update-profile', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { firstName, lastName, title, bio, specialties, anonymousName, clientProfile } = req.body;

      // Get current user
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update basic user info
      const userUpdateData: any = {
        id: userId,
        username: currentUser.username,
        email: currentUser.email,
        password: currentUser.password,
        profileImageUrl: currentUser.profileImageUrl,
        role: currentUser.role,
      };

      // Update fields based on role
      if (currentUser.role === 'client') {
        // For clients, update anonymous name
        if (anonymousName !== undefined) {
          userUpdateData.anonymousName = anonymousName;
        }
        // Keep existing values for other fields
        userUpdateData.firstName = currentUser.firstName;
        userUpdateData.lastName = currentUser.lastName;
        userUpdateData.anonymousName = anonymousName || currentUser.anonymousName;
      } else if (currentUser.role === 'editor') {
        // For editors, update first and last name
        userUpdateData.firstName = firstName !== undefined ? firstName : currentUser.firstName;
        userUpdateData.lastName = lastName !== undefined ? lastName : currentUser.lastName;
        userUpdateData.anonymousName = currentUser.anonymousName;
      }

      await storage.upsertUser(userUpdateData);

      // Update client profile if user is a client
      if (currentUser.role === 'client' && clientProfile) {
        const existingProfile = await storage.getClientProfile(userId);
        
        if (existingProfile) {
          await storage.updateClientProfile(userId, {
            editPreferences: clientProfile.editPreferences,
            editorTypeNeeded: clientProfile.editorTypeNeeded,
          });
        } else {
          await storage.createClientProfile({
            userId,
            editPreferences: clientProfile.editPreferences,
            editorTypeNeeded: clientProfile.editorTypeNeeded,
          });
        }
      }

      // Update editor profile if user is an editor
      if (currentUser.role === 'editor') {
        const existingProfile = await storage.getEditorProfile(userId);
        
        if (existingProfile) {
          await storage.updateEditorProfile(userId, {
            title,
            bio,
            specialties,
          });
        } else {
          await storage.createEditorProfile({
            userId,
            title,
            bio,
            specialties,
          });
        }
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Price groups
  app.post('/api/groups', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const user = await storage.getUser(userId);
      
      if (!isAdmin(user)) {
        return res.status(403).json({ message: "Only admins can create groups" });
      }
      
      // Validate request body
      const createSchema = z.object({
        name: z.string().min(1, "Group name is required").max(100),
        description: z.string().max(500).optional(),
        color: z.string().optional(),
        icon: z.string().optional(),
      });
      
      const validated = createSchema.parse(req.body);
      
      // Create the group
      const group = await storage.createPriceGroup({
        ...validated,
        createdBy: userId,
      });
      
      // Broadcast group creation
      if (wss) {
        broadcast({
          type: "group_created",
          group,
        });
      }
      
      res.json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Error creating group:", error);
      res.status(500).json({ message: "Failed to create group" });
    }
  });

  app.get('/api/groups', async (req, res) => {
    try {
      const groups = await storage.getAllPriceGroups();
      res.json(groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  app.get('/api/groups/:groupId', async (req, res) => {
    try {
      const { groupId } = req.params;
      const group = await storage.getPriceGroup(groupId);
      if (!group) {
        return res.status(404).json({ message: "Group not found" });
      }
      res.json(group);
    } catch (error) {
      console.error("Error fetching group:", error);
      res.status(500).json({ message: "Failed to fetch group" });
    }
  });

  app.patch('/api/groups/:groupId', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { groupId } = req.params;
      
      // Get user to check if they are admin
      const user = await storage.getUser(userId);
      if (!isAdmin(user)) {
        return res.status(403).json({ message: "Only admins can update groups" });
      }
      
      // Validate request body
      const updateSchema = z.object({
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional(),
        logoUrl: z.string().url().optional(),
      });
      
      const validated = updateSchema.parse(req.body);
      
      // Update the group
      const updated = await storage.updatePriceGroup(groupId, validated);
      
      // Broadcast group update
      if (wss) {
        broadcast({
          type: "group_updated",
          groupId,
          group: updated,
        });
      }
      
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Error updating group:", error);
      res.status(500).json({ message: "Failed to update group" });
    }
  });

  app.post('/api/groups/:groupId/join', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { groupId } = req.params;

      const membership = await storage.joinGroup({ userId, groupId });
      
      // Broadcast membership change
      if (wss) {
        broadcast({
          type: "member_joined",
          groupId,
          userId,
        });
      }
      
      res.json(membership);
    } catch (error) {
      console.error("Error joining group:", error);
      res.status(500).json({ message: "Failed to join group" });
    }
  });

  app.post('/api/groups/:groupId/leave', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { groupId } = req.params;

      const success = await storage.leaveGroup(userId, groupId);
      if (!success) {
        return res.status(404).json({ message: "Membership not found" });
      }
      
      // Broadcast membership change
      if (wss) {
        broadcast({
          type: "member_left",
          groupId,
          userId,
        });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error leaving group:", error);
      res.status(500).json({ message: "Failed to leave group" });
    }
  });

  app.get('/api/groups/:groupId/members', isAuthenticated, async (req, res) => {
    try {
      const { groupId } = req.params;
      const userId = req.session.userId!;
      const currentUser = await storage.getUser(userId);
      
      const members = await storage.getGroupMembers(groupId);
      
      const isAdmin = currentUser?.role === 'admin';
      
      const sanitizedMembers = members.map(({ user, membership, clientProfile, editorProfile }) => {
        if (isAdmin) {
          return {
            user: {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              role: user.role,
              anonymousName: user.anonymousName,
              profileImageUrl: user.profileImageUrl,
              phone: user.phone,
              instagram: user.instagram,
            },
            membership,
            clientProfile,
            editorProfile,
          };
        }
        
        if (user.role === 'client') {
          return {
            user: {
              id: user.id,
              role: user.role,
              anonymousName: user.anonymousName,
              profileImageUrl: user.profileImageUrl,
            },
            membership,
          };
        }
        
        return {
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            profileImageUrl: user.profileImageUrl,
          },
          membership,
          editorProfile,
        };
      });
      
      res.json(sanitizedMembers);
    } catch (error) {
      console.error("Error fetching group members:", error);
      res.status(500).json({ message: "Failed to fetch group members" });
    }
  });

  app.delete('/api/groups/:groupId/members/:memberId', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { groupId, memberId } = req.params;
      
      const user = await storage.getUser(userId);
      if (!isAdmin(user)) {
        return res.status(403).json({ message: "Only admins can remove members" });
      }
      
      const success = await storage.removeMemberFromGroup(memberId, groupId);
      if (!success) {
        return res.status(404).json({ message: "Member not found in group" });
      }
      
      // Broadcast membership change
      if (wss) {
        broadcast({
          type: "member_removed",
          groupId,
          userId: memberId,
        });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing member:", error);
      res.status(500).json({ message: "Failed to remove member" });
    }
  });

  // Admin route to view user details
  app.get('/api/admin/users/:userId', isAuthenticated, async (req, res) => {
    try {
      const currentUserId = req.session.userId!;
      const { userId } = req.params;
      
      const currentUser = await storage.getUser(currentUserId);
      if (!isAdmin(currentUser)) {
        return res.status(403).json({ message: "Only admins can view user details" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get profile based on role
      let profile = null;
      if (user.role === 'client') {
        profile = await storage.getClientProfile(userId);
      } else if (user.role === 'editor') {
        profile = await storage.getEditorProfile(userId);
      }
      
      // Return full user details (excluding password)
      const { password: _, ...userWithoutPassword } = user;
      res.json({
        ...userWithoutPassword,
        profile,
      });
    } catch (error) {
      console.error("Error fetching user details:", error);
      res.status(500).json({ message: "Failed to fetch user details" });
    }
  });

  // Projects
  app.post('/api/projects', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const projectData = insertProjectSchema.parse({
        ...req.body,
        clientId: userId,
      });

      const project = await storage.createProject(projectData);
      
      // Create a message in the group feed for the project
      await storage.createMessage({
        groupId: project.groupId,
        senderId: userId,
        content: `New project posted: ${project.title}`,
        messageType: 'project',
        relatedProjectId: project.id,
        isAnonymous: false,
      });

      res.json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  app.get('/api/groups/:groupId/projects', async (req, res) => {
    try {
      const { groupId } = req.params;
      const projects = await storage.getProjectsByGroup(groupId);
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.get('/api/projects/:projectId', async (req, res) => {
    try {
      const { projectId } = req.params;
      const project = await storage.getProject(projectId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Bids
  app.post('/api/projects/:projectId/bids', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { projectId } = req.params;
      
      // Generate shroud ID for anonymity
      const shroudId = `shroud_${Math.random().toString(36).substr(2, 9)}`;
      
      const bidData = insertBidSchema.parse({
        ...req.body,
        projectId,
        editorId: userId,
        shroudId,
      });

      const bid = await storage.createBid(bidData);
      res.json(bid);
    } catch (error) {
      console.error("Error creating bid:", error);
      res.status(500).json({ message: "Failed to create bid" });
    }
  });

  app.get('/api/projects/:projectId/bids', isAuthenticated, async (req, res) => {
    try {
      const { projectId } = req.params;
      const bids = await storage.getBidsByProject(projectId);
      
      // Return anonymized bids (hide editor identity unless bid is accepted)
      const anonymizedBids = bids.map(bid => ({
        ...bid,
        editorId: bid.status === 'accepted' ? bid.editorId : null,
      }));
      
      res.json(anonymizedBids);
    } catch (error) {
      console.error("Error fetching bids:", error);
      res.status(500).json({ message: "Failed to fetch bids" });
    }
  });

  app.post('/api/bids/:bidId/accept', isAuthenticated, async (req, res) => {
    try {
      const { bidId } = req.params;
      const userId = req.session.userId!;
      
      // Get the bid and verify the user is the project owner
      const bid = await storage.getBid(bidId);
      if (!bid) {
        return res.status(404).json({ message: "Bid not found" });
      }

      const project = await storage.getProject(bid.projectId);
      if (!project || project.clientId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      // Accept the bid and update project
      const acceptedBid = await storage.updateBidStatus(bidId, 'accepted');
      await storage.updateProject(bid.projectId, {
        status: 'assigned',
        assignedEditorId: bid.editorId,
      });

      // Create escrow payment
      const platformFee = parseFloat(bid.amount) * 0.05; // 5% platform fee
      await storage.createEscrowPayment({
        projectId: bid.projectId,
        clientId: userId,
        editorId: bid.editorId,
        amount: bid.amount,
        platformFee: platformFee.toString(),
        status: 'pending',
      });

      res.json(acceptedBid);
    } catch (error) {
      console.error("Error accepting bid:", error);
      res.status(500).json({ message: "Failed to accept bid" });
    }
  });

  // Messages
  app.get('/api/groups/:groupId/messages', async (req, res) => {
    try {
      const { groupId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const messages = await storage.getMessagesByGroup(groupId, limit);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/groups/:groupId/messages', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const { groupId } = req.params;
      
      const messageData = insertMessageSchema.parse({
        ...req.body,
        groupId,
        senderId: userId,
      });

      const message = await storage.createMessage(messageData);
      res.json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // Escrow
  app.get('/api/projects/:projectId/escrow', isAuthenticated, async (req, res) => {
    try {
      const { projectId } = req.params;
      const escrow = await storage.getEscrowPayment(projectId);
      res.json(escrow);
    } catch (error) {
      console.error("Error fetching escrow:", error);
      res.status(500).json({ message: "Failed to fetch escrow" });
    }
  });

  app.post('/api/projects/:projectId/escrow/deposit', isAuthenticated, async (req: any, res) => {
    try {
      const { projectId } = req.params;
      // In a real implementation, this would integrate with a payment processor
      // For now, we'll just update the status to simulate escrow deposit
      const escrow = await storage.updateEscrowStatus(projectId, 'deposited');
      res.json(escrow);
    } catch (error) {
      console.error("Error depositing to escrow:", error);
      res.status(500).json({ message: "Failed to deposit to escrow" });
    }
  });

  app.post('/api/projects/:projectId/escrow/release', isAuthenticated, async (req: any, res) => {
    try {
      const { projectId } = req.params;
      const escrow = await storage.updateEscrowStatus(projectId, 'released');
      
      // Update project status to completed
      await storage.updateProject(projectId, { status: 'completed' });
      
      res.json(escrow);
    } catch (error) {
      console.error("Error releasing escrow:", error);
      res.status(500).json({ message: "Failed to release escrow" });
    }
  });

  // Initialize default price groups if they don't exist
  app.post('/api/admin/init-groups', async (req, res) => {
    try {
      const existingGroups = await storage.getAllPriceGroups();
      if (existingGroups.length === 0) {
        const defaultGroups = [
          {
            name: "Budget ($50-200)",
            minBudget: "50",
            maxBudget: "200",
            description: "Affordable editing for small projects",
            color: "green",
            icon: "fas fa-dollar-sign",
          },
          {
            name: "Standard ($200-500)",
            minBudget: "200",
            maxBudget: "500",
            description: "Professional quality editing",
            color: "blue",
            icon: "fas fa-star",
          },
          {
            name: "Premium ($500-1500)",
            minBudget: "500",
            maxBudget: "1500",
            description: "High-end editing with advanced features",
            color: "purple",
            icon: "fas fa-crown",
          },
          {
            name: "Enterprise ($1500+)",
            minBudget: "1500",
            maxBudget: null,
            description: "Enterprise-level editing services",
            color: "amber",
            icon: "fas fa-building",
          },
        ];

        for (const group of defaultGroups) {
          await storage.createPriceGroup(group);
        }
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error initializing groups:", error);
      res.status(500).json({ message: "Failed to initialize groups" });
    }
  });

  // Admin endpoint to run database migrations (disabled for in-memory storage)
  app.post('/api/admin/run-migrations', isAuthenticated, async (req, res) => {
    res.json({ success: true, message: "Migrations not needed for in-memory storage" });
  });

  // Admin endpoint to export user data to CSV
  app.get('/api/admin/export-users', isAuthenticated, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const currentUser = await storage.getUser(userId);

      // Check if user is admin
      if (!currentUser || currentUser.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can export user data" });
      }

      // Get all users
      const users = await storage.getAllUsers();

      // Get profiles for each user
      const usersWithProfiles = await Promise.all(
        users.map(async (user) => {
          let profile = null;
          if (user.role === 'client') {
            profile = await storage.getClientProfile(user.id);
          } else if (user.role === 'editor') {
            profile = await storage.getEditorProfile(user.id);
          }
          return { ...user, profile };
        })
      );

      // Create CSV header
      const csvHeader = 'ID,Email,First Name,Last Name,Role,Anonymous Name,Phone,Instagram,Edit Preferences,Title,Bio,Specialties,Created At\n';

      // Create CSV rows
      const csvRows = usersWithProfiles.map((user) => {
        const editPreferences = user.role === 'client' && user.profile ? (user.profile as any).editPreferences || '' : '';
        const title = user.role === 'editor' && user.profile ? (user.profile as any).title || '' : '';
        const bio = user.role === 'editor' && user.profile ? (user.profile as any).bio || '' : '';
        const specialties = user.role === 'editor' && user.profile ? ((user.profile as any).specialties || []).join('; ') : '';

        return `"${user.id}","${user.email || ''}","${user.firstName || ''}","${user.lastName || ''}","${user.role}","${user.anonymousName || ''}","${user.phone || ''}","${user.instagram || ''}","${editPreferences}","${title}","${bio}","${specialties}","${user.createdAt}"`;
      }).join('\n');

      const csv = csvHeader + csvRows;

      // Set headers for CSV download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=users-export.csv');
      res.send(csv);
    } catch (error) {
      console.error("Error exporting users:", error);
      res.status(500).json({ message: "Failed to export user data" });
    }
  });

  app.get('/api/users/:userId/reels', async (req, res) => {
    try {
      const { userId } = req.params;
      const reels = await storage.getUserReels(userId);
      res.json(reels);
    } catch (error) {
      console.error("Error fetching user reels:", error);
      res.status(500).json({ message: "Failed to fetch reels" });
    }
  });

  app.get('/api/users/:userId/liked-reels', async (req, res) => {
    try {
      const { userId } = req.params;
      const reels = await storage.getUserLikedReels(userId);
      res.json(reels);
    } catch (error) {
      console.error("Error fetching liked reels:", error);
      res.status(500).json({ message: "Failed to fetch liked reels" });
    }
  });

  app.get('/api/users/:userId/mentions', async (req, res) => {
    try {
      const { userId } = req.params;
      const mentions = await storage.getUserMentions(userId);
      res.json(mentions);
    } catch (error) {
      console.error("Error fetching mentions:", error);
      res.status(500).json({ message: "Failed to fetch mentions" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time messaging
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Helper function to broadcast to all clients
  const broadcast = (message: any) => {
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  };

  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        
        // Broadcast message to all connected clients
        // In a production app, you'd want to filter by group membership
        wss.clients.forEach((client: WebSocket) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
          }
        });
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}
