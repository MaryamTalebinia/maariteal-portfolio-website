-- Add alt_text column to post_images table for SEO and accessibility
ALTER TABLE post_images 
ADD COLUMN IF NOT EXISTS alt_text TEXT;

-- Add helpful comment
COMMENT ON COLUMN post_images.alt_text IS 'Alternative text for image accessibility and SEO';
