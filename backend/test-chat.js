#!/usr/bin/env node

// Test the chat with plan API directly
import { query } from './src/config/database.js';
import { claudeFilesService } from './src/services/claudeFiles.js';
import dotenv from 'dotenv';

dotenv.config();

const testChatAPI = async () => {
  console.log('🧪 Testing Chat with Plan API');
  console.log('============================');

  try {
    // Get a plan that should be ready for chat
    const planResult = await query(`
      SELECT id, name, anthropic_file_id 
      FROM plans 
      WHERE anthropic_file_id IS NOT NULL 
      ORDER BY created_at DESC 
      LIMIT 1
    `);

    if (planResult.rows.length === 0) {
      console.log('❌ No plans with Claude file ID found');
      return;
    }

    const plan = planResult.rows[0];
    console.log(`\n📋 Testing with plan: ${plan.name}`);
    console.log(`   Plan ID: ${plan.id}`);
    console.log(`   Claude File ID: ${plan.anthropic_file_id}`);

    // Test the chat functionality
    const testMessage = "What type of building is shown in this plan?";
    console.log(`\n💬 Testing message: "${testMessage}"`);

    try {
      const response = await claudeFilesService.chatWithPlan(plan.id, testMessage);
      console.log('\n✅ Chat API Success!');
      console.log('Response:', response.message.substring(0, 200) + '...');
    } catch (chatError) {
      console.log('\n❌ Chat API Failed:');
      console.log('Error:', chatError.message);
      
      // Test if the file still exists in Claude
      try {
        const fileInfo = await claudeFilesService.getFileInfo(plan.anthropic_file_id);
        if (fileInfo) {
          console.log('✅ File still exists in Claude Files API');
        } else {
          console.log('❌ File not found in Claude Files API');
        }
      } catch (fileError) {
        console.log('❌ Cannot check file in Claude:', fileError.message);
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

testChatAPI();
