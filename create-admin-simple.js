#!/usr/bin/env node

// Simple script to create admin user via API
import fetch from 'node-fetch';

const createAdminUser = async () => {
  try {
    console.log('🔄 Attempting to create admin user...');
    
    // First, try to register the admin user
    const registerResponse = await fetch('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Admin User',
        email: 'admin@planmate.com',
        password: 'admin123'
      })
    });

    const registerData = await registerResponse.json();

    if (registerResponse.ok) {
      console.log('✅ Admin user created successfully!');
      console.log('📧 Email: admin@planmate.com');
      console.log('🔐 Password: admin123');
    } else if (registerData.error?.message?.includes('already exists')) {
      console.log('ℹ️ Admin user already exists');
      
      // Try to login to verify credentials work
      const loginResponse = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@planmate.com',
          password: 'admin123'
        })
      });

      if (loginResponse.ok) {
        console.log('✅ Login credentials verified - you can now sign in!');
      } else {
        console.log('❌ Existing user found but login failed');
        console.log('💡 You may need to reset the password in the database');
      }
    } else {
      console.log('❌ Failed to create user:', registerData.error?.message);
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
    const response = await fetch('http://localhost:3001/health');
    if (response.ok) {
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
