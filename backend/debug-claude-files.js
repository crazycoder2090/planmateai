#!/usr/bin/env node

// Test script to debug Claude Files API integration
import { claudeFilesService } from './src/services/claudeFiles.js';
import { query } from './src/config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const debugClaudeFiles = async () => {
  console.log('🔍 PlanMate Claude Files API Debug Tool');
  console.log('=====================================');

  // Check environment
  console.log('\n📋 Environment Check:');
  console.log('Claude API Key:', process.env.CLAUDE_API_KEY ? '✅ Set' : '❌ Missing');
  console.log('Claude API URL:', process.env.CLAUDE_API_URL || 'https://api.anthropic.com/v1');

  try {
    // Check database connection
    console.log('\n🗄️ Database Check:');
    const dbResult = await query('SELECT COUNT(*) FROM plans');
    console.log('✅ Database connected - Plans count:', dbResult.rows[0].count);

    // Check plans with missing anthropic_file_id
    const missingFiles = await query(`
      SELECT id, name, file_path, file_type, anthropic_file_id 
      FROM plans 
      WHERE anthropic_file_id IS NULL
      ORDER BY created_at DESC
      LIMIT 5
    `);

    console.log('\n📁 Plans without Claude File ID:');
    if (missingFiles.rows.length === 0) {
      console.log('✅ All plans have been uploaded to Claude Files API');
    } else {
      missingFiles.rows.forEach(plan => {
        console.log(`- ${plan.name} (${plan.file_type})`);
        console.log(`  ID: ${plan.id}`);
        console.log(`  Path: ${plan.file_path}`);
        console.log('');
      });

      // Try to upload the first missing file
      const testPlan = missingFiles.rows[0];
      console.log(`\n🧪 Testing upload for: ${testPlan.name}`);
      
      try {
        const fileId = await claudeFilesService.uploadPlanFile(testPlan.id);
        if (fileId) {
          console.log('✅ Successfully uploaded to Claude Files API:', fileId);
        } else {
          console.log('❌ Failed to upload to Claude Files API');
        }
      } catch (error) {
        console.log('❌ Upload error:', error.message);
        
        // Check common issues
        if (error.message.includes('401')) {
          console.log('💡 This looks like an API key issue');
        } else if (error.message.includes('400')) {
          console.log('💡 This might be a file format or size issue');
        } else if (error.message.includes('ENOENT')) {
          console.log('💡 The file might not exist on disk');
        }
      }
    }

    // Check plans with Claude File ID
    const uploadedFiles = await query(`
      SELECT id, name, anthropic_file_id, created_at 
      FROM plans 
      WHERE anthropic_file_id IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 3
    `);

    console.log('\n✅ Plans uploaded to Claude Files API:');
    if (uploadedFiles.rows.length === 0) {
      console.log('❌ No plans have been uploaded to Claude Files API yet');
    } else {
      uploadedFiles.rows.forEach(plan => {
        console.log(`- ${plan.name}`);
        console.log(`  Claude File ID: ${plan.anthropic_file_id}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }

  console.log('\n📋 Recommendations:');
  console.log('1. Check backend logs when uploading files');
  console.log('2. Verify files exist in uploads/plans/ directory');
  console.log('3. Test Claude API key with a simple request');
  console.log('4. Check browser Network tab for failed API calls');
};

debugClaudeFiles();
