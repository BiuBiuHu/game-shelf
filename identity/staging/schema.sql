-- Only initialize an empty, dedicated identity staging database after approval.
-- The operator must separately pin the reviewed origin and deployment epoch in pilot_guard.
CREATE TABLE pilot_guard (id INTEGER PRIMARY KEY CHECK(id=1), origin TEXT NOT NULL, epoch TEXT NOT NULL);
CREATE TABLE pilot_quota (bucket INTEGER PRIMARY KEY, used INTEGER NOT NULL);
CREATE TABLE pilot_sessions (
  browser TEXT PRIMARY KEY, provider TEXT NOT NULL CHECK(provider IN ('google','github')),
  hash TEXT UNIQUE, verifier TEXT, nonce TEXT, player TEXT, expires INTEGER NOT NULL
);
CREATE INDEX pilot_expiry ON pilot_sessions(expires);
