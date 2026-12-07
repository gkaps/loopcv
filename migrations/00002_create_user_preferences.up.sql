CREATE TABLE user_preferences (
    id uuid NOT NULL,
    prefered_titles text,
    location text,
    radius numeric,
    user_id uuid NOT NULL UNIQUE,
    PRIMARY KEY (id, user_id)
);