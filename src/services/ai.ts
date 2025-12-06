// AI Service using Backend APIs
// This replaces direct Claude API calls with backend API calls

import { apiClient, AIAnalysisResponse } from './api';

export interface AIResponse {
  content: string;
  confidence: number;
}

export const aiService = {
  /**
   * Analyze a plan using AI through the backend
   * @param planId - The ID of the plan to analyze
   * @returns Promise with analysis results
   */
  async analyzePlan(planId: string): Promise<AIAnalysisResponse> {
    try {
      console.log('🤖 Starting AI plan analysis via backend...', { planId });
      
      const response = await apiClient.analyzePlan(planId);
      
      if (!response.success || !response.data) {
        throw new Error('AI analysis failed: Invalid response from backend');
      }

      console.log('✅ AI plan analysis completed', {
        elementsDetected: response.data.elementsDetected,
        confidence: response.data.confidence
      });

      return response.data;
    } catch (error) {
      console.error('❌ AI plan analysis failed:', error);
      throw new Error(
        error instanceof Error 
          ? `Plan analysis failed: ${error.message}`
          : 'Plan analysis failed: Unknown error'
      );
    }
  },

  /**
   * Chat with AI assistant through the backend
   * @param projectId - The project context for the chat
   * @param message - User's message
   * @param context - Optional additional context
   * @returns Promise with AI response
   */
  async chat(projectId: string, message: string, context?: string): Promise<AIResponse> {
    try {
      console.log('💬 Starting AI chat via backend...', { projectId, messageLength: message.length });
      
      const response = await apiClient.chatWithAI(projectId, message, context);
      
      if (!response.success || !response.data) {
        throw new Error('AI chat failed: Invalid response from backend');
      }

      console.log('✅ AI chat completed', {
        responseLength: response.data.message.length,
        confidence: response.data.confidence
      });

      return {
        content: response.data.message,
        confidence: response.data.confidence
      };
    } catch (error) {
      console.error('❌ AI chat failed:', error);
      throw new Error(
        error instanceof Error 
          ? `AI chat failed: ${error.message}`
          : 'AI chat failed: Unknown error'
      );
    }
  },

  /**
   * Get chat history for a project
   * @param projectId - The project ID
   * @param page - Page number for pagination
   * @param limit - Number of messages per page
   * @returns Promise with chat messages
   */
  async getChatHistory(projectId: string, page = 1, limit = 50) {
    try {
      const response = await apiClient.getChatHistory(projectId, page, limit);
      
      if (!response.success) {
        throw new Error('Failed to get chat history');
      }

      return response.data;
    } catch (error) {
      console.error('❌ Failed to get chat history:', error);
      throw error;
    }
  },

  /**
   * Clear chat history for a project
   * @param projectId - The project ID
   * @returns Promise with success message
   */
  async clearChatHistory(projectId: string) {
    try {
      const response = await apiClient.clearChatHistory(projectId);
      
      if (!response.success) {
        throw new Error('Failed to clear chat history');
      }

      return response.data;
    } catch (error) {
      console.error('❌ Failed to clear chat history:', error);
      throw error;
    }
  },

  /**
   * Get analysis sessions for a plan
   * @param planId - The plan ID
   * @returns Promise with analysis sessions
   */
  async getAnalysisSessions(planId: string) {
    try {
      const response = await apiClient.getAnalysisSessions(planId);
      
      if (!response.success) {
        throw new Error('Failed to get analysis sessions');
      }

      return response.data.sessions;
    } catch (error) {
      console.error('❌ Failed to get analysis sessions:', error);
      throw error;
    }
  },

  /**
   * Check if AI services are available
   * @returns Promise<boolean> indicating service availability
   */
  async checkAvailability(): Promise<boolean> {
    try {
      return await apiClient.healthCheck();
    } catch (error) {
      console.warn('AI service availability check failed:', error);
      return false;
    }
  }
};

// Legacy compatibility exports
export default aiService;
