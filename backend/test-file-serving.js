#!/usr/bin/env node

// Test script for enhanced file serving
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

const testFileServing = async () => {
  console.log('🧪 Testing Enhanced File Serving');
  console.log('================================');

  const baseUrl = 'http://localhost:3001';

  try {
    // Test 1: Check test endpoint
    console.log('\n1️⃣ Testing file serving configuration...');
    const configResponse = await fetch(`${baseUrl}/test-file-serving`);
    if (configResponse.ok) {
      const config = await configResponse.json();
      console.log('✅ File serving configuration:', config.message);
      console.log('📋 Features:', config.features.join(', '));
    } else {
      console.log('❌ Configuration test failed');
    }

    // Test 2: Check CORS headers on static files
    console.log('\n2️⃣ Testing CORS headers on uploads directory...');
    const corsResponse = await fetch(`${baseUrl}/uploads/`, {
      method: 'OPTIONS'
    });
    
    console.log('CORS Headers received:');
    corsResponse.headers.forEach((value, name) => {
      if (name.toLowerCase().includes('access-control') || name.toLowerCase().includes('range')) {
        console.log(`  ${name}: ${value}`);
      }
    });

    // Test 3: Check if any PDF files exist and test them
    console.log('\n3️⃣ Testing PDF file serving...');
    const uploadsDir = 'uploads/plans';
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      const pdfFiles = files.filter(f => f.endsWith('.pdf'));
      
      if (pdfFiles.length > 0) {
        const testFile = pdfFiles[0];
        console.log(`📄 Testing with file: ${testFile}`);
        
        // Test static serving
        const staticResponse = await fetch(`${baseUrl}/uploads/plans/${testFile}`, {
          method: 'HEAD'
        });
        
        console.log('Static file headers:');
        console.log(`  Status: ${staticResponse.status}`);
        console.log(`  Content-Type: ${staticResponse.headers.get('content-type')}`);
        console.log(`  Accept-Ranges: ${staticResponse.headers.get('accept-ranges')}`);
        console.log(`  CORS Origin: ${staticResponse.headers.get('access-control-allow-origin')}`);
        
        // Test range request
        const rangeResponse = await fetch(`${baseUrl}/uploads/plans/${testFile}`, {
          headers: { 'Range': 'bytes=0-1023' }
        });
        
        console.log(`Range request status: ${rangeResponse.status}`);
        if (rangeResponse.status === 206) {
          console.log('✅ Range requests working properly');
        } else {
          console.log('⚠️ Range requests may need attention');
        }
        
      } else {
        console.log('ℹ️ No PDF files found in uploads directory');
      }
    } else {
      console.log('ℹ️ Uploads directory not found');
    }

    // Test 4: Test preflight request
    console.log('\n4️⃣ Testing preflight CORS request...');
    const preflightResponse = await fetch(`${baseUrl}/uploads/plans/test.pdf`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Range'
      }
    });

    console.log(`Preflight status: ${preflightResponse.status}`);
    console.log('Preflight headers:');
    ['access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers'].forEach(header => {
      const value = preflightResponse.headers.get(header);
      console.log(`  ${header}: ${value || 'NOT SET'}`);
    });

    console.log('\n✅ File serving tests completed!');
    console.log('\n💡 Next steps:');
    console.log('1. Restart your backend server');
    console.log('2. Try uploading and viewing a PDF in your app');
    console.log('3. Check browser console for any remaining CORS errors');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Make sure your backend server is running on port 3001');
  }
};

testFileServing();
