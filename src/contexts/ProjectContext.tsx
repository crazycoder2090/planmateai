import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiClient, Project, Plan, Material, ChatMessage, DetectedElement } from '@/services/api';
import { useAuth } from './AuthContext';
import { handleAPIError } from '@/utils/apiHelpers';
import { toast } from 'sonner';

// Frontend-compatible interfaces that map backend data to expected frontend format
export interface ExtendedProject extends Omit<Project, 'total_cost'> {
  plans: ExtendedPlan[];
  materials: ExtendedMaterial[];
  recentChatMessages?: ExtendedChatMessage[];
  totalCost: number; // Map from backend total_cost
}

export interface ExtendedPlan extends Omit<Plan, 'file_path' | 'thumbnail_path'> {
  detectedElements: DetectedElement[];
  url: string; // Map from backend file_path
  thumbnail: string; // Map from backend thumbnail_path
  fileUrl: string; // Keep both for compatibility
  thumbnailUrl: string; // Keep both for compatibility
}

export interface ExtendedMaterial extends Omit<Material, 'unit_cost'> {
  unitCost: number; // Map from backend unit_cost
  totalCost?: number; // Calculated field
}

export interface ExtendedChatMessage extends Omit<ChatMessage, 'created_at'> {
  timestamp: Date; // Map from backend created_at
}

interface ProjectContextType {
  // Project state
  projects: ExtendedProject[];
  currentProject: ExtendedProject | null;
  selectedPlan: ExtendedPlan | null;
  
  // Loading states
  isLoading: boolean;
  isProjectLoading: boolean;
  isMaterialsLoading: boolean;
  isDetecting: boolean;
  
  // Project operations
  loadProjects: () => Promise<void>;
  createProject: (data: { name: string; description?: string }) => Promise<ExtendedProject | null>;
  selectProject: (projectId: string) => Promise<void>;
  updateProject: (id: string, data: { name: string; description?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  
  // Plan operations
  setSelectedPlan: (plan: ExtendedPlan | null) => void;
  uploadPlans: (files: File[]) => Promise<ExtendedPlan[]>;
  deletePlan: (planId: string) => Promise<void>;
  analyzePlan: (planId: string) => Promise<void>;
  
  // Material operations
  addMaterial: (material: Omit<ExtendedMaterial, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>) => Promise<void>;
  updateMaterial: (id: string, material: Partial<ExtendedMaterial>) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  updateMaterialQuantity: (id: string, quantity: number) => Promise<void>;
  clearAllMaterials: () => Promise<void>;
  addMaterialsBulk: (materials: Omit<ExtendedMaterial, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>[]) => Promise<any>;
  
  // Chat operations
  chatMessages: ExtendedChatMessage[];
  addChatMessage: (role: 'user' | 'assistant', content: string) => Promise<void>;
  clearChatHistory: () => Promise<void>;
  
  // Utility
  refreshCurrentProject: () => Promise<void>;
  calculateTotalCost: () => number;
  setIsDetecting: (detecting: boolean) => void;
  
  // Debug functions (temporary)
  clearAllMaterialsUIOnly?: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

// Helper functions to convert between backend and frontend formats
const convertBackendProjectToFrontend = (backendProject: Project, plans: Plan[] = [], materials: Material[] = [], chatMessages: ChatMessage[] = []): ExtendedProject => {
  return {
    ...backendProject,
    totalCost: backendProject.total_cost || 0,
    plans: plans.map(convertBackendPlanToFrontend),
    materials: materials.map(convertBackendMaterialToFrontend),
    recentChatMessages: chatMessages.map(convertBackendChatToFrontend)
  };
};

const convertBackendPlanToFrontend = (backendPlan: Plan): ExtendedPlan => {
  return {
    ...backendPlan,
    url: apiClient.getFileUrl(backendPlan.file_path),
    thumbnail: backendPlan.thumbnail_path ? apiClient.getFileUrl(backendPlan.thumbnail_path) : '',
    fileUrl: apiClient.getFileUrl(backendPlan.file_path),
    thumbnailUrl: backendPlan.thumbnail_path ? apiClient.getFileUrl(backendPlan.thumbnail_path) : '',
    detectedElements: []
  };
};

const convertBackendMaterialToFrontend = (backendMaterial: Material): ExtendedMaterial => {
  return {
    ...backendMaterial,
    unitCost: backendMaterial.unit_cost,
    totalCost: backendMaterial.unit_cost * backendMaterial.quantity
  };
};

const convertBackendChatToFrontend = (backendChat: ChatMessage): ExtendedChatMessage => {
  return {
    ...backendChat,
    timestamp: new Date(backendChat.created_at)
  };
};

const convertFrontendMaterialToBackend = (frontendMaterial: Partial<ExtendedMaterial>): Partial<Material> => {
  const backendMaterial: Partial<Material> = { ...frontendMaterial };
  
  if (frontendMaterial.unitCost !== undefined) {
    backendMaterial.unit_cost = frontendMaterial.unitCost;
    delete (backendMaterial as any).unitCost;
  }
  
  // Remove frontend-only fields
  delete (backendMaterial as any).totalCost;
  
  return backendMaterial;
};

export const ProjectProvider = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated } = useAuth();
  
  // State
  const [projects, setProjects] = useState<ExtendedProject[]>([]);
  const [currentProject, setCurrentProject] = useState<ExtendedProject | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<ExtendedPlan | null>(null);
  const [chatMessages, setChatMessages] = useState<ExtendedChatMessage[]>([]);
  
  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isProjectLoading, setIsProjectLoading] = useState(false);
  const [isMaterialsLoading, setIsMaterialsLoading] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  // Load all projects for the authenticated user
  const loadProjects = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      setIsLoading(true);
      const response = await apiClient.getProjects();
      
