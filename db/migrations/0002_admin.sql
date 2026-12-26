-- Admin-only data, kept apart from everything the public website touches.
CREATE SCHEMA admin;

CREATE TABLE admin.login_attempts (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source text        NOT NULL, -- keyed fingerprint of the IP address, not the address
  ok     boolean     NOT NULL,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_source_at ON admin.login_attempts (source, at DESC);

CREATE TABLE admin.audit_log (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action text        NOT NULL,
  detail text        NOT NULL DEFAULT '',
  at     timestamptz NOT NULL DEFAULT now()
);
