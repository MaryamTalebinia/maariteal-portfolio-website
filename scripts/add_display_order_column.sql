-- Add display_order column to existing posts table
ALTER TABLE posts 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Update existing posts to have sequential display_order based on id
UPDATE posts 
SET display_order = id 
WHERE display_order = 0 OR display_order IS NULL;

-- Create index on display_order for better query performance
CREATE INDEX IF NOT EXISTS idx_posts_display_order ON posts(display_order);
