CREATE TABLE deputies(
 id SERIAL PRIMARY KEY,
 callsign TEXT UNIQUE,
 name TEXT,
 rank TEXT,
 date TEXT,
 division TEXT,
 activity TEXT,
 loa TEXT
);

CREATE TABLE admins(
 id SERIAL PRIMARY KEY,
 username TEXT UNIQUE,
 password TEXT
);

CREATE TABLE promotions(
 id SERIAL PRIMARY KEY,
 deputy_id INTEGER,
 old_rank TEXT,
 new_rank TEXT,
 promoted_by TEXT,
 promotion_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs(
 id SERIAL PRIMARY KEY,
 action TEXT,
 admin_user TEXT,
 target_deputy INTEGER,
 details TEXT,
 log_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE deputy_notes(
 id SERIAL PRIMARY KEY,
 deputy_id INTEGER,
 note TEXT,
 created_by TEXT,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE disciplinary_logs(
 id SERIAL PRIMARY KEY,
 deputy_id INTEGER,
 report TEXT,
 action_taken TEXT,
 reported_by TEXT,
 report_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
