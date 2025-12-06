#!/usr/bin/env node

// Comprehensive debug script for Planmate AI issues
import { query } from './src/config/database.js';
import { claudeFilesService } from './src/services/claudeFiles.js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const debugPlanmateAI = async () => {
  console.log('🔍 Planmate AI Debug & Test Script');
  console.log('===================================');

  try {
    // 1. Check environment and API key
    console.log('\n1️⃣ Environment Check');
    console.log('──────────────────────');
    console.log('✅ Claude API Key:', process.env.CLAUDE_API_KEY ? 'Set' : 'Missing');
    console.log('✅ Database:', process.env.DB_NAME || 'Not configured');
    
    if (!process.env.CLAUDE_API_KEY) {
      console.log('❌ CLAUDE_API_KEY is required. Please set it in your .env file.');
      return;
    }

    // 2. Check database connection and plans
    console.log('\n2️⃣ Database Check');
    console.log('──────────────────');
    
    const plansResult = await query(`
      SELECT id, name, file_type, anthropic_file_id, file_path, status, created_at
      FROM plans 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    console.log(`📊 Found ${plansResult.rows.length} recent plans:`);
    for (const plan of plansResult.rows) {
      console.log(`  - ${plan.name} (${plan.file_type}) - ${plan.anthropic_file_id ? '✅ Uploaded' : '❌ Not uploaded'}`);
    }

    // 3. Check file system
    console.log('\n3️⃣ File System Check');
    console.log('─────────────────────');
    
    const uploadDirs = [
      'uploads/plans',
      'backend/uploads/plans',
      path.resolve(process.cwd(), 'uploads/plans'),
      path.resolve(process.cwd(), 'backend/uploads/plans')
    ];

    let activeUploadDir = null;
    for (const dir of uploadDirs) {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        console.log(`📁 ${dir}: ${files.length} files`);
        if (files.length > 0 && !activeUploadDir) {
          activeUploadDir = dir;
          console.log(`  First few files:`, files.slice(0, 3));
        }
      }
    }

    if (!activeUploadDir) {
      console.log('❌ No upload directory found with files');
    }

    // 4. Test Claude Files API connection
    console.log('\n4️⃣ Claude Files API Test');
    console.log('─────────────────────────');
    
    if (plansResult.rows.length > 0 && plansResult.rows[0].anthropic_file_id) {
      const testFileId = plansResult.rows[0].anthropic_file_id;
      console.log(`🧪 Testing file info for: ${testFileId}`);
      
      try {
        const fileInfo = await claudeFilesService.getFileInfo(testFileId);
        if (fileInfo) {
          console.log('✅ File info retrieved:', {
            id: fileInfo.id,
            type: fileInfo.type,
            size: fileInfo.size,
            status: fileInfo.status
          });
        } else {
          console.log('❌ File not found in Claude Files API');
        }
      } catch (error) {
        console.log('❌ File info error:', error.message);
      }
    }

    // 5. Test file upload for plans without anthropic_file_id
    console.log('\n5️⃣ Test File Upload');
    console.log('───────────────────');
    
    const unuploadedPlans = plansResult.rows.filter(plan => !plan.anthropic_file_id);
    if (unuploadedPlans.length > 0) {
      const testPlan = unuploadedPlans[0];
      console.log(`🧪 Testing upload for: ${testPlan.name}`);
      
      try {
        const fileId = await claudeFilesService.uploadPlanFile(testPlan.id);
        if (fileId) {
          console.log('✅ Upload successful:', fileId);
        } else {
          console.log('❌ Upload failed');
        }
      } catch (error) {
        console.log('❌ Upload error:', error.message);
      }
    } else {
      console.log('ℹ️ All plans already uploaded');
    }

    // 6. Test chat with file
    console.log('\n6️⃣ Test Chat with File');
    console.log('──────────────────────');
    
    const uploadedPlans = plansResult.rows.filter(plan => plan.anthropic_file_id);
    if (uploadedPlans.length > 0) {
      const testPlan = uploadedPlans[0];
      console.log(`🧪 Testing chat with: ${testPlan.name}`);
      
      try {
        const chatResponse = await claudeFilesService.chatWithFile(
          testPlan.anthropic_file_id,
          'What do you see in this file? Describe it briefly.',
          { maxTokens: 200 }
        );
        
        if (chatResponse.success) {
          console.log('✅ Chat successful!');
          console.log('📝 Response preview:', chatResponse.message.substring(0, 150) + '...');
        } else {
          console.log('❌ Chat failed');
        }
      } catch (error) {
        console.log('❌ Chat error:', error.message);
      }
    } else {
      console.log('ℹ️ No uploaded plans available for chat test');
    }

    // 7. Check recent errors
    console.log('\n7️⃣ Recent Errors Check');
    console.log('──────────────────────');
    
    const errorMessages = await query(`
      SELECT content, metadata, created_at 
      FROM chat_messages 
      WHERE role = 'assistant' 
      AND (content LIKE '%error%' OR content LIKE '%failed%' OR content LIKE '%sorry%')
      ORDER BY created_at DESC 
      LIMIT 3
    `);

    if (errorMessages.rows.length > 0) {
      console.log('🔍 Recent error patterns:');
      errorMessages.rows.forEach((msg, index) => {
        console.log(`  ${index + 1}. ${msg.created_at}: ${msg.content.substring(0, 100)}...`);
      });
    } else {
      console.log('✅ No recent error messages found');
    }

    // 8. Summary and recommendations
    console.log('\n8️⃣ Summary & Recommendations');
    console.log('────────────────────────────');
    
    const totalPlans = plansResult.rows.length;
    const uploadedCount = plansResult.rows.filter(p => p.anthropic_file_id).length;
    const uploadPercentage = totalPlans > 0 ? Math.round((uploadedCount / totalPlans) * 100) : 0;
    
    console.log(`📊 Upload Status: ${uploadedCount}/${totalPlans} plans uploaded (${uploadPercentage}%)`);
    
    if (uploadPercentage < 100) {
      console.log('💡 Recommendation: Run bulk upload to prepare all plans for AI chat');
      console.log('   Command: POST /api/ai/bulk-upload-plans');
    }
    
    if (errorMessages.rows.length > 0) {
      console.log('💡 Recommendation: Check backend logs during file upload and chat operations');
    }
    
    console.log('\n📋 Common Issues & Solutions:');
    console.log('  1. "Failed to get AI response" → Usually API key or model issues');
    console.log('  2. "File not found" → Check file paths and upload directory');
    console.log('  3. "Rate limit" → Add delays between API calls');
    console.log('  4. "Invalid file format" → Ensure files are PDF, PNG, JPG, or WebP');

  } catch (error) {
    console.error('❌ Debug script failed:', error.message);
    console.error('Full error:', error);
  }
};

// Helper function to test a specific plan
const testSpecificPlan = async (planId) => {
  console.log(`\n🧪 Testing specific plan: ${planId}`);
  
  try {
    // Upload if needed
    const fileId = await claudeFilesService.uploadPlanFile(planId);
    console.log('Upload result:', fileId);
    
    if (fileId) {
      // Test chat
      const chatResponse = await claudeFilesService.chatWithPlan(
        planId,
        'Analyze this architectural plan and tell me what you see.'
      );
      console.log('Chat result:', chatResponse.success ? 'Success' : 'Failed');
      if (chatResponse.success) {
        console.log('Response:', chatResponse.message.substring(0, 200) + '...');
      }
    }
  } catch (error) {
    console.error('Test failed:', error.message);
  }
};

// Run the debug script
if (process.argv[2] === 'test-plan' && process.argv[3]) {
  testSpecificPlan(process.argv[3]);
} else {
  debugPlanmateAI();
}

// Export for use in other scripts
export { testSpecificPlan };
