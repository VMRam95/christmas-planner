-- One row per announced release: the first signed-in request after a production deploy claims it
-- and notifies every member once (bell + push). Only the server (service_role) uses it.
CREATE TABLE christmas_planner.release_notices (
  id text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE christmas_planner.release_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON christmas_planner.release_notices FROM PUBLIC, anon, authenticated;
GRANT ALL ON christmas_planner.release_notices TO service_role;
