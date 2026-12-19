-- A notice board: every record is signed by the member who made it, so browsers don't have to trust this database.
CREATE TABLE groups (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE members (
  grp TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, key TEXT NOT NULL, proof TEXT NOT NULL, demo INTEGER NOT NULL, sig TEXT NOT NULL,
  PRIMARY KEY (grp, id)
);
CREATE TABLE polls (id TEXT PRIMARY KEY, grp TEXT NOT NULL, def TEXT NOT NULL, creator TEXT NOT NULL, ends INTEGER NOT NULL, closed INTEGER NOT NULL DEFAULT 0);
CREATE INDEX polls_grp ON polls (grp);
CREATE TABLE ballots (poll TEXT NOT NULL, member TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (poll, member));
CREATE TABLE parts (poll TEXT NOT NULL, member TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (poll, member));
