#!/usr/bin/env node

// Advanced debug script for chat API issues
import { query } from './src/config/database.js';
import { claudeFilesService } from './src/services/claudeFiles.js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

const debugChatIssues = async () => {
  console.log('🔍 Advanced Chat API Debug');
  console.log('===========================');

  try {
    // 1. Check Claude API key directly
    console.log('\n1️⃣ Testing Claude API key...');
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-4-opus-20250514',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'test' }]
        })
      });

      if (response.ok) {
        console.log('✅ Claude API key works');
      } else {
        const error = await response.text();
        console.log('❌ Claude API key issue:', response.status, error);
      }
    } catch (apiError) {
      console.log('❌ Cannot reach Claude API:', apiError.message);
    }

    // 2. Check if files exist in Claude
    console.log('\n2️⃣ Checking files in Claude Files API...');
    const plansResult = await query(`
      SELECT id, name, anthropic_file_id 
      FROM plans 
      WHERE anthropic_file_id IS NOT NULL 
      LIMIT 3
    `);

    for (const plan of plansResult.rows) {
      try {
        const fileInfo = await claudeFilesService.getFileInfo(plan.anthropic_file_id);
        if (fileInfo) {
          console.log(`✅ ${plan.name}: File exists in Claude`);
        } else {
          console.log(`❌ ${plan.name}: File not found in Claude`);
        }
      } catch (error) {
        console.log(`❌ ${plan.name}: Error checking file:`, error.message);
      }
    }

    // 3. Test chat with file directly
    console.log('\n3️⃣ Testing direct chat with file...');
    if (plansResult.rows.length > 0) {
      const testPlan = plansResult.rows[0];
      try {
        const chatResponse = await claudeFilesService.chatWithFile(
          testPlan.anthropic_file_id,
          'What do you see in this file?',
          { model: 'claude-4-opus-20250514', maxTokens: 100 }
        );
        console.log('✅ Direct chat works:', chatResponse.message.substring(0, 100) + '...');
      } catch (chatError) {
        console.log('❌ Direct chat failed:', chatError.message);
        
        // Check if it's a specific Claude error
        if (chatError.message.includes('file_not_found')) {
          console.log('💡 File was deleted from Claude Files API');
        } else if (chatError.message.includes('invalid_file_format')) {
          console.log('💡 File format not supported for chat');
        } else if (chatError.message.includes('rate_limit')) {
          console.log('💡 Rate limit exceeded');
        }
      }
    }

    // 4. Check recent errors
    console.log('\n4️⃣ Checking recent chat messages for errors...');
    const errorMessages = await query(`
      SELECT content, metadata, created_at 
      FROM chat_messages 
      WHERE role = 'assistant' 
      AND content LIKE '%error%' 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    if (errorMessages.rows.length > 0) {
      errorMessages.rows.forEach(msg => {
        console.log(`❌ ${msg.created_at}: ${msg.content}`);
        if (msg.metadata) {
          try {
            const meta = typeof msg.metadata === 'string' ? JSON.parse(msg.metadata) : msg.metadata;
            if (meta.error) {
              console.log(`   Error details: ${meta.error}`);
            }
          } catch (e) {
            // Ignore JSON parse errors
          }
        }
      });
    } else {
      console.log('✅ No recent error messages found');
    }

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }

  console.log('\n📋 Next Steps:');
  console.log('1. Check Claude API credits/usage');
  console.log('2. Verify file formats are supported');
  console.log('3. Check backend logs during chat attempts');
  console.log('4. Try re-uploading files to Claude');
};

debugChatIssues();
