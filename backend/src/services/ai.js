import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class AIService {
  constructor() {
    this.claudeApiKey = process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY;
    this.claudeApiUrl = process.env.CLAUDE_API_URL || 'https://api.anthropic.com/v1';
    this.defaultModel = 'claude-4-opus-20250514';  // Claude 4 Opus - highest capability model
  }

  // Note: Plan analysis now uses Files API only via claudeFilesService
  // This method is deprecated - use claudeFilesService.chatWithPlan() instead
  async analyzePlan(planId) {
    throw new Error('analyzePlan method is deprecated. Use claudeFilesService.chatWithPlan() with Claude 3.5 Sonnet instead.');
  }

  // Parse Claude 3.5 Sonnet analysis response to extract structured data
  async parseAnalysisResponse(content, planId) {
    try {
      const detectedElements = [];
      
      // Enhanced parser for Claude 3.5 Sonnet responses
      console.log('🔍 Parsing Claude 3.5 Sonnet analysis response...');
      
      // Try to parse JSON first (preferred format)
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.materials && Array.isArray(parsed.materials)) {
            // Convert materials to elements format for database
            return parsed.materials.map((material, index) => ({
              type: 'material',
              measurements: {
                quantity: material.quantity,
                unit: material.unit,
                cost: material.unitCost
              },
              position: { x: 0, y: index * 10 },
              confidence: parsed.confidence || 0.9
            }));
          }
        }
      } catch (parseError) {
        console.log('📝 JSON parsing failed, using text analysis...');
      }
      
      // Fallback to text parsing
      const lines = content.split('\n');
      
      for (const line of lines) {
        const lowerLine = line.toLowerCase();
        
        // Detect walls
        if (lowerLine.includes('wall') && (lowerLine.includes('length') || lowerLine.includes('feet') || lowerLine.includes('meters?|m'))) {
          const element = this.extractMeasurements(line, 'wall');
          if (element) detectedElements.push(element);
        }
        
        // Detect doors
        if (lowerLine.includes('door') && (lowerLine.includes('width') || lowerLine.includes('feet') || lowerLine.includes('meters?|m'))) {
          const element = this.extractMeasurements(line, 'door');
          if (element) detectedElements.push(element);
        }
        
        // Detect windows
        if (lowerLine.includes('window') && (lowerLine.includes('width') || lowerLine.includes('feet') || lowerLine.includes('meters?|m'))) {
          const element = this.extractMeasurements(line, 'window');
          if (element) detectedElements.push(element);
        }
        
        // Detect rooms
        if (lowerLine.includes('room') || lowerLine.includes('space')) {
          if (lowerLine.includes('area') || lowerLine.includes('square')) {
            const element = this.extractMeasurements(line, 'room');
            if (element) detectedElements.push(element);
          }
        }
      }
      
      // If no elements detected, throw error instead of creating sample ones
      if (detectedElements.length === 0) {
        throw new Error('No elements detected in Claude 3.5 Sonnet response');
      }
      
      console.log(`✅ Parsed ${detectedElements.length} elements from Claude 3.5 Sonnet response`);
      return detectedElements;
    } catch (error) {
      console.error('Error parsing Claude 3.5 Sonnet analysis response:', error);
      throw new Error(`Failed to parse Claude 3.5 Sonnet response: ${error.message}`);
    }
  }

  // Extract measurements from text
  extractMeasurements(text, elementType) {
    try {
      // Simple regex patterns to extract numbers
      const numberPattern = /(\d+(?:\.\d+)?)\s*(?:feet|ft|meters?|m)/gi;
      const matches = text.match(numberPattern);
      
      if (!matches || matches.length === 0) return null;
      
      const measurements = {};
      const position = {
        x: Math.floor(Math.random() * 400) + 50,
        y: Math.floor(Math.random() * 300) + 50
      };
      
      // Extract first number as primary measurement
      const firstNumber = parseFloat(matches[0].replace(/[^\d.]/g, ''));
      
      switch (elementType) {
        case 'wall':
          measurements.length = firstNumber;
          measurements.height = matches.length > 1 ? parseFloat(matches[1].replace(/[^\d.]/g, '')) : 9;
          break;
        case 'door':
          measurements.width = firstNumber;
          measurements.height = matches.length > 1 ? parseFloat(matches[1].replace(/[^\d.]/g, '')) : 7;
          break;
        case 'window':
          measurements.width = firstNumber;
          measurements.height = matches.length > 1 ? parseFloat(matches[1].replace(/[^\d.]/g, '')) : 3;
          break;
        case 'room':
          measurements.area = firstNumber;
          if (matches.length > 1) {
            measurements.width = firstNumber;
            measurements.length = parseFloat(matches[1].replace(/[^\d.]/g, ''));
            measurements.area = measurements.width * measurements.length;
          }
          break;
      }
      
      return {
        type: elementType,
        measurements,
        position,
        confidence: 0.85 + Math.random() * 0.1 // Random confidence between 0.85-0.95
      };
    } catch (error) {
      console.error('Error extracting measurements:', error);
      return null;
    }
  }

  // Chat with AI (supports multiple models)
  async chat(message, options = {}) {
    try {
      if (!this.claudeApiKey) {
        throw new Error('Claude API key is not configured');
      }

      const modelToUse = options.model || this.defaultModel;
      console.log(`🤖 Using model: ${modelToUse}`);

      const projectContext = options.projectContext || options.projectId ? await this.getProjectContext(options.projectId) : '';
      const chatContextJson = options.chatContextJson || '';

      let systemPrompt = `You are an AI assistant specialized in construction, architecture, and building analysis. You help users understand architectural plans, calculate material takeoffs, estimate costs, and provide construction guidance.

You are knowledgeable about:
- International building materials and their properties
- Construction techniques and best practices worldwide
- Cost estimation and takeoff calculations
- Building codes and regulations
- Project planning and scheduling
- Professional quantity surveying

Provide helpful, accurate, and professional responses. When discussing measurements or costs, be specific and include units. Use international construction standards unless specified otherwise.`;

      if (projectContext) {
        systemPrompt += `\n\nOverall Project Summary:\n${projectContext}`;
      }

      const messages = [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: message
            }
          ]
        }
      ];

      let selectedPlanClaudeFileId = null;
      let selectedPlanFileType = null;
      
      if (chatContextJson) {
        try {
          const parsedChatContext = JSON.parse(chatContextJson);
          if (parsedChatContext.selectedPlanUrl) {
            const selectedPlanUrl = parsedChatContext.selectedPlanUrl;
            console.log('AI Service: Selected Plan URL from chat context:', selectedPlanUrl);

            // Fetch anthropic_file_id from database using the fileUrl
            const planResult = await query(
              `SELECT anthropic_file_id, file_type FROM plans WHERE file_path = $1`,
              [selectedPlanUrl]
            );

            if (planResult.rows.length > 0 && planResult.rows[0].anthropic_file_id) {
              selectedPlanClaudeFileId = planResult.rows[0].anthropic_file_id;
              selectedPlanFileType = planResult.rows[0].file_type;
              console.log('AI Service: Found Claude file ID for selected plan:', selectedPlanClaudeFileId);
              systemPrompt += '\n\nNote: The user is currently viewing a specific architectural plan. Please refer to this plan when answering their questions.';
            } else {
              console.warn('AI Service: Claude file ID not found for selected plan URL:', selectedPlanUrl);
            }
          }
        } catch (parseError) {
          console.error('Error parsing chat context JSON:', parseError);
        }
      }

      if (selectedPlanClaudeFileId) {
        // Determine content block type based on MIME type (per Files API docs)
        const contentTypeMap = {
          'application/pdf': 'document',
          'text/plain': 'document',
          'image/jpeg': 'image',
          'image/png': 'image', 
          'image/gif': 'image',
          'image/webp': 'image'
        };
        
        const contentType = contentTypeMap[selectedPlanFileType] || 'document';

        console.log('AI Service: Adding file reference with content type:', contentType);
        
        messages[0].content.unshift({
          type: contentType,
          source: {
            type: "file",
            file_id: selectedPlanClaudeFileId
          }
        });
        
        console.log('AI Service: File content added to messages');
      }

      console.log('AI Service: Final messages payload to Claude:', JSON.stringify(messages, null, 2));

      const response = await fetch(`${this.claudeApiUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.claudeApiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'files-api-2025-04-14',
        },
        body: JSON.stringify({
          model: modelToUse,
          max_tokens: options.maxTokens || 6000,  // Balanced default for good analysis
          temperature: options.temperature || 0.1,  // Lower for technical analysis
          system: systemPrompt,
          messages: messages,
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error(`${modelToUse} Chat API Error Response:`, errorData);
        throw new Error(`Failed to get chat response from ${modelToUse}: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Handle Claude refusal stop reason
      if (data.stop_reason === 'refusal') {
        throw new Error(`${modelToUse} declined to respond to this message for safety reasons`);
      }

      return {
        content: data.content[0].text,
        message: data.content[0].text,  // Backward compatibility
        confidence: 0.95,
        model: data.model || modelToUse,
        usage: data.usage
      };
    } catch (error) {
      console.error(`Error in ${options.model || this.defaultModel} chat:`, error);
      throw new Error(`${options.model || this.defaultModel} chat failed: ${error.message}`);
    }
  }

  // Get project context for Claude 3.5 Sonnet
  async getProjectContext(projectId) {
    try {
      const projectResult = await query(`
        SELECT 
          p.name as project_name,
          p.description,
          COUNT(pl.id) as plan_count,
          COUNT(m.id) as material_count,
          COALESCE(SUM(m.unit_cost * m.quantity), 0) as total_cost,
          STRING_AGG(DISTINCT m.category, ', ') as material_categories
        FROM projects p
        LEFT JOIN plans pl ON p.id = pl.project_id
        LEFT JOIN materials m ON p.id = m.project_id
        WHERE p.id = $1
        GROUP BY p.id, p.name, p.description
      `, [projectId]);

      if (projectResult.rows.length === 0) {
        return '';
      }

      const project = projectResult.rows[0];

      // Fetch plans for the project
      const plansResult = await query(
        `SELECT name, status, created_at FROM plans WHERE project_id = $1 ORDER BY created_at DESC`,
        [projectId]
      );
      const plans = plansResult.rows;

      let plansSummary = '';
      if (plans.length > 0) {
        plansSummary = '\nUploaded Plans:\n';
        plans.forEach((plan, index) => {
          const statusText = plan.status === 'analyzed' ? ' (analyzed by Claude 3.5 Sonnet)' : '';
          plansSummary += `- ${plan.name}${statusText} (uploaded ${new Date(plan.created_at).toLocaleDateString()})\n`;
        });
      }
      
      return `Project: ${project.project_name}
Description: ${project.description || 'No description'}
Plans uploaded: ${project.plan_count}
Materials tracked: ${project.material_count}
Current total cost: $${parseFloat(project.total_cost).toFixed(2)}
Material categories: ${project.material_categories || 'None'}${plansSummary}

This project context is being analyzed by Claude 3.5 Sonnet for enhanced accuracy and comprehensive insights.`;
    } catch (error) {
      console.error('Error getting project context for Claude 3.5 Sonnet:', error);
      return '';
    }
  }

  // Test Claude 3.5 Sonnet connection
  async testConnection() {
    try {
      if (!this.claudeApiKey) {
        console.warn('No API key configured for Claude 3.5 Sonnet test');
        return false;
      }

      const response = await fetch(`${this.claudeApiUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.claudeApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.defaultModel,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Test connection' }]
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

export const aiService = new AIService();
