// Simple migration runner for manual elements
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from './src/config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  try {
    console.log('🚀 Running manual elements migration...');
    
    // Read the migration file
    const migrationPath = path.join(__dirname, 'database', 'migrations', '002_add_manual_elements.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await query(migrationSQL);
    
    console.log('✅ Manual elements migration completed successfully!');
    console.log('📋 Created:');
    console.log('   - manual_elements table');
    console.log('   - Added overrides to detected_elements table');
    console.log('   - Created indexes and triggers');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

runMigration();
