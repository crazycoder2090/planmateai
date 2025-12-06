// Claude Files API Service - Official Implementation with Claude 3.5 Sonnet (Files API Compatible)
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';
import { query } from '../config/database.js';

class ClaudeFilesService {
  constructor() {
    this.apiKey = process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY;
    this.baseUrl = process.env.CLAUDE_API_URL || 'https://api.anthropic.com/v1';
    this.betaHeader = 'files-api-2025-04-14'; // Official Files API beta header
    this.defaultModel = 'claude-4-opus-20250514';  // Claude 4 Opus - highest capability model
    
    if (!this.apiKey) {
      console.warn('⚠️ CLAUDE_API_KEY/ANTHROPIC_API_KEY not set - Files API functionality disabled');
    }
  }

  /**
   * Upload a file to Claude Files API
   * @param {string} filePath - Local path to the file
   * @param {string} filename - Original filename
   * @param {string} mimetype - File MIME type
   * @returns {Promise<string|null>} - Returns file_id or null if failed
   */
  async uploadFile(filePath, filename, mimetype) {
    if (!this.apiKey) {
      console.warn('Cannot upload to Claude Files API - no API key configured');
      return null;
    }

    try {
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        console.error('File not found:', filePath);
        return null;
      }

      // Read file data
      const fileData = fs.readFileSync(filePath);
      
      // Create form data
      const formData = new FormData();
      formData.append('file', fileData, {
        filename: filename,
        contentType: mimetype
      });

      console.log('📤 Uploading file to Claude Files API:', filename, mimetype);

      // Upload to Claude Files API - using official beta header
      const response = await fetch(`${this.baseUrl}/files`, {
        method: 'POST',
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': this.betaHeader,
          ...formData.getHeaders()
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Claude Files API upload failed:', response.status, errorText);
        return null;
      }

      const result = await response.json();
      console.log('✅ File uploaded to Claude Files API:', result.id);
      return result.id;

    } catch (error) {
      console.error('Error uploading file to Claude Files API:', error);
      return null;
    }
  }

  /**
   * Upload a plan file to Claude Files API and update database
   * @param {string} planId - Plan ID in database
   * @returns {Promise<string|null>} - Returns file_id or null if failed
   */
  async uploadPlanFile(planId) {
    try {
      // Get plan details from database
      const result = await query(
        'SELECT file_path, name, file_type, anthropic_file_id FROM plans WHERE id = $1',
        [planId]
      );

      if (result.rows.length === 0) {
        console.error('Plan not found:', planId);
        return null;
      }

      const plan = result.rows[0];

      // Check if already uploaded
      if (plan.anthropic_file_id) {
        console.log('✅ Plan already uploaded to Claude Files API:', plan.anthropic_file_id);
        return plan.anthropic_file_id;
      }

      // Check if file type is supported by Files API
      const supportedTypes = {
        'application/pdf': 'document',
        'text/plain': 'document', 
        'image/jpeg': 'image',
        'image/png': 'image',
        'image/gif': 'image',
        'image/webp': 'image'
      };
      
      if (!supportedTypes[plan.file_type]) {
        console.log(`❌ Unsupported file type for Files API: ${plan.file_type}`);
        return null;
      }

      // Construct file path more reliably
      let fileName = path.basename(plan.file_path);
      // Handle URL paths by extracting just the filename
      if (plan.file_path.startsWith('/uploads/')) {
        fileName = path.basename(plan.file_path);
      }
      
      // Try multiple possible locations
      const possiblePaths = [
        path.resolve('uploads', 'plans', fileName),
        path.resolve('backend', 'uploads', 'plans', fileName),
        path.resolve(process.cwd(), 'uploads', 'plans', fileName),
        path.resolve(process.cwd(), 'backend', 'uploads', 'plans', fileName)
      ];

      let absolutePath = null;
      for (const testPath of possiblePaths) {
        if (fs.existsSync(testPath)) {
          absolutePath = testPath;
          break;
        }
      }

      if (!absolutePath) {
        console.error('Plan file not found in any expected location:', {
          fileName,
          originalPath: plan.file_path,
          testedPaths: possiblePaths
        });
        return null;
      }

      console.log('📁 Found plan file at:', absolutePath);

      // Upload to Claude Files API
      const fileId = await this.uploadFile(absolutePath, plan.name, plan.file_type);

      if (fileId) {
        // Update database with file_id
        await query(
          'UPDATE plans SET anthropic_file_id = $1 WHERE id = $2',
          [fileId, planId]
        );
        console.log('✅ Plan file uploaded and database updated:', planId, fileId);
      }

      return fileId;

    } catch (error) {
      console.error('Error uploading plan file:', error);
      return null;
    }
  }

  /**
   * Get file info from Claude Files API
   * @param {string} fileId - Claude Files API file_id
   * @returns {Promise<object|null>} - File info or null if failed
   */
  async getFileInfo(fileId) {
    if (!this.apiKey) return null;

    try {
      const response = await fetch(`${this.baseUrl}/files/${fileId}`, {
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': this.betaHeader
        }
      });

      if (!response.ok) {
        console.error('Failed to get file info:', response.status);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting file info:', error);
      return null;
    }
  }

