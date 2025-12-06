#!/usr/bin/env node

// Simple script to create admin user via API (CommonJS)
const https = require('https');
const http = require('http');

const makeRequest = (options, data) => {
  return new Promise((resolve, reject) => {
    const protocol = options.port === 443 ? https : http;
    const req = protocol.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            data: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            data: { error: { message: 'Invalid response' } }
          });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

const createAdminUser = async () => {
  try {
    console.log('🔄 Attempting to create admin user...');
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/auth/register',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const userData = {
      name: 'Admin User',
      email: 'admin@planmate.com',
      password: 'admin123'
    };

    const response = await makeRequest(options, userData);

    if (response.statusCode === 201) {
      console.log('✅ Admin user created successfully!');
      console.log('📧 Email: admin@planmate.com');
      console.log('🔐 Password: admin123');
    } else if (response.data.error?.message?.includes('already exists')) {
      console.log('ℹ️ Admin user already exists');
      
      // Try to login to verify credentials work
      const loginOptions = {
        ...options,
        path: '/api/auth/login'
      };

      const loginData = {
        email: 'admin@planmate.com',
        password: 'admin123'
      };

      const loginResponse = await makeRequest(loginOptions, loginData);

      if (loginResponse.statusCode === 200) {
        console.log('✅ Login credentials verified - you can now sign in!');
      } else {
        console.log('❌ Existing user found but login failed');
        console.log('💡 You may need to reset the password in the database');
      }
    } else {
      console.log('❌ Failed to create user:', response.data.error?.message);
    }

  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Cannot connect to backend server');
      console.log('💡 Make sure the backend is running with: cd backend && npm run dev');
    } else {
      console.log('❌ Error:', error.message);
    }
  }
};

// Check if backend is running first
const checkBackend = async () => {
  try {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/health',
      method: 'GET'
    };

    const response = await makeRequest(options);
    if (response.statusCode === 200) {
      console.log('✅ Backend is running');
      await createAdminUser();
    } else {
      console.log('❌ Backend is not responding properly');
    }
  } catch (error) {
    console.log('❌ Backend is not running');
    console.log('💡 Start the backend first with: cd backend && npm run dev');
  }
};

checkBackend();
