// Debug script to check if plans are uploaded to Claude Files API
const { query } = require('./backend/src/config/database.js');

async function checkPlanUploadStatus() {
  try {
    console.log('🔍 Checking Claude Files API upload status for all plans...\n');
    
    const result = await query(`
      SELECT 
        p.id,
        p.name,
        p.file_type,
        p.file_path,
        p.anthropic_file_id,
        pr.name as project_name
      FROM plans p
      JOIN projects pr ON p.project_id = pr.id
      ORDER BY p.created_at DESC
      LIMIT 10
    `);
    
    console.log(`Found ${result.rows.length} recent plans:\n`);
    
    result.rows.forEach((plan, index) => {
      console.log(`${index + 1}. Plan: "${plan.name}"`);
      console.log(`   Project: ${plan.project_name}`);
      console.log(`   File Type: ${plan.file_type}`);
      console.log(`   File Path: ${plan.file_path}`);
      console.log(`   Claude File ID: ${plan.anthropic_file_id || '❌ NOT UPLOADED'}`);
      console.log(`   Status: ${plan.anthropic_file_id ? '✅ Ready for Claude Analysis' : '❌ Needs Upload'}\n`);
    });
    
    // Check supported file types
    const supportedTypes = ['application/pdf', 'text/plain', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const unsupportedPlans = result.rows.filter(plan => !supportedTypes.includes(plan.file_type));
    const needsUpload = result.rows.filter(plan => !plan.anthropic_file_id);
    
    console.log('📊 Summary:');
    console.log(`- Plans needing Claude Files upload: ${needsUpload.length}`);
    console.log(`- Plans with unsupported file types: ${unsupportedPlans.length}`);
    console.log(`- Plans ready for Claude analysis: ${result.rows.length - needsUpload.length - unsupportedPlans.length}`);
    
    if (needsUpload.length > 0) {
      console.log('\n💡 Solution: Run bulk upload to prepare plans for Claude analysis:');
      console.log('   POST /api/ai/bulk-upload-plans');
    }
    
  } catch (error) {
    console.error('❌ Error checking plan upload status:', error);
  }
}

checkPlanUploadStatus();
