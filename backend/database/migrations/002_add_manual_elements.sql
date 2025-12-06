-- Add manual_elements table for user-drawn annotations
CREATE TABLE manual_elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  element_type VARCHAR(50) NOT NULL, -- 'wall', 'door', 'window', 'room', 'annotation', 'dimension'
  
  -- Geometry data
  geometry JSONB NOT NULL, -- Stores coordinates, shape type, etc.
  measurements JSONB NOT NULL, -- Width, height, length, area, etc.
  position JSONB NOT NULL, -- x, y coordinates
  
  -- Properties
  label VARCHAR(255),
  category VARCHAR(100),
  material_type VARCHAR(100),
  notes TEXT,
  
  -- Styling
  style JSONB DEFAULT '{}', -- Color, line thickness, fill, etc.
  
  -- Metadata
  is_override BOOLEAN DEFAULT FALSE, -- True if overriding AI detection
  overrides_ai_element_id UUID, -- Links to detected_elements if overriding
  confidence DECIMAL(3,2) DEFAULT 1.00, -- Manual elements have 100% confidence
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX idx_manual_elements_plan_id ON manual_elements(plan_id);
CREATE INDEX idx_manual_elements_user_id ON manual_elements(user_id);
CREATE INDEX idx_manual_elements_type ON manual_elements(element_type);

-- Update detected_elements table to track manual overrides
ALTER TABLE detected_elements ADD COLUMN is_overridden BOOLEAN DEFAULT FALSE;
ALTER TABLE detected_elements ADD COLUMN overridden_by_manual_id UUID REFERENCES manual_elements(id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_manual_elements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_manual_elements_updated_at
  BEFORE UPDATE ON manual_elements
  FOR EACH ROW
  EXECUTE FUNCTION update_manual_elements_updated_at();
