import { useCallback } from 'react';
import { useNotifications } from '@/contexts/NotificationContext';

export const useProjectNotifications = () => {
  const { addNotification } = useNotifications();

  const notifyFileUpload = useCallback((fileName: string, success: boolean, error?: string) => {
    addNotification({
      type: success ? 'success' : 'error',
      title: success ? 'File Uploaded Successfully' : 'Upload Failed',
      message: success 
        ? `${fileName} has been uploaded and is being processed.`
        : `Failed to upload ${fileName}. ${error || 'Please try again.'}`,
      persistent: !success, // Keep error notifications
      category: 'upload',
      iconName: 'upload',
      actionLabel: success ? 'View Plan' : 'Retry Upload',
    });
  }, [addNotification]);

  const notifyProcessingComplete = useCallback((fileName: string, elementsDetected: number) => {
    addNotification({
      type: 'success',
      title: 'Plan Processing Complete',
      message: `${fileName} has been analyzed. ${elementsDetected} elements detected and ready for takeoff.`,
      persistent: false,
      category: 'project',
      iconName: 'check-circle',
      actionLabel: 'View Results',
    });
  }, [addNotification]);

  const notifyExportReady = useCallback((fileName: string, format: string) => {
    addNotification({
      type: 'success',
      title: 'Export Ready',
      message: `Your ${format} export "${fileName}" is ready for download.`,
      persistent: true, // Keep until user downloads
      category: 'export',
      iconName: 'download',
      actionLabel: 'Download',
    });
  }, [addNotification]);

  const notifyProjectCreated = useCallback((projectName: string) => {
    addNotification({
      type: 'success',
      title: 'Project Created',
      message: `New project "${projectName}" has been created successfully.`,
      persistent: false,
      category: 'project',
      iconName: 'file-text',
    });
  }, [addNotification]);

  const notifyMaterialAdded = useCallback ((materialName: string, category: string) => {
    addNotification({
      type: 'info',
      title: 'Material Added',
      message: `${materialName} has been added to ${category} materials.`,
      persistent: false,
      category: 'project',
      // Uses default info icon from type
    });
  }, [addNotification]);

  const notifyStorageLimit = useCallback((currentUsage: number, limit: number) => {
    const percentUsed = (currentUsage / limit) * 100;
    addNotification({
      type: percentUsed > 90 ? 'error' : 'warning',
      title: percentUsed > 90 ? 'Storage Limit Reached' : 'Storage Warning',
      message: percentUsed > 90 
        ? `You've used ${percentUsed.toFixed(1)}% of your storage. Please delete some files or upgrade your plan.`
        : `You've used ${percentUsed.toFixed(1)}% of your storage space.`,
      persistent: true,
      category: 'system',
      // Uses default warning/error icon from type
      actionLabel: 'Manage Storage',
    });
  }, [addNotification]);

  const notifyAITakeoffComplete = useCallback((planName: string, measurements: number, estimatedValue: number) => {
    addNotification({
      type: 'success',
      title: 'AI Takeoff Complete',
      message: `AI analysis of "${planName}" is complete. ${measurements} measurements taken with estimated value of ${estimatedValue.toLocaleString()}.`,
      persistent: false,
      category: 'project',
      iconName: 'check-circle',
      actionLabel: 'View Summary',
    });
  }, [addNotification]);

  return {
    notifyFileUpload,
    notifyProcessingComplete,
    notifyExportReady,
    notifyProjectCreated,
    notifyMaterialAdded,
    notifyStorageLimit,
    notifyAITakeoffComplete,
  };
};
