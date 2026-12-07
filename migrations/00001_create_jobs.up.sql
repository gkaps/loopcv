CREATE TABLE jobs (
    id uuid NOT NULL PRIMARY KEY,
    normalized_title text,
    seniority text,
    title text,
    company text,
    location text,
    city text,
    country text,
    job_geog GEOGRAPHY(Point),
    posted_at text,
    url text,
    salary text,
    description text
)