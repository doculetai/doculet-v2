-- Extend branding_config table with email, PDF, and error page branding
-- Migration: 20260105000024_extend_branding_config

ALTER TABLE doculet_v2.branding_config
ADD COLUMN IF NOT EXISTS email_branding JSONB NOT NULL DEFAULT '{
  "headerLogo": {"path": "/logo.svg", "width": 120, "height": 40},
  "footerLogo": {"path": "/logo.svg", "width": 100, "height": 33},
  "primaryColor": "#053195",
  "buttonColor": "#053195",
  "buttonTextColor": "#FFFFFF",
  "fontFamily": "Inter, sans-serif",
  "fontSize": "16px"
}'::jsonb,
ADD COLUMN IF NOT EXISTS pdf_branding JSONB NOT NULL DEFAULT '{
  "header": {"enabled": true, "logo": {"path": "/logo.svg", "width": 80, "height": 26}},
  "footer": {"enabled": true, "text": "Doculet - Document Verification Platform"},
  "watermark": {"enabled": false, "text": "DOCULET", "opacity": 0.1},
  "primaryColor": "#053195",
  "secondaryColor": "#6B7280",
  "fontFamily": "Inter"
}'::jsonb,
ADD COLUMN IF NOT EXISTS error_page_branding JSONB NOT NULL DEFAULT '{
  "logo": {"path": "/logo.svg", "width": 120, "height": 40, "altText": "Doculet", "variant": "default"},
  "primaryColor": "#053195",
  "secondaryColor": "#6B7280"
}'::jsonb;

-- Update existing row if it exists
UPDATE doculet_v2.branding_config
SET
  email_branding = COALESCE(email_branding, '{
    "headerLogo": {"path": "/logo.svg", "width": 120, "height": 40},
    "footerLogo": {"path": "/logo.svg", "width": 100, "height": 33},
    "primaryColor": "#053195",
    "buttonColor": "#053195",
    "buttonTextColor": "#FFFFFF",
    "fontFamily": "Inter, sans-serif",
    "fontSize": "16px"
  }'::jsonb),
  pdf_branding = COALESCE(pdf_branding, '{
    "header": {"enabled": true, "logo": {"path": "/logo.svg", "width": 80, "height": 26}},
    "footer": {"enabled": true, "text": "Doculet - Document Verification Platform"},
    "watermark": {"enabled": false, "text": "DOCULET", "opacity": 0.1},
    "primaryColor": "#053195",
    "secondaryColor": "#6B7280",
    "fontFamily": "Inter"
  }'::jsonb),
  error_page_branding = COALESCE(error_page_branding, '{
    "logo": {"path": "/logo.svg", "width": 120, "height": 40, "altText": "Doculet", "variant": "default"},
    "primaryColor": "#053195",
    "secondaryColor": "#6B7280"
  }'::jsonb)
WHERE id IS NOT NULL;

