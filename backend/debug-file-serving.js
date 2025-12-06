#!/usr/bin/env node

// Simple script to check file serving
import { query } from './src/config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const checkFileServing = async () => {
  console.log('📁 File Serving Debug Tool');
  console.log('==========================');

  try {
    // Get recent plans
    const plans = await query(`
      SELECT id, name, file_path, file_size, file_type 
      FROM plans 
      ORDER BY created_at DESC 
      LIMIT 3
    `);

    if (plans.rows.length === 0) {
      console.log('❌ No plans found in database');
      return;
    }

    console.log(`\n📋 Found ${plans.rows.length} plan(s):`);

    for (const plan of plans.rows) {
      console.log(`\n🔍 Checking: ${plan.name}`);
      console.log(`   Type: ${plan.file_type}`);
      console.log(`   Size: ${plan.file_size} bytes`);
      console.log(`   URL Path: ${plan.file_path}`);

      // Check if file exists on disk
      const uploadsDir = path.join(__dirname, 'uploads', 'plans');
      const fileName = path.basename(plan.file_path);
      const fullPath = path.join(uploadsDir, fileName);

      console.log(`   Full Path: ${fullPath}`);

      if (fs.existsSync(fullPath)) {
        const stats = fs.statSync(fullPath);
        console.log(`   ✅ File exists (${stats.size} bytes)`);
        
        if (stats.size !== plan.file_size) {
          console.log(`   ⚠️ Size mismatch: DB=${plan.file_size}, Disk=${stats.size}`);
        }
      } else {
        console.log(`   ❌ File NOT found on disk`);
      }

      // Check uploads directory structure
      console.log('\n📂 Uploads directory structure:');
      const uploadsPath = path.join(__dirname, 'uploads');
      if (fs.existsSync(uploadsPath)) {
        console.log('   ✅ uploads/ exists');
        
        const plansPath = path.join(uploadsPath, 'plans');
        if (fs.existsSync(plansPath)) {
          console.log('   ✅ uploads/plans/ exists');
          
          const files = fs.readdirSync(plansPath);
          console.log(`   📄 Files in uploads/plans/: ${files.length}`);
          files.slice(0, 5).forEach(file => {
            console.log(`      - ${file}`);
          });
        } else {
          console.log('   ❌ uploads/plans/ does NOT exist');
        }
      } else {
        console.log('   ❌ uploads/ directory does NOT exist');
      }
    }

    console.log('\n🌐 URLs to test in browser:');
    plans.rows.forEach(plan => {
      const fileName = path.basename(plan.file_path);
      console.log(`   ${plan.name}: http://localhost:3001/uploads/plans/${fileName}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

checkFileServing();
