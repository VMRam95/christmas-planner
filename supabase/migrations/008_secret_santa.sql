-- Secret Santa draw. Only the server (service_role) reads or writes these rows; the API returns
-- each member only their own recipient, and nobody (the administrator included) the full result.
CREATE TABLE christmas_planner.secret_santa_draws (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL UNIQUE CHECK (year BETWEEN 2020 AND 2100),
  budget text CHECK (char_length(budget) <= 80),
  exchange_date date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'drawn')),
  drawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE christmas_planner.secret_santa_participants (
  draw_id uuid NOT NULL REFERENCES christmas_planner.secret_santa_draws(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  PRIMARY KEY (draw_id, user_id)
);

-- Pairs that must not give to each other; stored in both directions.
CREATE TABLE christmas_planner.secret_santa_exclusions (
  draw_id uuid NOT NULL REFERENCES christmas_planner.secret_santa_draws(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  PRIMARY KEY (draw_id, giver_id, receiver_id),
  CHECK (giver_id <> receiver_id)
);

CREATE TABLE christmas_planner.secret_santa_assignments (
  draw_id uuid NOT NULL REFERENCES christmas_planner.secret_santa_draws(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  PRIMARY KEY (draw_id, giver_id),
  UNIQUE (draw_id, receiver_id),
  CHECK (giver_id <> receiver_id)
);

ALTER TABLE christmas_planner.secret_santa_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE christmas_planner.secret_santa_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE christmas_planner.secret_santa_exclusions ENABLE ROW LEVEL SECURITY;
ALTER TABLE christmas_planner.secret_santa_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON christmas_planner.secret_santa_draws, christmas_planner.secret_santa_participants,
  christmas_planner.secret_santa_exclusions, christmas_planner.secret_santa_assignments FROM PUBLIC, anon, authenticated;
GRANT ALL ON christmas_planner.secret_santa_draws, christmas_planner.secret_santa_participants,
  christmas_planner.secret_santa_exclusions, christmas_planner.secret_santa_assignments TO service_role;

-- Replaces the configuration of a draft draw in one transaction.
CREATE FUNCTION christmas_planner.save_secret_santa_config(draw_id uuid, participant_ids uuid[], exclusion_givers uuid[], exclusion_receivers uuid[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF (SELECT status FROM christmas_planner.secret_santa_draws d WHERE d.id = save_secret_santa_config.draw_id FOR UPDATE) IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'draw_not_editable';
  END IF;
  DELETE FROM christmas_planner.secret_santa_participants p WHERE p.draw_id = save_secret_santa_config.draw_id;
  DELETE FROM christmas_planner.secret_santa_exclusions e WHERE e.draw_id = save_secret_santa_config.draw_id;
  INSERT INTO christmas_planner.secret_santa_participants (draw_id, user_id)
    SELECT save_secret_santa_config.draw_id, u FROM unnest(participant_ids) AS u;
  INSERT INTO christmas_planner.secret_santa_exclusions (draw_id, giver_id, receiver_id)
    SELECT save_secret_santa_config.draw_id, g, r FROM unnest(exclusion_givers, exclusion_receivers) AS x(g, r);
  UPDATE christmas_planner.secret_santa_draws d SET updated_at = now() WHERE d.id = save_secret_santa_config.draw_id;
END;
$$;

-- Stores a complete draw result and marks the draw as done, or fails without partial rows.
CREATE FUNCTION christmas_planner.save_secret_santa_result(draw_id uuid, giver_ids uuid[], receiver_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF (SELECT status FROM christmas_planner.secret_santa_draws d WHERE d.id = save_secret_santa_result.draw_id FOR UPDATE) IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'draw_not_editable';
  END IF;
  INSERT INTO christmas_planner.secret_santa_assignments (draw_id, giver_id, receiver_id)
    SELECT save_secret_santa_result.draw_id, g, r FROM unnest(giver_ids, receiver_ids) AS x(g, r);
  UPDATE christmas_planner.secret_santa_draws d SET status = 'drawn', drawn_at = now(), updated_at = now()
    WHERE d.id = save_secret_santa_result.draw_id;
END;
$$;

-- Returns a drawn event to draft and forgets its result.
CREATE FUNCTION christmas_planner.reset_secret_santa_draw(draw_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  DELETE FROM christmas_planner.secret_santa_assignments a WHERE a.draw_id = reset_secret_santa_draw.draw_id;
  UPDATE christmas_planner.secret_santa_draws d SET status = 'draft', drawn_at = NULL, updated_at = now()
    WHERE d.id = reset_secret_santa_draw.draw_id;
END;
$$;

REVOKE ALL ON FUNCTION christmas_planner.save_secret_santa_config(uuid, uuid[], uuid[], uuid[]),
  christmas_planner.save_secret_santa_result(uuid, uuid[], uuid[]),
  christmas_planner.reset_secret_santa_draw(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION christmas_planner.save_secret_santa_config(uuid, uuid[], uuid[], uuid[]),
  christmas_planner.save_secret_santa_result(uuid, uuid[], uuid[]),
  christmas_planner.reset_secret_santa_draw(uuid) TO service_role;