      if (response.success) {
        const frontendProjects = response.data.projects.map(project => 
          convertBackendProjectToFrontend(project)
        );
        setProjects(frontendProjects);
      }
    } catch (error) {
      handleAPIError(error, 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Create a new project
  const createProject = useCallback(async (data: { name: string; description?: string }) => {
    try {
      const response = await apiClient.createProject(data);
      
      if (response.success) {
        const newProject = convertBackendProjectToFrontend(response.data.project);
        setProjects(prev => [newProject, ...prev]);
        toast.success('Project created successfully!');
        return newProject;
      }
      return null;
    } catch (error) {
      handleAPIError(error, 'Failed to create project');
      return null;
    }
  }, []);

  // Select and load a project with full details
  const selectProject = useCallback(async (projectId: string) => {
    try {
      setIsProjectLoading(true);
      const response = await apiClient.getProject(projectId);
      
      if (response.success) {
        const project = convertBackendProjectToFrontend(
          response.data.project,
          response.data.plans,
          response.data.materials,
          response.data.recentChatMessages
        );
        
        setCurrentProject(project);
        setChatMessages(project.recentChatMessages || []);
        
        // Reset selected plan when switching projects
        setSelectedPlan(null);
        
        // Update the project in the projects list as well
        setProjects(prev => prev.map(p => p.id === projectId ? project : p));
      }
    } catch (error) {
      handleAPIError(error, 'Failed to load project');
    } finally {
      setIsProjectLoading(false);
    }
  }, []);

  // Update project
  const updateProject = useCallback(async (id: string, data: { name: string; description?: string }) => {
    try {
      const response = await apiClient.updateProject(id, data);
      
      if (response.success) {
        const updatedProject = convertBackendProjectToFrontend(response.data.project);
        
        setProjects(prev => prev.map(p => 
          p.id === id ? { ...p, ...updatedProject } : p
        ));
        
        if (currentProject?.id === id) {
          setCurrentProject(prev => prev ? { ...prev, ...updatedProject } : null);
        }
        
        toast.success('Project updated successfully!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to update project');
    }
  }, [currentProject]);

  // Delete project
  const deleteProject = useCallback(async (id: string) => {
    try {
      const response = await apiClient.deleteProject(id);
      
      if (response.success) {
        setProjects(prev => prev.filter(p => p.id !== id));
        
        if (currentProject?.id === id) {
          setCurrentProject(null);
          setSelectedPlan(null);
          setChatMessages([]);
        }
        
        toast.success('Project deleted successfully!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to delete project');
    }
  }, [currentProject]);

  // Upload plans
  const uploadPlans = useCallback(async (files: File[]): Promise<ExtendedPlan[]> => {
    if (!currentProject) {
      toast.error('No project selected');
      return [];
    }

    try {
      const response = files.length === 1 
        ? await apiClient.uploadPlan(currentProject.id, files[0])
        : await apiClient.uploadPlans(currentProject.id, files);
      
      if (response.success) {
        const backendPlans = 'plan' in response.data 
          ? [response.data.plan] 
          : response.data.plans;
        
        const frontendPlans = backendPlans.map(convertBackendPlanToFrontend);

        setCurrentProject(prev => prev ? {
          ...prev,
          plans: [...prev.plans, ...frontendPlans]
        } : null);
        
        toast.success(`Successfully uploaded ${frontendPlans.length} plan(s)!`);
        return frontendPlans;
      }
      return [];
    } catch (error) {
      handleAPIError(error, 'Failed to upload plans');
      return [];
    }
  }, [currentProject]);

  // Delete plan
  const deletePlan = useCallback(async (planId: string) => {
    try {
      const response = await apiClient.deletePlan(planId);
      
      if (response.success) {
        setCurrentProject(prev => prev ? {
          ...prev,
          plans: prev.plans.filter(p => p.id !== planId)
        } : null);
        
        if (selectedPlan?.id === planId) {
          setSelectedPlan(null);
        }
        
        toast.success('Plan deleted successfully!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to delete plan');
    }
  }, [selectedPlan]);

  // Analyze plan with AI
  const analyzePlan = useCallback(async (planId: string) => {
    try {
      setIsDetecting(true);
      toast.info('🤖 Starting AI analysis...');
      
      const response = await apiClient.analyzePlan(planId);
      
      if (response.success) {
        // Update the plan with detected elements
        setCurrentProject(prev => prev ? {
          ...prev,
          plans: prev.plans.map(plan => 
            plan.id === planId 
              ? { ...plan, detectedElements: response.data.detectedElements }
              : plan
          )
        } : null);
        
        // Update selected plan if it's the one being analyzed
        if (selectedPlan?.id === planId) {
          setSelectedPlan(prev => prev ? {
            ...prev,
            detectedElements: response.data.detectedElements
          } : null);
        }
        
        // Add AI response to chat
        const aiMessage: ExtendedChatMessage = {
          id: Date.now().toString(),
          project_id: currentProject!.id,
          role: 'assistant',
          content: response.data.analysisContent,
          timestamp: new Date()
        };
        
        setChatMessages(prev => [...prev, aiMessage]);
        
        toast.success(`🎉 Analysis complete! Found ${response.data.elementsDetected} elements.`);
      }
    } catch (error) {
      handleAPIError(error, 'Failed to analyze plan');
    } finally {
      setIsDetecting(false);
    }
  }, [currentProject, selectedPlan]);

  // Add material
  const addMaterial = useCallback(async (
    material: Omit<ExtendedMaterial, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>
  ) => {
    if (!currentProject) return;

    try {
      setIsMaterialsLoading(true);
      console.log('🔄 Adding material - Frontend data:', material);
      
      const backendMaterial = convertFrontendMaterialToBackend(material);
      console.log('🔄 Adding material - Backend data:', backendMaterial);
      
      // Check the exact API URL and payload
      const apiUrl = `http://localhost:3001/api/materials/project/${currentProject.id}`;
      console.log('🎯 API URL:', apiUrl);
      console.log('🎯 API Payload:', JSON.stringify(backendMaterial, null, 2));
      
      const response = await apiClient.addMaterial(currentProject.id, backendMaterial);
      console.log('🔄 API response:', response);
      console.log('🔄 API response success:', response.success);
      console.log('🔄 API response data:', response.data);
      
      if (response.success) {
        const frontendMaterial = convertBackendMaterialToFrontend(response.data.material);
        console.log('🔄 Converted frontend material:', frontendMaterial);
        
        setCurrentProject(prev => {
          const updated = prev ? {
            ...prev,
            materials: [...prev.materials, frontendMaterial]
          } : null;
          console.log('🔄 Updated project materials count:', updated?.materials?.length || 0);
          return updated;
        });
        
        console.log('✅ Material added successfully to state:', frontendMaterial);
        toast.success('Material added successfully!');
      } else {
        console.error('❌ API returned failure:', response);
        throw new Error(response.error?.message || 'Failed to add material');
      }
    } catch (error) {
      console.error('❌ Add material error:', error);
      console.error('❌ Error stack:', error.stack);
      handleAPIError(error, 'Failed to add material');
      throw error; // Re-throw so caller knows it failed
    } finally {
      setIsMaterialsLoading(false);
    }
  }, [currentProject]);

  // Update material
  const updateMaterial = useCallback(async (id: string, material: Partial<ExtendedMaterial>) => {
    try {
      setIsMaterialsLoading(true);
      const backendMaterial = convertFrontendMaterialToBackend(material);
      const response = await apiClient.updateMaterial(id, backendMaterial);
      
      if (response.success) {
        const frontendMaterial = convertBackendMaterialToFrontend(response.data.material);
        
        setCurrentProject(prev => prev ? {
          ...prev,
          materials: prev.materials.map(m => 
            m.id === id ? frontendMaterial : m
          )
        } : null);
        
        toast.success('Material updated successfully!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to update material');
    } finally {
      setIsMaterialsLoading(false);
    }
  }, []);

  // Delete material
  const deleteMaterial = useCallback(async (id: string) => {
    if (!currentProject) return;
    
    try {
      const response = await apiClient.deleteMaterial(id);
      
      if (response.success) {
        setCurrentProject(prev => {
          if (!prev) return null;
          return {
            ...prev,
            materials: prev.materials.filter(m => m.id !== id)
          };
        });
        toast.success('Material deleted successfully!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to delete material');
    }
  }, [currentProject]);

  // Update material quantity (quick update)
  const updateMaterialQuantity = useCallback(async (id: string, quantity: number) => {
    try {
      const response = await apiClient.updateMaterialQuantity(id, quantity);
      
      if (response.success) {
        const frontendMaterial = convertBackendMaterialToFrontend(response.data.material);
        
        setCurrentProject(prev => prev ? {
          ...prev,
          materials: prev.materials.map(m => 
            m.id === id ? frontendMaterial : m
          )
        } : null);
      }
    } catch (error) {
      handleAPIError(error, 'Failed to update quantity');
    }
  }, []);

  // Add multiple materials in bulk
  const addMaterialsBulk = useCallback(async (
    materials: Omit<ExtendedMaterial, 'id' | 'project_id' | 'created_at' | 'updated_at' | 'totalCost'>[]
  ) => {
    if (!currentProject || materials.length === 0) return;

    try {
      setIsMaterialsLoading(true);
      console.log(`🔄 Bulk adding ${materials.length} materials - Frontend data:`, materials);

      const backendMaterials = materials.map(convertFrontendMaterialToBackend);
      console.log(`🔄 Bulk adding ${materials.length} materials - Backend data:`, backendMaterials);

      const response = await apiClient.addMaterialsBulk(currentProject.id, backendMaterials);
      console.log('🔄 Bulk add API response:', response);

      if (response.success && response.data.addedMaterials) {
        const frontendMaterials = response.data.addedMaterials.map(convertBackendMaterialToFrontend);
        console.log('🔄 Bulk add converted frontend materials:', frontendMaterials);

        setCurrentProject(prev => {
          const updated = prev ? {
            ...prev,
            materials: [...prev.materials, ...frontendMaterials]
          } : null;
          console.log('🔄 Updated project materials count after bulk add:', updated?.materials?.length || 0);
          return updated;
        });

        console.log(`✅ ${frontendMaterials.length} materials added successfully to state.`);
        // Note: Individual toasts are handled by the caller, but a summary could be good here.
        // toast.success(`${frontendMaterials.length} materials added successfully!`);
        return response.data;
      } else {
        console.error('❌ Bulk add API returned failure:', response);
        throw new Error(response.error?.message || 'Failed to bulk add materials');
      }
    } catch (error) {
      console.error('❌ Bulk add material error:', error);
      handleAPIError(error, 'Failed to add materials in bulk');
      throw error;
    } finally {
      setIsMaterialsLoading(false);
    }
  }, [currentProject]);

  // Add chat message (handles both user and assistant messages)
  const addChatMessage = useCallback(async (role: 'user' | 'assistant', content: string) => {
    if (!currentProject) return;

    if (role === 'user') {
      // User message - send to backend and get AI response
      try {
        // Add user message immediately for better UX
        const userMessage: ExtendedChatMessage = {
          id: Date.now().toString(),
          project_id: currentProject.id,
          role: 'user',
          content: content,
          timestamp: new Date()
        };
        
        setChatMessages(prev => [...prev, userMessage]);
        
        // Prepare context for AI, including selected plan if available
        const chatContext: { selectedPlanUrl?: string } = {};
        if (selectedPlan && selectedPlan.fileUrl) {
          chatContext.selectedPlanUrl = selectedPlan.fileUrl;
          console.log('Sending selected plan URL in chat context:', selectedPlan.fileUrl);
        }

        // Send to backend and get AI response
        const response = await apiClient.chatWithAI(
          currentProject.id,
          content,
          Object.keys(chatContext).length > 0 ? JSON.stringify(chatContext) : undefined // Pass context as JSON string
        );
        
        if (response.success) {
          const aiMessage: ExtendedChatMessage = {
            id: (Date.now() + 1).toString(),
            project_id: currentProject.id,
            role: 'assistant',
            content: response.data.message,
            timestamp: new Date()
          };
          
          setChatMessages(prev => [...prev, aiMessage]);
        }
      } catch (error) {
        handleAPIError(error, 'Failed to send message');
      }
    } else {
      // Assistant message - just add locally (used by analysis results)
      const assistantMessage: ExtendedChatMessage = {
        id: Date.now().toString(),
        project_id: currentProject.id,
        role: 'assistant',
        content: content,
        timestamp: new Date()
      };
      
      setChatMessages(prev => [...prev, assistantMessage]);
    }
  }, [currentProject, selectedPlan]);

  // Clear chat history
  const clearChatHistory = useCallback(async () => {
    if (!currentProject) return;

    try {
      const response = await apiClient.clearChatHistory(currentProject.id);
      
      if (response.success) {
        setChatMessages([{
          id: Date.now().toString(),
          project_id: currentProject.id,
          role: 'assistant',
          content: 'Chat history cleared! How can I help you with your project today?',
          timestamp: new Date()
        }]);
        
        toast.success('Chat history cleared!');
      }
    } catch (error) {
      handleAPIError(error, 'Failed to clear chat history');
    }
  }, [currentProject]);

  // Refresh current project data
  const refreshCurrentProject = useCallback(async () => {
    if (currentProject) {
      await selectProject(currentProject.id);
    }
  }, [currentProject, selectProject]);

  // Calculate total cost
  const calculateTotalCost = useCallback(() => {
    if (!currentProject) return 0;
    return currentProject.materials.reduce(
      (total, material) => total + (material.unitCost * material.quantity),
      0
    );
  }, [currentProject]);

  // Load projects when user authenticates
  useEffect(() => {
    if (isAuthenticated && user) {
      loadProjects();
    } else {
      // Clear data when user logs out
      setProjects([]);
      setCurrentProject(null);
      setSelectedPlan(null);
      setChatMessages([]);
    }
  }, [isAuthenticated, user, loadProjects]);

  // Auto-select first project if none selected
  useEffect(() => {
    if (projects.length > 0 && !currentProject && !isProjectLoading) {
      selectProject(projects[0].id);
    }
  }, [projects, currentProject, isProjectLoading, selectProject]);

  // Temporary test function to clear materials from UI only (for debugging)
  const clearAllMaterialsUIOnly = useCallback(async () => {
    console.log('🧪 TEST - Clearing materials from UI only (no API calls)');
    if (!currentProject) {
      toast.error('No project selected');
      return;
    }
    
    setCurrentProject(prev => {
      if (!prev) return null;
      console.log('🧪 TEST - Clearing', prev.materials.length, 'materials from UI');
      return {
        ...prev,
        materials: []
      };
    });
    
    toast.success('Materials cleared from UI (test mode)');
  }, [currentProject]);

  const clearAllMaterials = useCallback(async () => {
    if (!currentProject) {
      console.log('❌ No current project selected');
      toast.error('No project selected');
      return;
    }
    
    if (currentProject.materials.length === 0) {
      console.log('ℹ️ No materials to clear');
      toast.info('No materials to clear');
      return;
    }

    try {
      setIsMaterialsLoading(true);
      const materialIds = currentProject.materials.map(m => m.id);
      console.log('🗑️ Starting to clear all materials:', {
        projectId: currentProject.id,
        materialsCount: materialIds.length,
        materialIds: materialIds
      });
      
      let successCount = 0;
      let failedCount = 0;
      const failedMaterials: { id: string; error: string }[] = [];
      
      // Delete materials one by one and track success/failure
      for (const materialId of materialIds) {
        try {
          console.log('🗑️ Attempting to delete material:', materialId);
          
          // Check if apiClient is available
          if (!apiClient || typeof apiClient.deleteMaterial !== 'function') {
            throw new Error('API client not available or deleteMaterial method missing');
          }
          
          const response = await apiClient.deleteMaterial(materialId);
          console.log('✅ API response for material deletion:', materialId, response);
          
          // Check if the response indicates success
          if (response && (response.success === true || response.success === undefined)) {
            successCount++;
            console.log('✅ Successfully deleted material:', materialId);
            
            // Update state immediately after each successful deletion
            setCurrentProject(prev => {
              if (!prev) return null;
              const updatedMaterials = prev.materials.filter(m => m.id !== materialId);
              console.log('🔄 Updated materials count:', updatedMaterials.length);
              return {
                ...prev,
                materials: updatedMaterials
              };
            });
          } else {
            throw new Error('API response indicated failure');
          }
          
        } catch (error: any) {
          console.error('❌ Failed to delete material:', materialId, {
            error: error.message || error,
            stack: error.stack
          });
          failedCount++;
          failedMaterials.push({
            id: materialId,
            error: error.message || 'Unknown error'
          });
        }
      }
      
      console.log('🗑️ Clear all materials complete:', {
        total: materialIds.length,
        successCount,
        failedCount,
        failedMaterials
      });
      
      // Provide appropriate feedback based on results
      if (successCount > 0 && failedCount === 0) {
        toast.success(`All ${successCount} materials have been cleared successfully!`);
      } else if (successCount > 0 && failedCount > 0) {
        toast.warning(`${successCount} materials cleared successfully, but ${failedCount} failed to delete.`);
        console.warn('❌ Failed materials details:', failedMaterials);
      } else if (failedCount > 0) {
        toast.error(`Failed to clear any materials. ${failedCount} errors occurred.`);
        console.error('❌ All deletions failed:', failedMaterials);
      } else {
        toast.error('No materials were processed. Please try again.');
      }

    } catch (error: any) {
      console.error('❌ Unexpected error in clearAllMaterials:', {
        error: error.message || error,
        stack: error.stack,
        currentProject: currentProject?.id
      });
      toast.error(`Failed to clear materials: ${error.message || 'Unknown error'}`);
    } finally {
      setIsMaterialsLoading(false);
      console.log('🔄 setIsMaterialsLoading(false) - Clear all materials operation finished');
    }
  }, [currentProject]);

  return (
    <ProjectContext.Provider value={{
      // State
      projects,
      currentProject,
      selectedPlan,
      chatMessages,
      
      // Loading states
      isLoading,
      isProjectLoading,
      isMaterialsLoading,
      isDetecting,
      
      // Project operations
      loadProjects,
      createProject,
      selectProject,
      updateProject,
      deleteProject,
      
      // Plan operations
      setSelectedPlan,
      uploadPlans,
      deletePlan,
      analyzePlan,
      
      // Material operations
      addMaterial,
      updateMaterial,
      deleteMaterial,
      updateMaterialQuantity,
      clearAllMaterials,
      addMaterialsBulk,
      
      // Chat operations
      addChatMessage,
      clearChatHistory,
      
      // Utility
      refreshCurrentProject,
      calculateTotalCost,
      setIsDetecting,
      
      // Debug functions (temporary)
      clearAllMaterialsUIOnly
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};

// Export types for components to use
export type { ExtendedProject as Project, ExtendedPlan as Plan, ExtendedMaterial as Material, ExtendedChatMessage as ChatMessage };
