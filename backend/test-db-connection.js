// Quick database connection test
import dotenv from 'dotenv';
import pkg from 'pg';

dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'planmate_dev',
  user: process.env.DB_USER || 'planmate_user',
  password: process.env.DB_PASSWORD || 'planmate_password',
});

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✅ Database connected successfully!');
    console.log('⏰ Current time:', result.rows[0].current_time);
    console.log('🗄️ PostgreSQL version:', result.rows[0].pg_version.split(' ')[0]);
    
    // Check if manual_elements table already exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'manual_elements'
      );
    `);
    
    if (tableCheck.rows[0].exists) {
      console.log('ℹ️  manual_elements table already exists - migration may have run already');
    } else {
      console.log('📋 manual_elements table does not exist - ready for migration');
    }
    
    client.release();
    await pool.end();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('💡 Make sure PostgreSQL is running and check your .env settings');
    await pool.end();
    return false;
  }
}

testConnection();
