-- reverse: modify "places" table
ALTER TABLE "places" DROP CONSTRAINT "places_partners_positioned_places", DROP COLUMN "position_by", DROP COLUMN "position_rejected", DROP COLUMN "position_source", DROP COLUMN "lng", DROP COLUMN "lat";
