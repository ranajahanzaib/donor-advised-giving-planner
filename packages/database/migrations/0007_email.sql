ALTER TABLE notifications ADD COLUMN email_status TEXT NOT NULL DEFAULT 'off';
ALTER TABLE notifications ADD COLUMN email_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notifications ADD COLUMN email_first_attempt TEXT;
CREATE INDEX notifications_email ON notifications(email_status,email_attempts);
