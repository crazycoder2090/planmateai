import { useEffect } from 'react';
import { useNotifications } from '@/contexts/NotificationContext';
import { useProjectNotifications } from '@/hooks/useProjectNotifications';

// Hook to add some demo notifications when the app loads
export const useDemoNotifications = () => {
  const { addNotification } = useNotifications();
  const { notifyProjectCreated, notifyAITakeoffComplete } = useProjectNotifications();

  useEffect(() => {
    // Add a welcome notification
    const welcomeId = addNotification({
      type: 'info',
      title: 'Welcome to PlanMate AI',
      message: 'Your advanced AI-powered construction takeoff platform is ready. Upload plans to get started with automated measurements and cost analysis.',
      persistent: false,
      category: 'system',
      iconName: 'zap',
      actionLabel: 'Get Started',
      onAction: () => {
        // Could scroll to upload area or open file dialog
        console.log('Get Started clicked');
      }
    });

    // Add a feature highlight notification
    setTimeout(() => {
      addNotification({
        type: 'info',
        title: 'Pro Tip: AI Takeoffs',
        message: 'Upload your architectural plans and let our AI automatically detect walls, doors, windows, and other elements for instant takeoff calculations.',
        persistent: false,
        category: 'system',
        iconName: 'info',
      });
    }, 3000);

    // Add a storage info notification (for demo)
    setTimeout(() => {
      addNotification({
        type: 'success',
        title: 'Account Ready',
        message: 'Your account has been set up successfully. You have 5GB of storage available for your plans and projects.',
        persistent: false,
        category: 'system',
        iconName: 'check-circle',
      });
    }, 5000);

  }, []); // Only run once when the component mounts
};
