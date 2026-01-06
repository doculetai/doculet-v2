-- Document extracted data table
-- AI-extracted information from documents

CREATE TABLE IF NOT EXISTS document_extracted_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_id UUID NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,

  -- Extraction metadata
  extraction_method TEXT NOT NULL DEFAULT 'ai',
  ai_model TEXT,
  confidence DECIMAL(5,4) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  confidence_level TEXT NOT NULL CHECK (confidence_level IN ('very_high', 'high', 'medium', 'low', 'very_low')),

  -- Extracted fields (flexible JSONB storage)
  fields JSONB NOT NULL DEFAULT '{}',

  -- Financial amounts (common extraction)
  primary_amount_kobo BIGINT,
  primary_currency TEXT,

  -- Issues detected
  detected_issues JSONB DEFAULT '[]',
  has_high_severity_issues BOOLEAN DEFAULT false,

  -- AI analysis metadata
  raw_response JSONB,
  processing_time_ms INTEGER,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE UNIQUE INDEX idx_extracted_data_document ON document_extracted_data(document_id);
CREATE INDEX idx_extracted_data_version ON document_extracted_data(version_id);
CREATE INDEX idx_extracted_data_confidence ON document_extracted_data(confidence_level);

COMMENT ON TABLE document_extracted_data IS 'AI-extracted data from documents with confidence scores';
