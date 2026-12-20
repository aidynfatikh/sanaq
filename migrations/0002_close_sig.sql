-- The creator's signature on closing a vote early, so key holders don't take the server's word for it.
ALTER TABLE polls ADD COLUMN close_sig TEXT;