  /**
   * Chat with Claude about a specific file
   * @param {string} fileId - Claude Files API file_id
   * @param {string} message - User message
   * @param {object} options - Additional options
   * @returns {Promise<object>} - Claude response
   */
  async chatWithFile(fileId, message, options = {}) {
    if (!this.apiKey) {
      throw new Error('Claude API key not configured');
    }

    try {
      // Get file info to determine the correct content type
      const fileInfo = await this.getFileInfo(fileId);
      if (!fileInfo) {
        throw new Error('Could not retrieve file information');
      }

      const modelToUse = options.model || this.defaultModel;
      console.log('📄 File info for chat:', {
        id: fileInfo.id,
        type: fileInfo.type,
        size: fileInfo.size,
        model: modelToUse
      });

      // Determine content block type based on MIME type (per Files API docs)
      const contentTypeMap = {
        'application/pdf': 'document',
        'text/plain': 'document',
        'image/jpeg': 'image',
        'image/png': 'image', 
        'image/gif': 'image',
        'image/webp': 'image'
      };
      
      const contentType = contentTypeMap[fileInfo.type] || 'document';

      const payload = {
        model: modelToUse,
        max_tokens: options.maxTokens || 6000,  // Balanced default for good analysis
        temperature: options.temperature || 0.1,  // Lower for technical analysis
        messages: [
          {
            role: 'user',
            content: [
              {
                type: contentType, // Use 'image' for images, 'document' for PDFs
                source: {
                  type: 'file',
                  file_id: fileId
                }
              },
              {
                type: 'text',
                text: message
              }
            ]
          }
        ]
      };

      console.log('💬 Sending chat request with content type:', contentType, 'model:', modelToUse);

      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': this.betaHeader
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Claude chat API error response:', errorText);
        throw new Error(`Claude API error: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(`Claude API error: ${result.error.message}`);
      }

      console.log('✅ Claude chat response received successfully');
      
      return {
        success: true,
        message: result.content[0].text,
        usage: result.usage,
        model: result.model || modelToUse
      };

    } catch (error) {
      console.error('Error chatting with Claude about file:', error);
      throw error;
    }
  }

  /**
   * Chat with Claude about a plan (automatically uploads if needed)
   * @param {string} planId - Plan ID in database
   * @param {string} message - User message
   * @param {object} options - Additional options
   * @returns {Promise<object>} - Claude response
   */
  async chatWithPlan(planId, message, options = {}) {
    try {
      const modelToUse = options.model || this.defaultModel;
      console.log('🤖 Starting Claude chat with plan:', planId, 'using model:', modelToUse);
      
      // Ensure the plan is uploaded to Claude Files API
      const fileId = await this.uploadPlanFile(planId);
      
      if (!fileId) {
        throw new Error('Failed to upload plan to Claude Files API');
      }

      console.log('📁 Plan file ready for chat:', fileId);

      // Chat about the file with Claude
      const response = await this.chatWithFile(fileId, message, {
        ...options,
        model: modelToUse  // Use the specified model
      });

      return response;

    } catch (error) {
      console.error('Error chatting with Claude about plan:', error);
      throw error;
    }
  }

  /**
   * Bulk upload existing plans to Claude Files API
   * @param {number} limit - Maximum number of plans to process
   * @returns {Promise<object>} - Upload results
   */
  async bulkUploadPlans(limit = 10) {
    try {
      // Get plans that haven't been uploaded yet (Files API supported types)
      const result = await query(
        `SELECT id, name, file_type FROM plans 
         WHERE anthropic_file_id IS NULL 
         AND file_type IN ('application/pdf', 'text/plain', 'image/jpeg', 'image/png', 'image/gif', 'image/webp')
         LIMIT $1`,
        [limit]
      );

      const plans = result.rows;
      const results = {
        total: plans.length,
        uploaded: 0,
        failed: 0,
        errors: []
      };

      console.log(`📤 Starting bulk upload of ${plans.length} plans for Claude 3.5 Sonnet...`);

      for (const plan of plans) {
        try {
          console.log(`⏳ Processing for Claude 3.5 Sonnet: ${plan.name} (${plan.file_type})`);
          const fileId = await this.uploadPlanFile(plan.id);
          if (fileId) {
            results.uploaded++;
            console.log(`✅ Uploaded plan for Claude 3.5 Sonnet: ${plan.name} (${plan.id})`);
          } else {
            results.failed++;
            results.errors.push(`Failed to upload for Claude 3.5 Sonnet: ${plan.name}`);
            console.log(`❌ Failed to upload for Claude 3.5 Sonnet: ${plan.name}`);
          }
        } catch (error) {
          results.failed++;
          results.errors.push(`Error uploading ${plan.name} for Claude 3.5 Sonnet: ${error.message}`);
          console.log(`❌ Error uploading ${plan.name} for Claude 3.5 Sonnet:`, error.message);
        }

        // Add small delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log('📊 Claude 3.5 Sonnet bulk upload complete:', results);
      return results;
    } catch (error) {
      console.error('Error in Claude 3.5 Sonnet bulk upload:', error);
      throw error;
    }
  }

  /**
   * Test Claude 3.5 Sonnet connectivity
   * @returns {Promise<boolean>} - True if Claude 3.5 Sonnet is accessible
   */
  async testConnection() {
    if (!this.apiKey) {
      console.warn('No API key configured for Claude 3.5 Sonnet test');
      return false;
    }

    try {
      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.defaultModel,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Test' }]
        })
      });

      const isConnected = response.ok || response.status === 400; // 400 is expected for minimal request
      console.log(`Claude 3.5 Sonnet connection test: ${isConnected ? 'SUCCESS' : 'FAILED'}`);
      return isConnected;
    } catch (error) {
      console.error('Claude 3.5 Sonnet connection test failed:', error);
      return false;
    }
  }
}

// Create singleton instance
export const claudeFilesService = new ClaudeFilesService();
export default ClaudeFilesService;
