CREATE TABLE content (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE requests (id TEXT PRIMARY KEY, created TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, program TEXT NOT NULL, status TEXT NOT NULL);
