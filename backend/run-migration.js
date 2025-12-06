#!/usr/bin/env node

// Simple migration runner
import pkg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const runMigration = async () => {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'planmate_dev',
    user: process.env.DB_USER || 'planmate_user',
    password: process.env.DB_PASSWORD || 'planmate_password',
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Read and execute migration
    const migrationPath = path.join(__dirname, 'database', 'migrations', 'add_anthropic_file_id.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('🔄 Running migration: add_anthropic_file_id...');
    await client.query(migrationSQL);
    console.log('✅ Migration completed successfully');

    // Verify the column was added
    const checkResult = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'plans' AND column_name = 'anthropic_file_id'
    `);

    if (checkResult.rows.length > 0) {
      console.log('✅ anthropic_file_id column verified in plans table');
    } else {
      console.log('❌ anthropic_file_id column not found');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
};

runMigration();
