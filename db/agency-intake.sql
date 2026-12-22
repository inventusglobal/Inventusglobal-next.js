-- Apply to the intended PostgreSQL database after a backup.
BEGIN;
CREATE TABLE IF NOT EXISTS agency_inquiries (
  id BIGSERIAL PRIMARY KEY,
  event_id UUID NOT NULL UNIQUE,
  fingerprint TEXT NOT NULL,
  payload JSONB NOT NULL,
  consent_version TEXT NOT NULL,
  consent_text TEXT NOT NULL,
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS agency_tasks (
  id BIGSERIAL PRIMARY KEY,
  inquiry_id BIGINT NOT NULL REFERENCES agency_inquiries(id),
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (inquiry_id, kind)
);
CREATE TABLE IF NOT EXISTS agency_outbox (
  id BIGSERIAL PRIMARY KEY,
  inquiry_id BIGINT NOT NULL REFERENCES agency_inquiries(id),
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (inquiry_id, kind)
);
COMMIT;
