import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import { sql } from 'drizzle-orm';
import * as schema from '../shared/schema';

async function runMigration() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle({ client: pool, schema });

  console.log('Running database migrations...');

  try {
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS anonymous_name VARCHAR,
      ADD COLUMN IF NOT EXISTS phone VARCHAR,
      ADD COLUMN IF NOT EXISTS instagram VARCHAR;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS client_profiles (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        edit_preferences TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

runMigration().catch((err) => {
  console.error('Error running migrations:', err);
  process.exit(1);
});
