import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from "ws";
import { sql } from 'drizzle-orm';
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

async function pushSchema() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle({ client: pool, schema });

  console.log("Pushing schema to database...");

  try {
    // Create all tables by executing the schema
    // This is a simplified approach - drizzle-kit push would be better but isn't accessible from shell
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR PRIMARY KEY,
        sess JSONB NOT NULL,
        expire TIMESTAMP NOT NULL
      );
      CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions (expire);
    `);

    await db.execute(sql`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('client', 'editor', 'admin');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE project_status AS ENUM ('active', 'assigned', 'completed', 'cancelled');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE bid_status AS ENUM ('pending', 'accepted', 'rejected');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE escrow_status AS ENUM ('pending', 'deposited', 'released', 'refunded');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        username VARCHAR UNIQUE NOT NULL,
        email VARCHAR UNIQUE NOT NULL,
        password VARCHAR NOT NULL,
        first_name VARCHAR,
        last_name VARCHAR,
        profile_image_url VARCHAR,
        role user_role,
        anonymous_name VARCHAR,
        phone VARCHAR,
        instagram VARCHAR,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS client_profiles (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        edit_preferences TEXT,
        editor_type_needed VARCHAR,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS editor_profiles (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        title VARCHAR,
        bio TEXT,
        specialties TEXT[],
        portfolio_urls TEXT[],
        rating DECIMAL(3, 2) DEFAULT 0,
        total_projects INTEGER DEFAULT 0,
        completion_rate DECIMAL(5, 2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS price_groups (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR NOT NULL,
        min_budget DECIMAL(10, 2) NOT NULL,
        max_budget DECIMAL(10, 2),
        description TEXT,
        color VARCHAR NOT NULL,
        icon VARCHAR NOT NULL,
        logo_url VARCHAR,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS group_memberships (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        group_id VARCHAR NOT NULL REFERENCES price_groups(id),
        joined_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        client_id VARCHAR NOT NULL REFERENCES users(id),
        group_id VARCHAR NOT NULL REFERENCES price_groups(id),
        title VARCHAR NOT NULL,
        description TEXT NOT NULL,
        budget DECIMAL(10, 2) NOT NULL,
        deadline TIMESTAMP NOT NULL,
        requirements TEXT[],
        tags TEXT[],
        status project_status NOT NULL DEFAULT 'active',
        assigned_editor_id VARCHAR REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS bids (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id VARCHAR NOT NULL REFERENCES projects(id),
        editor_id VARCHAR NOT NULL REFERENCES users(id),
        shroud_id VARCHAR NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        delivery_time INTEGER NOT NULL,
        pitch TEXT NOT NULL,
        status bid_status NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS messages (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        group_id VARCHAR NOT NULL REFERENCES price_groups(id),
        sender_id VARCHAR NOT NULL REFERENCES users(id),
        content TEXT NOT NULL,
        message_type VARCHAR NOT NULL DEFAULT 'text',
        related_project_id VARCHAR REFERENCES projects(id),
        is_anonymous BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS escrow_payments (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id VARCHAR NOT NULL REFERENCES projects(id),
        client_id VARCHAR NOT NULL REFERENCES users(id),
        editor_id VARCHAR NOT NULL REFERENCES users(id),
        amount DECIMAL(10, 2) NOT NULL,
        platform_fee DECIMAL(10, 2) NOT NULL,
        status escrow_status NOT NULL DEFAULT 'pending',
        deposited_at TIMESTAMP,
        released_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS reels (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        video_url VARCHAR NOT NULL,
        thumbnail_url VARCHAR,
        caption TEXT,
        tags TEXT[],
        likes_count INTEGER DEFAULT 0,
        views_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS reel_likes (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        reel_id VARCHAR NOT NULL REFERENCES reels(id),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS reel_mentions (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        reel_id VARCHAR REFERENCES reels(id),
        message_id VARCHAR REFERENCES messages(id),
        mentioned_user_id VARCHAR NOT NULL REFERENCES users(id),
        mentioner_user_id VARCHAR NOT NULL REFERENCES users(id),
        content TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("✅ Schema pushed successfully!");
  } catch (error) {
    console.error("❌ Error pushing schema:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

pushSchema().catch(console.error);
