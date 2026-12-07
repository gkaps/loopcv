CREATE OR REPLACE LANGUAGE plpgsql;
CREATE OR REPLACE FUNCTION get_user_matches(_uid UUID, _limit INT, _offset INT)
RETURNS TABLE 
   (
      id uuid,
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
LANGUAGE plpgsql

AS $BODY$
DECLARE
  user_prefered_titles text;  
  user_prefered_location text;
  user_prefered_radius numeric;
  location_geog GEOGRAPHY(Point); 
begin
   select into user_prefered_titles, user_prefered_location, user_prefered_radius 
   user_preferences.prefered_titles, user_preferences.location, user_preferences.radius 
   from user_preferences where user_preferences.user_id = _uid;

   select into location_geog jobs.job_geog from jobs where jobs.location like user_prefered_location LIMIT 1;

   return query 
      SELECT 
      jobs.id, jobs.normalized_title, jobs.seniority, jobs.title, 
      jobs.company, jobs.location, jobs.city, jobs.country, jobs.job_geog,
      jobs.posted_at, jobs.url, jobs.salary, jobs.description
      FROM jobs 
      WHERE jobs.normalized_title ~* user_prefered_titles and ST_DWithin(jobs.job_geog, location_geog, user_prefered_radius)
      LIMIT _limit OFFSET _offset;
      -- where jobs.normalized_title like any (user_prefered_titles) and jobs.location like user_prefered_location
end;
$BODY$;