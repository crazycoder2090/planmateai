#!/usr/bin/env node

// Script to create admin user manually
import bcrypt from 'bcryptjs';
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: './backend/.env' });

const { Client } = pkg;

const createAdminUser = async () => {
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

    // Check if admin user already exists
    const existingUser = await client.query(
      'SELECT id FROM users WHERE email = $1',
      ['admin@planmate.com']
    );

    if (existingUser.rows.length > 0) {
      console.log('ℹ️ Admin user already exists');
      
      // Update password to make sure it's correct
      const passwordHash = await bcrypt.hash('admin123', 12);
      await client.query(
        'UPDATE users SET password_hash = $1 WHERE email = $2',
        [passwordHash, 'admin@planmate.com']
      );
      console.log('✅ Admin password updated');
    } else {
      // Create new admin user
      const passwordHash = await bcrypt.hash('admin123', 12);
      const result = await client.query(
        `INSERT INTO users (email, password_hash, name, is_active) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, name`,
        ['admin@planmate.com', passwordHash, 'Admin User', true]
      );

      console.log('✅ Admin user created:', result.rows[0]);
    }

    // Create sample project
    const projectResult = await client.query(
      `INSERT INTO projects (user_id, name, description) 
       SELECT u.id, 'Sample Office Building', 'A sample project for demonstration purposes'
       FROM users u WHERE u.email = 'admin@planmate.com'
       ON CONFLICT DO NOTHING
       RETURNING id, name`
    );

    if (projectResult.rows.length > 0) {
      console.log('✅ Sample project created:', projectResult.rows[0]);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
};

createAdminUser();
