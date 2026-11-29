-- v482 About, Trust, Editorial & Statutory Compliance Desk (strictly additive — zero Bucket A mutations)

CREATE TABLE IF NOT EXISTS grievance_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'editorial', 'dpdp-grievance', 'it-rules-takedown', 'partnership')),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  details TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '',
  dpdp_consent INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'acknowledged' CHECK (status IN ('acknowledged', 'in-review', 'resolved', 'closed')),
  admin_response TEXT NOT NULL DEFAULT '',
  acknowledged_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_grievance_tickets_status ON grievance_tickets(status, created_at);
CREATE INDEX IF NOT EXISTS idx_grievance_tickets_cat ON grievance_tickets(category, status);
CREATE INDEX IF NOT EXISTS idx_grievance_tickets_code ON grievance_tickets(ticket_code);
