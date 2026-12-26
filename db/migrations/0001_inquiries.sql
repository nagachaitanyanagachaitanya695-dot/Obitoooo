-- Project inquiries sent through the website form.
CREATE TABLE inquiries (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_key uuid        NOT NULL UNIQUE, -- a repeated request is saved only once
  name        text        NOT NULL,
  email       text        NOT NULL,
  whatsapp    text        NOT NULL,
  service     text        NOT NULL,
  budget      text        NOT NULL,
  deadline    text        NOT NULL,
  package     text,
  description text        NOT NULL,
  status      text        NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'won', 'closed')),
  emailed     boolean     NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX inquiries_status_id ON inquiries (status, id DESC);
