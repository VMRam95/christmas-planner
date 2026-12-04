-- Installable app: per-device push subscriptions and onboarding state.
-- Only the server (service_role) reads or writes these rows, like the rest of the schema.
CREATE TABLE christmas_planner.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES christmas_planner.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE CHECK (endpoint LIKE 'https://%' AND length(endpoint) <= 2048),
  p256dh text NOT NULL CHECK (length(p256dh) <= 256),
  auth text NOT NULL CHECK (length(auth) <= 64),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_push_subscriptions_user_id ON christmas_planner.push_subscriptions(user_id);
ALTER TABLE christmas_planner.push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON christmas_planner.push_subscriptions FROM PUBLIC, anon, authenticated;
GRANT ALL ON christmas_planner.push_subscriptions TO service_role;

ALTER TABLE christmas_planner.user_preferences
  ADD COLUMN seen_release text,
  ADD COLUMN tour_completed_at timestamptz;

-- Product previews are fetched once and served from this private bucket afterwards.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('christmas-product-previews', 'christmas-product-previews', false, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'text/plain'])
ON CONFLICT (id) DO NOTHING;
