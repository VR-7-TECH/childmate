CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS accounts (
 id text PRIMARY KEY, name text NOT NULL, username text NOT NULL UNIQUE, role text NOT NULL CHECK(role IN ('admin','staff','parent')),
 password text, invite text UNIQUE, deadline timestamptz, active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS sessions (
 token text PRIMARY KEY, owner text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 born timestamptz NOT NULL DEFAULT now(), touched timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS students (id text PRIMARY KEY, name text NOT NULL, course text NOT NULL, active boolean NOT NULL);
CREATE TABLE IF NOT EXISTS guardians (owner text REFERENCES accounts(id) ON DELETE CASCADE, student text REFERENCES students(id), PRIMARY KEY(owner,student));
CREATE TABLE IF NOT EXISTS leads (
 id text PRIMARY KEY, name text NOT NULL, phone text NOT NULL, course text NOT NULL, topic text NOT NULL,
 preferred text NOT NULL, stage text NOT NULL, note text NOT NULL, next text NOT NULL, created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS attendance (student text REFERENCES students(id),date text NOT NULL,status text NOT NULL CHECK(status IN ('Present','Absent')), PRIMARY KEY(student,date));
CREATE TABLE IF NOT EXISTS fees (
 id text PRIMARY KEY,student text NOT NULL REFERENCES students(id), date text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('Charge','Payment')), paise integer NOT NULL CHECK(paise>0), note text NOT NULL, created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS messages (
 id text PRIMARY KEY, student text REFERENCES students(id), body text NOT NULL, sender text NOT NULL REFERENCES accounts(id), created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notices (id text PRIMARY KEY,title text NOT NULL,body text NOT NULL,course text NOT NULL,date text NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS visits (id bigserial PRIMARY KEY,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS audit (id bigserial PRIMARY KEY, actor text NOT NULL, action text NOT NULL, target text,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS retries (owner text, key text, created timestamptz DEFAULT now(), PRIMARY KEY(owner,key));
CREATE TABLE IF NOT EXISTS subscriptions (id text PRIMARY KEY, owner text REFERENCES accounts(id), sub jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS alert_state (id integer PRIMARY KEY, value jsonb NOT NULL);
INSERT INTO alert_state(id,value) VALUES(1,'{}'::jsonb) ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS messages_by_student ON messages(student, created);
CREATE INDEX IF NOT EXISTS fees_by_student ON fees(student,date);
CREATE INDEX IF NOT EXISTS visits_by_time ON visits(created);
CREATE INDEX IF NOT EXISTS session_owner ON sessions(owner);
