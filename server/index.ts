import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { pool, db } from "./db";
import { sql } from "drizzle-orm";

const app = express();

async function initializeDatabase() {
  try {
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
        min_budget DECIMAL(10, 2),
        max_budget DECIMAL(10, 2),
        description TEXT,
        color VARCHAR DEFAULT 'blue',
        icon VARCHAR DEFAULT 'fas fa-users',
        logo_url VARCHAR,
        created_by VARCHAR REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(sql`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'price_groups' AND column_name = 'created_by'
        ) THEN
          ALTER TABLE price_groups ADD COLUMN created_by VARCHAR REFERENCES users(id);
        END IF;
        
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'price_groups' AND column_name = 'min_budget' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE price_groups ALTER COLUMN min_budget DROP NOT NULL;
        END IF;
        
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'price_groups' AND column_name = 'color' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE price_groups ALTER COLUMN color DROP NOT NULL;
          ALTER TABLE price_groups ALTER COLUMN color SET DEFAULT 'blue';
        END IF;
        
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'price_groups' AND column_name = 'icon' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE price_groups ALTER COLUMN icon DROP NOT NULL;
          ALTER TABLE price_groups ALTER COLUMN icon SET DEFAULT 'fas fa-users';
        END IF;
      END $$;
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

    log("Database initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await initializeDatabase();
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    console.error(err);
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
