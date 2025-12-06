// Debug script to test Claude API connection and two-step analysis
import { claudeFilesService } from './backend/src/services/claudeFiles.js';
import { aiService } from './backend/src/services/ai.js';
import { query } from './backend/src/config/database.js';

async function debugClaudeAnalysis() {
  console.log('🔍 DEBUGGING CLAUDE TWO-STEP ANALYSIS\n');
  
  // 1. Test Claude API Connection
  console.log('1️⃣ Testing Claude API Connection...');
  try {
    const isConnected = await claudeFilesService.testConnection();
    console.log(`   Result: ${isConnected ? '✅ Connected' : '❌ Failed'}\n`);
    
    if (!isConnected) {
      console.log('❌ Claude API connection failed. Check:');
      console.log('   - CLAUDE_API_KEY in backend/.env');
      console.log('   - Internet connection');
      console.log('   - API endpoint URL\n');
      return;
    }
  } catch (error) {
    console.log(`   Error: ❌ ${error.message}\n`);
    return;
  }
  
  // 2. Get a recent plan for testing
  console.log('2️⃣ Finding a plan to test...');
  try {
    const planResult = await query(`
      SELECT id, name, file_type, anthropic_file_id, file_path
      FROM plans 
      WHERE file_type IN ('application/pdf', 'image/jpeg', 'image/png')
      ORDER BY created_at DESC 
      LIMIT 1
    `);
    
    if (planResult.rows.length === 0) {
      console.log('   ❌ No compatible plans found for testing\n');
      return;
    }
    
    const testPlan = planResult.rows[0];
    console.log(`   Found plan: "${testPlan.name}" (${testPlan.file_type})`);
    console.log(`   Claude File ID: ${testPlan.anthropic_file_id || 'Not uploaded'}\n`);
    
    // 3. Test Claude Files Upload (if needed)
    if (!testPlan.anthropic_file_id) {
      console.log('3️⃣ Testing Claude Files upload...');
      try {
        const fileId = await claudeFilesService.uploadPlanFile(testPlan.id);
        console.log(`   Result: ${fileId ? `✅ Uploaded (${fileId})` : '❌ Upload failed'}\n`);
        
        if (!fileId) {
          console.log('❌ File upload failed. Check:');
          console.log('   - File exists at the expected path');
          console.log('   - File size is under Claude limits');
          console.log('   - File type is supported\n');
          return;
        }
      } catch (error) {
        console.log(`   Error: ❌ ${error.message}\n`);
        return;
      }
    } else {
      console.log('3️⃣ Plan already uploaded to Claude Files API ✅\n');
    }
    
    // 4. Test STEP 1: Natural Analysis
    console.log('4️⃣ Testing STEP 1: Natural Analysis...');
    const naturalAnalysisPrompt = `Analyze this architectural plan and identify 5-10 materials with quantities. Don't worry about formatting - just be thorough.`;
    
    try {
      const step1Result = await claudeFilesService.chatWithPlan(testPlan.id, naturalAnalysisPrompt, {
        model: 'claude-4-sonnet-20250514',
        maxTokens: 4000,
        temperature: 0.3
      });
      
      console.log(`   Result: ✅ Success (${step1Result.message?.length || 0} characters)`);
      console.log(`   Preview: ${step1Result.message?.substring(0, 200)}...\n`);
      
      // 5. Test STEP 2: JSON Structuring
      console.log('5️⃣ Testing STEP 2: JSON Structuring...');
      const structuringPrompt = `Convert this material analysis to JSON format:
      
${step1Result.message}

Return ONLY this JSON structure:
{
  "materials": [
    {
      "name": "Material Name",
      "category": "Category", 
      "quantity": number,
      "unit": "unit",
      "unitCost": number
    }
  ],
  "confidence": 0.85
}`;
      
      try {
        const step2Result = await aiService.chat(structuringPrompt, {
          model: 'claude-4-sonnet-20250514',
          maxTokens: 4000,
          temperature: 0.1
        });
        
        console.log(`   Result: ✅ Success (${step2Result.content?.length || 0} characters)`);
        console.log(`   Preview: ${step2Result.content?.substring(0, 300)}...\n`);
        
        // 6. Test JSON Parsing
        console.log('6️⃣ Testing JSON Parsing...');
        try {
          const jsonMatch = step2Result.content.match(/```json\s*(\{[\s\S]*?\})\s*```/) || 
                           step2Result.content.match(/\{[\s\S]*\}/);
          
          if (jsonMatch) {
            const jsonData = JSON.parse(jsonMatch[1] || jsonMatch[0]);
            console.log(`   Result: ✅ Valid JSON with ${jsonData.materials?.length || 0} materials`);
            console.log(`   Materials found: ${jsonData.materials?.map(m => m.name).join(', ')}\n`);
            
            console.log('🎉 TWO-STEP ANALYSIS WORKING CORRECTLY!');
            console.log('   The issue may be:');
            console.log('   - Plan-specific (try different plan)');
            console.log('   - Timing/rate limits');
            console.log('   - Frontend-backend communication');
            
          } else {
            console.log('   ❌ No valid JSON found in response');
            console.log('   Raw response:', step2Result.content);
          }
          
        } catch (parseError) {
          console.log(`   ❌ JSON parsing failed: ${parseError.message}`);
          console.log('   Raw response:', step2Result.content?.substring(0, 500));
        }
        
      } catch (step2Error) {
        console.log(`   ❌ STEP 2 failed: ${step2Error.message}`);
        console.log('   This is likely where your issue is!');
      }
      
    } catch (step1Error) {
      console.log(`   ❌ STEP 1 failed: ${step1Error.message}`);
      console.log('   This is likely where your issue is!');
    }
    
  } catch (error) {
    console.log(`   Error: ❌ ${error.message}\n`);
  }
}

// Run the debug
debugClaudeAnalysis().catch(console.error);
