-- Database Schema Updates for Professional Takeoff System (FIXED VERSION)
-- This version uses UUID types to match your existing database structure

-- Table for storing AI analysis sessions with enhanced data
CREATE TABLE IF NOT EXISTS ai_analysis_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES plans(id) ON DELETE CASCADE,
  analysis_type VARCHAR(50) NOT NULL DEFAULT 'full', -- 'full', 'walls', 'rooms', 'elements', 'custom'
  prompt_used TEXT,
  results JSONB NOT NULL, -- Store the complete analysis results
  confidence_score DECIMAL(3,2) DEFAULT 0.85,
  processing_time DECIMAL(5,2) DEFAULT 0, -- seconds
  elements_detected INTEGER DEFAULT 0,
  materials_calculated INTEGER DEFAULT 0,
  total_cost DECIMAL(12,2) DEFAULT 0,
  specifications JSONB, -- Store the specifications used
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Table for storing measurement specifications per project
CREATE TABLE IF NOT EXISTS measurement_specifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  wall_height DECIMAL(4,1) DEFAULT 14.0, -- feet
  bulkhead_size DECIMAL(4,1) DEFAULT 6.0, -- inches
  ceiling_height DECIMAL(4,1) DEFAULT 9.0, -- feet
  wall_thickness DECIMAL(4,1) DEFAULT 6.0, -- inches
  floor_thickness DECIMAL(4,1) DEFAULT 1.0, -- feet
  door_height DECIMAL(4,1) DEFAULT 7.0, -- feet
  window_sill_height DECIMAL(4,1) DEFAULT 3.0, -- feet
  paint_coverage DECIMAL(6,2) DEFAULT 350.0, -- SF per gallon
  material_waste_factor DECIMAL(4,2) DEFAULT 0.10, -- 10% waste
  default_unit VARCHAR(10) DEFAULT 'ft',
  exclude_areas TEXT[] DEFAULT ARRAY['shaft', 'utility', 'closet', 'mechanical', 'electrical'],
  paint_types JSONB DEFAULT '{"default": "P1", "office": "P1", "corridor": "P2", "bathroom": "P3"}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(project_id) -- Ensure one spec per project
);

-- Enhanced manual elements table for advanced measurements
-- Note: This table may already exist, so we'll use CREATE IF NOT EXISTS
CREATE TABLE IF NOT EXISTS manual_elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES plans(id) ON DELETE CASCADE,
  element_type VARCHAR(50) NOT NULL, -- 'arc', 'circlecut', 'polygon', 'dimension', etc.
  geometry JSONB NOT NULL, -- Store complex geometry data
  measurements JSONB, -- Store calculated measurements
  position JSONB, -- x, y coordinates
  style JSONB, -- Drawing style (color, width, etc.)
  label VARCHAR(255),
  category VARCHAR(50), -- 'manual', 'structural', 'architectural', etc.
  material_type VARCHAR(100),
  notes TEXT,
  confidence DECIMAL(3,2) DEFAULT 1.0, -- Manual elements have 100% confidence
  properties JSONB, -- Additional properties
  relationships JSONB, -- Element relationships
  is_override BOOLEAN DEFAULT FALSE, -- If this overrides an AI element
  overrides_ai_element_id UUID, -- Reference to AI element being overridden
  created_by UUID, -- User who created this
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Table for storing material cost databases and pricing
-- Note: This table may already exist, so we'll use CREATE IF NOT EXISTS
CREATE TABLE IF NOT EXISTS material_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  unit VARCHAR(20) NOT NULL, -- 'SF', 'LF', 'GAL', 'EA', etc.
  unit_cost DECIMAL(8,2) NOT NULL,
  region VARCHAR(100) DEFAULT 'national',
  supplier VARCHAR(255),
  grade VARCHAR(100),
  specifications JSONB,
  effective_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(material_name, region, grade) -- Prevent duplicates
);

-- Table for 3D visualization data
-- Note: This table may already exist, so we'll use CREATE IF NOT EXISTS
CREATE TABLE IF NOT EXISTS element_3d_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  element_id UUID, -- Can reference either AI detected or manual elements
  element_source VARCHAR(20) NOT NULL, -- 'ai' or 'manual'
  elevation DECIMAL(6,2) DEFAULT 0, -- Elevation offset in feet
  position_3d JSONB, -- 3D position data
  geometry_3d JSONB, -- 3D geometry data
  visibility_layers TEXT[], -- Which layers this element appears in
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add missing columns to existing tables if they don't exist
DO $$
BEGIN
  -- Add category to detected_elements if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'detected_elements' AND column_name = 'category') THEN
    ALTER TABLE detected_elements ADD COLUMN category VARCHAR(50) DEFAULT 'architectural';
  END IF;
  
  -- Add properties to detected_elements if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'detected_elements' AND column_name = 'properties') THEN
    ALTER TABLE detected_elements ADD COLUMN properties JSONB DEFAULT '{}';
  END IF;
  
  -- Add relationships to detected_elements if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'detected_elements' AND column_name = 'relationships') THEN
    ALTER TABLE detected_elements ADD COLUMN relationships JSONB DEFAULT '{"connectedTo": [], "contains": [], "adjacentTo": []}';
  END IF;
