import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, UserSettings } from '@/services/api';



interface SettingsContextType {
  settings: UserSettings;
  updateProfile: (profile: Partial<UserSettings['profile']>) => void;
  updateNotifications: (notifications: Partial<UserSettings['notifications']>) => void;
  updatePreferences: (preferences: Partial<UserSettings['preferences']>) => void;
  saveAllSettings: () => Promise<void>;
  loadSettings: () => Promise<void>;
  isLoading: boolean;
}

const defaultSettings: UserSettings = {
  profile: {
    name: '',
    email: '',
    company: '',
    phone: '',
  },
  notifications: {
    emailNotifications: true,
    pushNotifications: true,
    projectUpdates: true,
    takeoffCompletion: true,
    systemMaintenance: false,
  },
  preferences: {
    theme: 'light',
    language: 'en',
    defaultMeasurementUnit: 'imperial',
    autoSaveInterval: '5',
  },
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user, updateUser } = useAuth();

  // Load settings from server when user changes
  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  // Apply theme changes immediately
  useEffect(() => {
    applyTheme(settings.preferences.theme);
  }, [settings.preferences.theme]);

  const loadSettings = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const response = await apiClient.getUserSettings();
      
      if (response.success && response.data.settings) {
        setSettings(response.data.settings);
      } else {
        // If no settings exist on server, use defaults but sync profile with user data
        const defaultsWithUserData = {
          ...defaultSettings,
          profile: {
            ...defaultSettings.profile,
            name: user.name || '',
            email: user.email || '',
          }
        };
        setSettings(defaultsWithUserData);
      }
    } catch (error) {
      console.error('Failed to load settings from server:', error);
      // Fallback to localStorage if API fails
      try {
        const savedSettings = localStorage.getItem('userSettings');
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings);
          setSettings({
            profile: { ...defaultSettings.profile, ...parsedSettings.profile },
            notifications: { ...defaultSettings.notifications, ...parsedSettings.notifications },
            preferences: { ...defaultSettings.preferences, ...parsedSettings.preferences },
          });
        } else {
          // No local settings either, use defaults with user data
          const defaultsWithUserData = {
            ...defaultSettings,
            profile: {
              ...defaultSettings.profile,
              name: user.name || '',
              email: user.email || '',
            }
          };
          setSettings(defaultsWithUserData);
        }
      } catch (localError) {
        console.error('Failed to load settings from localStorage:', localError);
        setSettings(defaultSettings);
      }
      
      toast({
        title: 'Settings Load Warning',
        description: 'Using cached settings. Changes will sync when connection is restored.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = (profileUpdates: Partial<UserSettings['profile']>) => {
    setSettings(prev => ({
      ...prev,
      profile: { ...prev.profile, ...profileUpdates }
    }));
  };

  const updateNotifications = (notificationUpdates: Partial<UserSettings['notifications']>) => {
    setSettings(prev => ({
      ...prev,
      notifications: { ...prev.notifications, ...notificationUpdates }
    }));
  };

  const updatePreferences = (preferenceUpdates: Partial<UserSettings['preferences']>) => {
    setSettings(prev => ({
      ...prev,
      preferences: { ...prev.preferences, ...preferenceUpdates }
    }));
  };

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
    const html = document.documentElement;
    
    if (theme === 'system') {
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      html.classList.toggle('dark', systemPrefersDark);
    } else {
      html.classList.toggle('dark', theme === 'dark');
    }
  };

  const saveAllSettings = async (): Promise<void> => {
    setIsLoading(true);
    try {
      // Save to database via API
      const response = await apiClient.updateUserSettings(settings);
      
      if (response.success) {
        // Also save to localStorage as backup
        localStorage.setItem('userSettings', JSON.stringify(settings));
        
        // Update user profile in AuthContext if profile data changed
        if (user && settings.profile) {
          await updateUser({
            name: settings.profile.name,
            email: settings.profile.email,
          });
        }
        
        // Apply theme changes immediately
        applyTheme(settings.preferences.theme);
        
        toast({
          title: 'Settings Saved',
          description: 'All your settings have been saved to your account.',
        });
      } else {
        throw new Error('Failed to save settings to server');
      }
    } catch (error) {
      console.error('Failed to save settings to server:', error);
      
      // Fallback to localStorage if API fails
      try {
        localStorage.setItem('userSettings', JSON.stringify(settings));
        
        // Update user data locally even if server save failed
        if (user && settings.profile) {
          await updateUser({
            name: settings.profile.name,
            email: settings.profile.email,
          });
        }
        
        applyTheme(settings.preferences.theme);
        
        toast({
          title: 'Settings Saved Locally',
          description: 'Settings saved locally. Will sync to your account when connection is restored.',
          variant: 'destructive',
        });
      } catch (localError) {
        console.error('Failed to save settings locally:', localError);
        toast({
          title: 'Save Error',
          description: 'Failed to save your settings. Please try again.',
          variant: 'destructive',
        });
        throw localError;
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SettingsContext.Provider value={{
      settings,
      updateProfile,
      updateNotifications,
      updatePreferences,
      saveAllSettings,
      loadSettings,
      isLoading,
    }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

// Re-export UserSettings type for convenience
export type { UserSettings } from '@/services/api';