// Custom hooks for API operations
import { useState, useEffect, useCallback } from 'react';
import { apiClient, Project, Plan, Material, ChatMessage } from '@/services/api';
import { handleAPIError, loadingManager } from '@/utils/apiHelpers';

// Generic API hook
export const useAPI = <T>(
  apiCall: () => Promise<{ success: boolean; data: T }>,
  dependencies: any[] = []
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiCall();
      if (response.success) {
        setData(response.data);
      } else {
        throw new Error('API call failed');
      }
    } catch (err) {
      const errorMessage = handleAPIError(err, 'Failed to fetch data');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

// Projects hook
export const useProjects = () => {
  return useAPI(() => apiClient.getProjects(), []);
};

// Single project hook
export const useProject = (projectId: string | null) => {
  return useAPI(
    () => {
      if (!projectId) throw new Error('Project ID is required');
      return apiClient.getProject(projectId);
    },
    [projectId]
  );
};

// Materials hook
export const useMaterials = (projectId: string | null, filters?: { category?: string; phase?: string }) => {
  return useAPI(
    () => {
      if (!projectId) throw new Error('Project ID is required');
      return apiClient.getMaterials(projectId, filters);
    },
    [projectId, filters?.category, filters?.phase]
  );
};

// Chat history hook
export const useChatHistory = (projectId: string | null) => {
  return useAPI(
    () => {
      if (!projectId) throw new Error('Project ID is required');
      return apiClient.getChatHistory(projectId);
    },
    [projectId]
  );
};

// Plan hook
export const usePlan = (planId: string | null) => {
  return useAPI(
    () => {
      if (!planId) throw new Error('Plan ID is required');
      return apiClient.getPlan(planId);
    },
    [planId]
  );
};

// Loading state hook
export const useLoading = (key: string) => {
  const [loading, setLoading] = useState(loadingManager.isLoading(key));

  useEffect(() => {
    const unsubscribe = loadingManager.subscribe(key, setLoading);
    return unsubscribe;
  }, [key]);

  return loading;
};

// Async operation hook with loading and error states
export const useAsyncOperation = <T extends any[], R>(
  operation: (...args: T) => Promise<R>,
  onSuccess?: (result: R) => void,
  onError?: (error: any) => void
) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (...args: T): Promise<R | null> => {
    try {
      setLoading(true);
      setError(null);
      const result = await operation(...args);
      onSuccess?.(result);
      return result;
    } catch (err) {
      const errorMessage = handleAPIError(err);
      setError(errorMessage);
      onError?.(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [operation, onSuccess, onError]);

  return { execute, loading, error };
};

// File upload hook
export const useFileUpload = (projectId: string) => {
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadSingle = useCallback(async (file: File) => {
    try {
      setUploading(true);
      setError(null);
      setUploadProgress(0);

      // Simulate progress for now (real progress would require backend support)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await apiClient.uploadPlan(projectId, file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.success) {
        return response.data.plan;
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      const errorMessage = handleAPIError(err, 'File upload failed');
      setError(errorMessage);
      return null;
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [projectId]);

  const uploadMultiple = useCallback(async (files: File[]) => {
    try {
      setUploading(true);
      setError(null);
      setUploadProgress(0);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 300);

      const response = await apiClient.uploadPlans(projectId, files);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.success) {
        return response.data.plans;
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      const errorMessage = handleAPIError(err, 'File upload failed');
      setError(errorMessage);
      return null;
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [projectId]);

  return {
    uploadSingle,
    uploadMultiple,
    uploading,
    uploadProgress,
    error
  };
};

// Project operations hook
export const useProjectOperations = () => {
  const createProject = useAsyncOperation(
    (data: { name: string; description?: string }) => apiClient.createProject(data),
    () => console.log('Project created successfully')
  );

  const updateProject = useAsyncOperation(
    (id: string, data: { name: string; description?: string }) => 
      apiClient.updateProject(id, data),
    () => console.log('Project updated successfully')
  );

  const deleteProject = useAsyncOperation(
    (id: string) => apiClient.deleteProject(id),
    () => console.log('Project deleted successfully')
  );

  return {
    createProject,
    updateProject,
    deleteProject
  };
};

// Material operations hook  
export const useMaterialOperations = (projectId: string) => {
  const addMaterial = useAsyncOperation(
    (materialData: any) => apiClient.addMaterial(projectId, materialData),
    () => console.log('Material added successfully')
  );

  const updateMaterial = useAsyncOperation(
    (id: string, materialData: any) => apiClient.updateMaterial(id, materialData),
    () => console.log('Material updated successfully')
  );

  const deleteMaterial = useAsyncOperation(
    (id: string) => apiClient.deleteMaterial(id),
    () => console.log('Material deleted successfully')
  );

  const updateQuantity = useAsyncOperation(
    (id: string, quantity: number) => apiClient.updateMaterialQuantity(id, quantity),
    () => console.log('Material quantity updated')
  );

  return {
    addMaterial,
    updateMaterial,
    deleteMaterial,
    updateQuantity
  };
};

// AI operations hook
export const useAIOperations = () => {
  const analyzePlan = useAsyncOperation(
    (planId: string) => apiClient.analyzePlan(planId),
    () => console.log('Plan analysis completed')
  );

  const chatWithAI = useAsyncOperation(
    (projectId: string, message: string, context?: string) => 
      apiClient.chatWithAI(projectId, message, context),
    () => console.log('AI chat completed')
  );

  return {
    analyzePlan,
    chatWithAI
  };
};

// Backend connection hook
export const useBackendStatus = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkConnection = useCallback(async () => {
    try {
      const connected = await apiClient.healthCheck();
      setIsConnected(connected);
      setLastChecked(new Date());
    } catch (error) {
      setIsConnected(false);
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    checkConnection();
    
    // Check every 30 seconds
    const interval = setInterval(checkConnection, 30000);
    
    return () => clearInterval(interval);
  }, [checkConnection]);

  return {
    isConnected,
    lastChecked,
    checkConnection
  };
};
