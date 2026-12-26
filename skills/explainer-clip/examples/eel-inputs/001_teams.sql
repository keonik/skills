CREATE TABLE teams (
  id serial PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE members (
  id serial PRIMARY KEY,
  team_id int NOT NULL REFERENCES teams,
  email text UNIQUE
);
ALTER TABLE members
  ADD COLUMN joined_at timestamptz;
