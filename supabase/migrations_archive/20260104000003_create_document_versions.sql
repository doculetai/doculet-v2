-- Document versions table
-- Tracks all versions of uploaded documents

CREATE TABLE IF NOT EXISTS document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,

  -- Version info
  version_number INTEGER NOT NULL,
  is_current_version BOOLEAN NOT NULL DEFAULT false,

  -- File details
  file_name TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
  mime_type TEXT NOT NULL,
  file_hash TEXT NOT NULL, -- SHA-256 hash with algo prefix (sha256:...)
  storage_key TEXT NOT NULL, -- S3/Storage path

  -- Version metadata
  reason TEXT CHECK (reason IN ('initial_upload', 'update', 'correction', 'quality_improvement', 'resubmission')),
  notes TEXT,

  -- Upload info
  uploaded_by UUID NOT NULL REFERENCES profiles(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_document_versions_document_id ON document_versions(document_id);
CREATE INDEX idx_document_versions_current ON document_versions(document_id, is_current_version) WHERE is_current_version = true;
CREATE INDEX idx_document_versions_hash ON document_versions(file_hash);
CREATE UNIQUE INDEX idx_document_versions_unique_version ON document_versions(document_id, version_number);

-- Add FK for current_version_id after table creation
ALTER TABLE documents
  ADD CONSTRAINT fk_documents_current_version
  FOREIGN KEY (current_version_id) REFERENCES document_versions(id);

COMMENT ON TABLE document_versions IS 'Version history for documents with file storage references';
