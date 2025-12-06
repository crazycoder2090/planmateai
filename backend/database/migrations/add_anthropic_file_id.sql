-- Migration: Add anthropic_file_id to plans table
-- This will store the Claude Files API file_id for each uploaded plan

ALTER TABLE plans 
ADD COLUMN anthropic_file_id VARCHAR(255) NULL;

-- Add index for faster lookups
CREATE INDEX idx_plans_anthropic_file_id ON plans(anthropic_file_id);

-- Add a comment to document the column
COMMENT ON COLUMN plans.anthropic_file_id IS 'Claude Files API file_id for referencing uploaded files in chat';
