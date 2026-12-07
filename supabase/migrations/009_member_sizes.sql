-- Clothing and shoe sizes every member fills in so givers can choose the right size.
-- Nullable so existing members keep working; the app asks for them until all three are set.
ALTER TABLE christmas_planner.users
  ADD COLUMN shoe_size text CHECK (length(btrim(shoe_size)) BETWEEN 1 AND 20),
  ADD COLUMN top_size text CHECK (length(btrim(top_size)) BETWEEN 1 AND 20),
  ADD COLUMN bottom_size text CHECK (length(btrim(bottom_size)) BETWEEN 1 AND 20);
