#!/usr/bin/env node

// Test different Claude API formats to find the correct one
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

const testClaudeFormats = async () => {
  console.log('🧪 Testing Claude API Formats');
  console.log('==============================');

  const apiKey = process.env.CLAUDE_API_KEY;
  const baseUrl = 'https://api.anthropic.com/v1';
  
  // Test file ID (from your logs)
  const testFileId = 'file_011CQ6k9WgWZKzPmnpdFCnmb';

  // Format 1: Current format (failing)
  console.log('\n1️⃣ Testing current format...');
  try {
    const payload1 = {
      model: 'claude-4-opus-20250514',
      max_tokens: 100,
      messages: [{
        role: 'user',
        content: [{
          type: 'document',
          source: {
            type: 'file',
            file_id: testFileId
          }
        }, {
          type: 'text',
          text: 'What do you see?'
        }]
      }]
    };

    const response1 = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'pdfs-2024-09-25'
      },
      body: JSON.stringify(payload1)
    });

    if (response1.ok) {
      console.log('✅ Format 1 works!');
      const result = await response1.json();
      console.log('Response:', result.content[0].text.substring(0, 100) + '...');
      return; // If this works, we're done
    } else {
      const error = await response1.text();
      console.log('❌ Format 1 failed:', response1.status, error);
    }
  } catch (error) {
    console.log('❌ Format 1 error:', error.message);
  }

  // Format 2: Try with different beta header
  console.log('\n2️⃣ Testing with files beta header...');
  try {
    const payload2 = {
      model: 'claude-4-opus-20250514',
      max_tokens: 100,
      messages: [{
        role: 'user',
        content: [{
          type: 'document',
          source: {
            type: 'file',
            file_id: testFileId
          }
        }, {
          type: 'text',
          text: 'What do you see?'
        }]
      }]
    };

    const response2 = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'files-api-2025-04-14'
      },
      body: JSON.stringify(payload2)
    });

    if (response2.ok) {
      console.log('✅ Format 2 works!');
      const result = await response2.json();
      console.log('Response:', result.content[0].text.substring(0, 100) + '...');
      return;
    } else {
      const error = await response2.text();
      console.log('❌ Format 2 failed:', response2.status, error);
    }
  } catch (error) {
    console.log('❌ Format 2 error:', error.message);
  }

  // Format 3: Try as image format
  console.log('\n3️⃣ Testing as image format...');
  try {
    const payload3 = {
      model: 'claude-4-opus-20250514',
      max_tokens: 100,
      messages: [{
        role: 'user',
        content: [{
          type: 'image',
          source: {
            type: 'file',
            file_id: testFileId
          }
        }, {
          type: 'text',
          text: 'What do you see?'
        }]
      }]
    };

    const response3 = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'files-api-2025-04-14'
      },
      body: JSON.stringify(payload3)
    });

    if (response3.ok) {
      console.log('✅ Format 3 works!');
      const result = await response3.json();
      console.log('Response:', result.content[0].text.substring(0, 100) + '...');
      return;
    } else {
      const error = await response3.text();
      console.log('❌ Format 3 failed:', response3.status, error);
    }
  } catch (error) {
    console.log('❌ Format 3 error:', error.message);
  }

  // Format 4: Check if file still exists
  console.log('\n4️⃣ Testing file existence...');
  try {
    const fileResponse = await fetch(`${baseUrl}/files/${testFileId}`, {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'files-api-2025-04-14'
      }
    });

    if (fileResponse.ok) {
      const fileInfo = await fileResponse.json();
      console.log('✅ File exists:', fileInfo);
    } else {
      const error = await fileResponse.text();
      console.log('❌ File not found:', fileResponse.status, error);
    }
  } catch (error) {
    console.log('❌ File check error:', error.message);
  }

  console.log('\n🔍 Next steps:');
  console.log('1. Check Claude API documentation for latest format');
  console.log('2. Verify file was uploaded correctly');
  console.log('3. Try different content types');
  console.log('4. Re-upload files with correct format');
};

testClaudeFormats();
