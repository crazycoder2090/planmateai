#!/usr/bin/env node

// Quick fix for database column
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pkg;

const fixDatabase = async () => {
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

    // Add the missing column
    await client.query(`
      ALTER TABLE plans 
      ADD COLUMN IF NOT EXISTS anthropic_file_id VARCHAR(255)
    `);
    console.log('✅ Added anthropic_file_id column');

    // Add index
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plans_anthropic_file_id 
      ON plans(anthropic_file_id)
    `);
    console.log('✅ Added index for anthropic_file_id');

    // Verify
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'plans' AND column_name = 'anthropic_file_id'
    `);

    if (result.rows.length > 0) {
      console.log('✅ anthropic_file_id column verified');
    } else {
      console.log('❌ Column still missing');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
};

fixDatabase();
