#!/usr/bin/env node

// Bulk upload existing plans to Claude Files API
import { claudeFilesService } from './src/services/claudeFiles.js';
import dotenv from 'dotenv';

dotenv.config();

const bulkUpload = async () => {
  console.log('🔄 Bulk uploading existing plans to Claude Files API...');
  
  try {
    const results = await claudeFilesService.bulkUploadPlans(10);
    
    console.log('\n📊 Results:');
    console.log(`Total processed: ${results.total}`);
    console.log(`Successfully uploaded: ${results.uploaded}`);
    console.log(`Failed: ${results.failed}`);
    
    if (results.errors.length > 0) {
      console.log('\n❌ Errors:');
      results.errors.forEach(error => console.log(`  - ${error}`));
    }
    
    if (results.uploaded > 0) {
      console.log('\n✅ Plans are now ready for AI chat!');
    }
    
  } catch (error) {
    console.error('❌ Bulk upload failed:', error.message);
  }
};

bulkUpload();
