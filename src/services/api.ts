import { config } from '@/config';

// Types for API responses
export interface APIResponse<T = any> {
  success: boolean;
  data: T;
  error?: {
    message: string;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  settings?: UserSettings;
}

export interface UserSettings {
  profile: {
    name: string;
    email: string;
    company: string;
    phone: string;
  };
  notifications: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    projectUpdates: boolean;
    takeoffCompletion: boolean;
    systemMaintenance: boolean;
  };
  preferences: {
    theme: 'light' | 'dark' | 'system';
    language: string;
    defaultMeasurementUnit: 'imperial' | 'metric';
    autoSaveInterval: string;
  };
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  total_cost: number;
  created_at: string;
  updated_at: string;
  plan_count?: number;
  calculated_total_cost?: number;
}

export interface Plan {
  id: string;
  project_id: string;
  name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  thumbnail_path?: string;
  status: string;
  created_at: string;
  updated_at: string;
  fileUrl?: string;
  thumbnailUrl?: string;
  detected_elements_count?: number;
}

export interface Material {
  id: string;
  project_id: string;
  name: string;
  category: string;
  unit: string;
  unit_cost: number;
  quantity: number;
  phase?: string;
  supplier?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DetectedElement {
  id: string;
  plan_id: string;
  element_type: 'wall' | 'door' | 'window' | 'room';
  measurements: Record<string, number>;
  position: { x: number; y: number };
  confidence: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  project_id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface AIAnalysisResponse {
  sessionId: string;
  planId: string;
  elementsDetected: number;
  analysisContent: string;
  confidence: number;
  detectedElements: DetectedElement[];
}

// API Client Class
class APIClient {
  private baseURL: string;
  private token: string | null = null;

  constructor() {
    this.baseURL = config.api.baseUrl;
    this.token = localStorage.getItem('authToken');
  }

  // Set authentication token
  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  }

  // Get authentication headers
  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Generic request method
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error(`API Request failed [${options.method || 'GET'}] ${endpoint}:`, error);
      throw error;
    }
  }

  // File upload request (different headers)
  private async uploadRequest<T>(
    endpoint: string,
    formData: FormData
  ): Promise<APIResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;

    const fetchHeaders = new Headers(); // Always create a new Headers object
    if (this.token) {
      fetchHeaders.append('Authorization', `Bearer ${this.token}`);
    }
    // DO NOT set Content-Type here; let the browser handle it for FormData

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: fetchHeaders, // Pass the Headers object
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error(`Upload request failed ${endpoint}:`, error);
      throw error;
    }
  }

  // =============================================================================
  // AUTHENTICATION METHODS
  // =============================================================================

  async register(userData: { name: string; email: string; password: string }) {
    const response = await this.request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    
    return response;
  }

  async login(credentials: { email: string; password: string }) {
    const response = await this.request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    
    return response;
  }

  async getCurrentUser() {
    return this.request<{ user: User }>('/auth/me');
  }

  async updateUserProfile(userData: { name?: string; email?: string }) {
    return this.request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  logout() {
    this.setToken(null);
  }

  // =============================================================================
  // USER SETTINGS METHODS
  // =============================================================================

  async getUserSettings() {
    return this.request<{ settings: UserSettings }>('/user/settings');
  }

  async updateUserSettings(settings: UserSettings) {
    return this.request<{ settings: UserSettings }>('/user/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  // =============================================================================
  // PROJECT METHODS
  // =============================================================================

  async getProjects() {
    return this.request<{ 
      projects: Project[]; 
      pagination: any;
    }>('/projects');
  }

  async getProject(id: string) {
    return this.request<{
      project: Project;
      plans: Plan[];
      materials: Material[];
      recentChatMessages: ChatMessage[];
    }>(`/projects/${id}`);
  }

  async createProject(projectData: { name: string; description?: string }) {
    return this.request<{ project: Project }>('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    });
  }

  async updateProject(id: string, projectData: { name: string; description?: string }) {
    return this.request<{ project: Project }>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    });
  }

  async deleteProject(id: string) {
    return this.request<{ message: string }>(`/projects/${id}`, {
      method: 'DELETE',
    });
  }

  async getProjectStats(id: string) {
    return this.request<{
      overview: any;
      materialBreakdown: any[];
      recentActivity: any[];
    }>(`/projects/${id}/stats`);
  }

  // =============================================================================
  // PLAN METHODS
  // =============================================================================

  async uploadPlan(projectId: string, file: File) {
    const formData = new FormData();
    formData.append('plan', file);
    return this.uploadRequest<{ plan: Plan }>(`/upload/plan/${projectId}`, formData);
  }

  async uploadPlans(projectId: string, files: File[]) {
    const formData = new FormData();
    files.forEach(file => formData.append('plans', file));
    return this.uploadRequest<{ 
      plans: Plan[]; 
      message: string;
    }>(`/upload/plans/${projectId}`, formData);
  }

  async getPlan(id: string) {
    return this.request<{
      plan: Plan;
      detectedElements: DetectedElement[];
      analysisSessions: any[];
    }>(`/plans/${id}`);
  }

  async updatePlan(id: string, planData: { name?: string }) {
    return this.request<{ plan: Plan }>(`/plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(planData),
    });
  }

  async deletePlan(id: string) {
    return this.request<{ message: string }>(`/plans/${id}`, {
      method: 'DELETE',
    });
  }

  async getPlanElements(id: string) {
    return this.request<{ elementGroups: any[] }>(`/plans/${id}/elements`);
  }

  // =============================================================================
  // MATERIAL METHODS
  // =============================================================================

  async getMaterials(projectId: string, filters?: { category?: string; phase?: string }) {
    let endpoint = `/materials/project/${projectId}`;
    const params = new URLSearchParams();
    
    if (filters?.category) params.append('category', filters.category);
    if (filters?.phase) params.append('phase', filters.phase);
    
    if (params.toString()) {
      endpoint += `?${params.toString()}`;
    }

    return this.request<{
      materials: Material[];
      categoryTotals: any[];
      overallTotal: any;
    }>(endpoint);
  }

  async addMaterial(projectId: string, materialData: Omit<Material, 'id' | 'project_id' | 'created_at' | 'updated_at'>) {
    return this.request<{ material: Material }>(`/materials/project/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(materialData),
    });
  }

  async updateMaterial(id: string, materialData: Partial<Material>) {
    return this.request<{ material: Material }>(`/materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(materialData),
    });
  }

  async updateMaterialQuantity(id: string, quantity: number) {
    return this.request<{ material: Material }>(`/materials/${id}/quantity`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
  }

  async deleteMaterial(id: string) {
    console.log('📞 API Client - deleteMaterial called for ID:', id);
    console.log('📞 API Client - baseURL:', this.baseURL);
    console.log('📞 API Client - token available:', !!this.token);
    
    try {
      const result = await this.request<{ message: string }>(`/materials/${id}`, {
        method: 'DELETE',
      });
      console.log('✅ API Client - deleteMaterial success:', result);
      return result;
    } catch (error: any) {
      console.error('❌ API Client - deleteMaterial failed:', {
        id,
        error: error.message || error,
        stack: error.stack
      });
      throw error;
    }
  }

  async addMaterialsBulk(projectId: string, materials: any[]) {
    return this.request<{
      addedMaterials: Material[];
      addedCount: number;
      errors: any[];
      errorCount: number;
    }>(`/materials/project/${projectId}/bulk`, {
      method: 'POST',
      body: JSON.stringify({ materials }),
    });
  }

  async exportMaterials(projectId: string) {
    // This returns CSV content, so handle differently
    const url = `${this.baseURL}/materials/project/${projectId}/export`;
    const headers = this.getAuthHeaders();
    delete headers['Content-Type']; // Let browser set it

    const response = await fetch(url, { headers });
    
    if (!response.ok) {
      throw new Error(`Export failed: ${response.statusText}`);
    }

    return response.blob(); // Return blob for CSV download
  }

  async getMaterialCategories() {
    return this.request<{
      categories: string[];
      userCategories: any[];
    }>('/materials/categories');
  }

  // =============================================================================
  // AI METHODS
  // =============================================================================

  async analyzePlanForMaterials(planId: string) {
    return this.request<{
      materials: Array<{
        name: string;
        category: string;
        quantity: number;
        unit: string;
        unitCost: number;
        description: string;
        phase?: string;
        supplier?: string;
        notes?: string;
      }>;
      confidence: number;
      analysisNotes: string;
    }>(`/ai/analyze-materials/${planId}`, {
      method: 'POST',
    });
  }

  async analyzePlan(planId: string) {
    return this.request<AIAnalysisResponse>(`/ai/analyze-plan/${planId}`, {
      method: 'POST',
    });
  }

  async chatWithAI(projectId: string, message: string, context?: string) {
    return this.request<{
      message: string;
      confidence: number;
    }>(`/ai/chat/${projectId}`, {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    });
  }

  async getChatHistory(projectId: string, page = 1, limit = 50) {
    return this.request<{
      messages: ChatMessage[];
      pagination: any;
    }>(`/ai/chat/${projectId}?page=${page}&limit=${limit}`);
  }

  async getAnalysisSessions(planId: string) {
    return this.request<{ sessions: any[] }>(`/ai/analysis-sessions/${planId}`);
  }

  async clearChatHistory(projectId: string) {
    return this.request<{
      message: string;
      deletedCount: number;
    }>(`/ai/chat/${projectId}`, {
      method: 'DELETE',
    });
  }

  // =============================================================================
  // CLAUDE FILES API METHODS
  // =============================================================================

  async chatWithPlan(planId: string, message: string) {
    return this.request<{
      message: string;
      planId: string;
      planName: string;
      usage: any;
    }>(`/ai/chat-with-plan/${planId}`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }

  async getPlanUploadStatus(planId: string) {
    return this.request<{
      planId: string;
      isReady: boolean;
      isSupported: boolean;
      fileType: string;
      message: string;
    }>(`/ai/plan-upload-status/${planId}`);
  }

  async bulkUploadPlans(limit = 10) {
    return this.request<{
      message: string;
      total: number;
      uploaded: number;
      failed: number;
      errors: string[];
      remaining: number;
    }>(`/ai/bulk-upload-plans`, {
      method: 'POST',
      body: JSON.stringify({ limit }),
    });
  }

  // =============================================================================
  // MANUAL ELEMENTS METHODS
  // =============================================================================

  // Get manual elements for a plan
  async getManualElements(planId: string): Promise<{
    success: boolean;
    data: any[];
    error?: { message: string };
  }> {
    try {
      const response = await this.request(`/manual-elements/${planId}`, {
        method: 'GET'
      });

      return response;
    } catch (error) {
      console.error('Error fetching manual elements:', error);
      throw new Error('Failed to fetch manual elements');
    }
  }

  // Create new manual element
  async createManualElement(planId: string, elementData: {
    elementType: string;
    geometry: any;
    measurements: any;
    position: { x: number; y: number };
    label?: string;
    category?: string;
    materialType?: string;
    notes?: string;
    style?: any;
    isOverride?: boolean;
    overridesAiElementId?: string;
  }): Promise<{
    success: boolean;
    data: any;
    error?: { message: string };
  }> {
    try {
      const response = await this.request(`/manual-elements/${planId}`, {
        method: 'POST',
        body: JSON.stringify(elementData)
      });

      return response;
    } catch (error) {
      console.error('Error creating manual element:', error);
      throw new Error('Failed to create manual element');
    }
  }

  // Update existing manual element
  async updateManualElement(elementId: string, elementData: {
    elementType: string;
    geometry: any;
    measurements: any;
    position: { x: number; y: number };
    label?: string;
    category?: string;
    materialType?: string;
    notes?: string;
    style?: any;
  }): Promise<{
    success: boolean;
    data: any;
    error?: { message: string };
  }> {
    try {
      const response = await this.request(`/manual-elements/${elementId}`, {
        method: 'PUT',
        body: JSON.stringify(elementData)
      });

      return response;
    } catch (error) {
      console.error('Error updating manual element:', error);
      throw new Error('Failed to update manual element');
    }
  }

  // Delete manual element
  async deleteManualElement(elementId: string): Promise<{
    success: boolean;
    message: string;
    error?: { message: string };
  }> {
    try {
      const response = await this.request(`/manual-elements/${elementId}`, {
        method: 'DELETE'
      });

      return response;
    } catch (error) {
      console.error('Error deleting manual element:', error);
      throw new Error('Failed to delete manual element');
    }
  }

  // Get combined AI + Manual elements
  async getCombinedElements(planId: string): Promise<{
    success: boolean;
    data: {
      elements: any[];
      stats: {
        aiElements: number;
        manualElements: number;
        total: number;
      };
    };
    error?: { message: string };
  }> {
    try {
      const response = await this.request(`/manual-elements/${planId}/combined`, {
        method: 'GET'
      });

      return response;
    } catch (error) {
      console.error('Error fetching combined elements:', error);
      throw new Error('Failed to fetch combined elements');
    }
  }

  // Override AI element with manual element
  async overrideAiElement(planId: string, aiElementId: string, manualElementData: any): Promise<{
    success: boolean;
    data: any;
    error?: { message: string };
  }> {
    const elementDataWithOverride = {
      ...manualElementData,
      isOverride: true,
      overridesAiElementId: aiElementId
    };

    return this.createManualElement(planId, elementDataWithOverride);
  }

  // Bulk operations
  async bulkCreateManualElements(planId: string, elements: any[]): Promise<{
    success: boolean;
    data: any[];
    errors: any[];
  }> {
    const results = [];
    const errors = [];

    for (const element of elements) {
      try {
        const response = await this.createManualElement(planId, element);
        results.push(response.data);
      } catch (error: any) {
        errors.push({ element, error: error.message });
      }
    }

    return {
      success: errors.length === 0,
      data: results,
      errors
    };
  }

  async bulkDeleteManualElements(elementIds: string[]): Promise<{
    success: boolean;
    deleted: string[];
    errors: any[];
  }> {
    const deleted = [];
    const errors = [];

    for (const elementId of elementIds) {
      try {
        await this.deleteManualElement(elementId);
        deleted.push(elementId);
      } catch (error: any) {
        errors.push({ elementId, error: error.message });
      }
    }

    return {
      success: errors.length === 0,
      deleted,
      errors
    };
  }

  // =============================================================================
  // UTILITY METHODS
  // =============================================================================

  async healthCheck() {
    try {
      const response = await fetch('http://localhost:3001/health');
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  // Helper method to get file URL
  getFileUrl(filePath: string) {
    if (filePath.startsWith('http')) {
      return filePath;
    }
    return `http://localhost:3001${filePath}`;
  }
}

// Create and export a singleton instance
export const apiClient = new APIClient();

// Also export the class for testing or multiple instances
export { APIClient };

// Export backward-compatible service
export const aiService = {
  async analyzePlan(planId: string) {
    return apiClient.analyzePlan(planId);
  },

  async chat(projectId: string, message: string, context?: string) {
    return apiClient.chatWithAI(projectId, message, context);
  }
};
