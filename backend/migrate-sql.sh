#!/bin/bash

# Direct SQL migration for manual elements table
echo "🗄️ Running manual elements migration via SQL..."

# Database connection settings from .env
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-planmate_dev}
DB_USER=${DB_USER:-planmate_user}

# Check if psql is available
if ! command -v psql &> /dev/null; then
    echo "❌ psql command not found. Please install PostgreSQL client tools."
    echo "🍺 On macOS: brew install postgresql"
    exit 1
fi

# Run the migration SQL
echo "📋 Executing migration SQL..."

psql -h $DB_HOST -p $DB_PORT -d $DB_NAME -U $DB_USER << 'EOF'
-- Add manual_elements table for user-drawn annotations
CREATE TABLE IF NOT EXISTS manual_elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  element_type VARCHAR(50) NOT NULL,
  
  -- Geometry data
  geometry JSONB NOT NULL,
  measurements JSONB NOT NULL,
  position JSONB NOT NULL,
  
  -- Properties
  label VARCHAR(255),
  category VARCHAR(100),
  material_type VARCHAR(100),
  notes TEXT,
  
  -- Styling
  style JSONB DEFAULT '{}',
  
  -- Metadata
  is_override BOOLEAN DEFAULT FALSE,
  overrides_ai_element_id UUID,
  confidence DECIMAL(3,2) DEFAULT 1.00,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_manual_elements_plan_id ON manual_elements(plan_id);
CREATE INDEX IF NOT EXISTS idx_manual_elements_user_id ON manual_elements(user_id);
CREATE INDEX IF NOT EXISTS idx_manual_elements_type ON manual_elements(element_type);

-- Update detected_elements table to track manual overrides
ALTER TABLE detected_elements ADD COLUMN IF NOT EXISTS is_overridden BOOLEAN DEFAULT FALSE;
ALTER TABLE detected_elements ADD COLUMN IF NOT EXISTS overridden_by_manual_id UUID REFERENCES manual_elements(id);

-- Create trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_manual_elements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_manual_elements_updated_at ON manual_elements;
CREATE TRIGGER trigger_manual_elements_updated_at
  BEFORE UPDATE ON manual_elements
  FOR EACH ROW
  EXECUTE FUNCTION update_manual_elements_updated_at();

-- Verify the table was created
SELECT 'manual_elements table created successfully' as result
WHERE EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'manual_elements'
);

EOF

if [ $? -eq 0 ]; then
    echo "✅ Manual elements migration completed successfully!"
    echo "📊 Verifying table structure..."
    
    psql -h $DB_HOST -p $DB_PORT -d $DB_NAME -U $DB_USER -c "\d manual_elements"
    
else
    echo "❌ Migration failed. Please check your PostgreSQL connection and credentials."
    exit 1
fi
