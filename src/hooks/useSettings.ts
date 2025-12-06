import { useSettings } from '@/contexts/SettingsContext';
import type { UserSettings } from '@/services/api';

export const useMeasurementUnit = () => {
  const { settings } = useSettings();
  return settings.preferences.defaultMeasurementUnit;
};

export const useTheme = () => {
  const { settings } = useSettings();
  return settings.preferences.theme;
};

export const useNotificationPreferences = (): UserSettings['notifications'] => {
  const { settings } = useSettings();
  return settings.notifications;
};