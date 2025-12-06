-- User Settings Database Schema
-- Add this to your PostgreSQL database

-- Create user_settings table
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  profile JSONB DEFAULT '{
    "name": "",
    "email": "",
    "company": "",
    "phone": ""
  }'::jsonb,
  notifications JSONB DEFAULT '{
    "emailNotifications": true,
    "pushNotifications": true,
    "projectUpdates": true,
    "takeoffCompletion": true,
    "systemMaintenance": false
  }'::jsonb,
  preferences JSONB DEFAULT '{
    "theme": "light",
    "language": "en",
    "defaultMeasurementUnit": "imperial",
    "autoSaveInterval": "5"
  }'::jsonb,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id) -- One settings record per user
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);

-- Add trigger to auto-update timestamp
CREATE OR REPLACE FUNCTION update_user_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_user_settings_timestamp
  BEFORE UPDATE ON user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_user_settings_timestamp();

-- Comments
COMMENT ON TABLE user_settings IS 'Stores user-specific settings and preferences';
COMMENT ON COLUMN user_settings.profile IS 'User profile information (name, email, company, phone)';
COMMENT ON COLUMN user_settings.notifications IS 'Notification preferences';
COMMENT ON COLUMN user_settings.preferences IS 'App preferences (theme, language, units, etc.)';
