-- Database Schema Update for Claude Opus 4 Model Tracking
-- Run this SQL to add model tracking to analysis sessions

-- Add model_used column to track which AI model was used
ALTER TABLE ai_analysis_sessions 
ADD COLUMN IF NOT EXISTS model_used VARCHAR(50) DEFAULT 'claude-4-opus-20250514';

-- Update existing records to show they used the new model
UPDATE ai_analysis_sessions 
SET model_used = 'claude-4-opus-20250514' 
WHERE model_used IS NULL;

-- Add index for model queries
CREATE INDEX IF NOT EXISTS idx_ai_analysis_sessions_model_used 
ON ai_analysis_sessions(model_used);

-- Create a view for Claude Opus 4 analysis statistics
CREATE OR REPLACE VIEW claude_opus4_analysis_stats AS
SELECT 
  DATE_TRUNC('day', created_at) as analysis_date,
  COUNT(*) as total_analyses,
  AVG(confidence_score) as avg_confidence,
  AVG(processing_time) as avg_processing_time,
  SUM(materials_calculated) as total_materials_detected,
  model_used
FROM ai_analysis_sessions 
WHERE model_used = 'claude-4-opus-20250514'
GROUP BY DATE_TRUNC('day', created_at), model_used
ORDER BY analysis_date DESC;

-- Create a function to get Claude Opus 4 usage statistics
CREATE OR REPLACE FUNCTION get_claude_opus4_usage_stats()
RETURNS TABLE (
  total_analyses BIGINT,
  successful_analyses BIGINT,
  avg_confidence NUMERIC,
  avg_materials_per_analysis NUMERIC,
  total_materials_detected BIGINT,
  avg_processing_time NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_analyses,
    COUNT(*) FILTER (WHERE confidence_score > 0.8) as successful_analyses,
    ROUND(AVG(confidence_score), 3) as avg_confidence,
    ROUND(AVG(materials_calculated), 1) as avg_materials_per_analysis,
    SUM(materials_calculated) as total_materials_detected,
    ROUND(AVG(processing_time), 2) as avg_processing_time
  FROM ai_analysis_sessions 
  WHERE model_used = 'claude-4-opus-20250514';
END;
$$ LANGUAGE plpgsql;

-- Add comment to document the model upgrade
COMMENT ON COLUMN ai_analysis_sessions.model_used IS 'AI model used for analysis - upgraded to Claude Opus 4 for enhanced accuracy and comprehensive material detection';

-- Show current Claude Opus 4 statistics
SELECT * FROM get_claude_opus4_usage_stats();