END $$;

-- Create indexes for better performance (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_ai_analysis_sessions_plan_id ON ai_analysis_sessions(plan_id);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_sessions_created_at ON ai_analysis_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_measurement_specifications_project_id ON measurement_specifications(project_id);
CREATE INDEX IF NOT EXISTS idx_manual_elements_plan_id ON manual_elements(plan_id);
CREATE INDEX IF NOT EXISTS idx_manual_elements_element_type ON manual_elements(element_type);
CREATE INDEX IF NOT EXISTS idx_material_costs_material_name ON material_costs(material_name);
CREATE INDEX IF NOT EXISTS idx_element_3d_data_element ON element_3d_data(element_id, element_source);

-- Insert default material costs (only if they don't exist)
INSERT INTO material_costs (material_name, category, unit, unit_cost, specifications) 
SELECT * FROM (VALUES
  ('Drywall', 'Finishes', 'SF', 1.50, '{"grade": "1/2 inch", "type": "Regular"}'::jsonb),
  ('Paint P1', 'Finishes', 'GAL', 45.00, '{"type": "P1", "finish": "Eggshell", "coverage": 350}'::jsonb),
  ('Paint P2', 'Finishes', 'GAL', 52.00, '{"type": "P2", "finish": "Satin", "coverage": 375}'::jsonb),
  ('Paint P3', 'Finishes', 'GAL', 68.00, '{"type": "P3", "finish": "Semi-gloss", "coverage": 325}'::jsonb),
  ('Framing Lumber', 'Structural', 'LF', 8.50, '{"grade": "2x4", "type": "SPF"}'::jsonb),
  ('Flooring', 'Finishes', 'SF', 4.50, '{"type": "Carpet", "grade": "Commercial"}'::jsonb),
  ('Baseboard', 'Finishes', 'LF', 3.25, '{"type": "3.5 inch", "material": "MDF"}'::jsonb),
  ('Plaster', 'Finishes', 'SF', 6.50, '{"type": "Venetian", "finish": "Smooth"}'::jsonb),
  ('Curved Framing', 'Structural', 'LF', 12.00, '{"type": "Laminated", "radius": "Custom"}'::jsonb),
  ('Concrete', 'Structural', 'CF', 8.75, '{"strength": "3000 PSI", "type": "Ready Mix"}'::jsonb)
) AS new_materials(material_name, category, unit, unit_cost, specifications)
WHERE NOT EXISTS (
  SELECT 1 FROM material_costs 
  WHERE material_costs.material_name = new_materials.material_name 
  AND material_costs.region = 'national'
);

-- Insert default measurement specifications for existing projects
INSERT INTO measurement_specifications (project_id, wall_height, bulkhead_size)
SELECT id, 14.0, 6.0 FROM projects
WHERE id NOT IN (SELECT DISTINCT project_id FROM measurement_specifications WHERE project_id IS NOT NULL)
ON CONFLICT (project_id) DO NOTHING;

-- Add trigger to automatically create measurement specs for new projects
CREATE OR REPLACE FUNCTION create_default_measurement_specs()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO measurement_specifications (project_id)
  VALUES (NEW.id)
  ON CONFLICT (project_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create trigger if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_create_measurement_specs') THEN
    CREATE TRIGGER trigger_create_measurement_specs
      AFTER INSERT ON projects
      FOR EACH ROW
      EXECUTE FUNCTION create_default_measurement_specs();
  END IF;
END $$;

-- Comments for documentation
COMMENT ON TABLE ai_analysis_sessions IS 'Stores AI analysis results with enhanced metadata for professional takeoff analysis';
COMMENT ON TABLE measurement_specifications IS 'Project-specific measurement specifications for customizable takeoffs';
COMMENT ON TABLE manual_elements IS 'User-drawn elements including arcs, circles, polygons, and dimensions';
COMMENT ON TABLE material_costs IS 'Material cost database for accurate pricing calculations';
COMMENT ON TABLE element_3d_data IS '3D visualization data for elevation-aware rendering';

-- Success message
SELECT 'Professional Takeoff System database schema created successfully! (UUID version)' as status;