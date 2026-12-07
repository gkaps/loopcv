import json
import logging
import pandas as pd
import numpy as np
import re
import time
import psycopg2
from psycopg2.extras import execute_values
from pydantic import BaseModel, ValidationError, model_validator
from typing import Optional
from JobRecord import JobRecord

logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)


with open("jobs.json") as json_file:
    json_data = json.load(json_file)

def validate_records(records):
    valid, invalid = [], []
    for i, record in enumerate(records):
        try:
            validated = JobRecord(**record)
            valid.append(validated.model_dump())
        except ValidationError as e:
            invalid.append({"row": i, "data": record, "errors": e.errors()})
            logger.info(f"Broken record in row {i} with value: {record} and errors: {e.errors()}")
    return valid, invalid


jobs_df = pd.json_normalize(json_data, max_level=1)
jobs_df.rename(columns={'location.city': 'city', 'location.country': 'country', 'location.lat': 'lat', 'location.lon': 'lon'}, inplace=True)
valid, invalid = validate_records(jobs_df.replace({np.nan: None}).to_dict("records"))
valid_jobs_df = pd.DataFrame(data=valid)


valid_jobs_df["location"] = valid_jobs_df["location"].fillna(valid_jobs_df["city"])
valid_job_location_df = valid_jobs_df[['city', 'country', 'lat', 'lon']]
location_dict = valid_job_location_df[valid_job_location_df.city.notnull()].drop_duplicates().set_index("city").to_dict(orient="index")
city_set = set(location_dict.keys())
for city in city_set:
    valid_jobs_df['city'] = valid_jobs_df['city'].mask(valid_jobs_df["location"].str.contains(city)).fillna(city)
    valid_jobs_df['country'] = valid_jobs_df['country'].mask(valid_jobs_df["location"].str.contains(city)).fillna(location_dict[city]['country'])
    valid_jobs_df['lat'] = valid_jobs_df['lat'].mask(valid_jobs_df["location"].str.contains(city)).fillna(location_dict[city]['lat'])
    valid_jobs_df['lon'] = valid_jobs_df['lon'].mask(valid_jobs_df["location"].str.contains(city)).fillna(location_dict[city]['lon'])


valid_jobs_df = valid_jobs_df.drop_duplicates(subset=['title', 'company', 'posted_at'], keep='first')

# Section that normalizes title and extracts seniority field
seniority_col = []
normalized_title_col = []
for title in valid_jobs_df['title']:
    temp = None
    if any(bool(re.match(s, title, re.I)) for s in ['junior', 'jr', 'jr.']):
        temp = title.removeprefix(re.findall("(jr|jr.|Junior)",title, re.I)[0]).strip()
        seniority_col.append('Junior')
    elif any(bool(re.match(s, title, re.I)) for s in ['mid level', 'mid-level']):
        temp = title.removeprefix(re.findall("(mid level|mid-level)",title, re.I)[0]).strip()
        seniority_col.append('Mid-Level')
    elif any(bool(re.match(s, title, re.I)) for s in ['senior', 'sr', 'sr.']):
        temp = title.removeprefix(re.findall("(sr|sr.|Senior)",title, re.I)[0]).strip()
        seniority_col.append('Senior')
    elif any(bool(re.match(s, title, re.I)) for s in ['lead']):
        temp = title.removeprefix(re.findall('Lead', title, re.I)[0]).strip()
        seniority_col.append('Lead')
    elif any(bool(re.match(s, title, re.I)) for s in ['principal']):
        temp = title.removeprefix(re.findall('Principal', title, re.I)[0]).strip()
        seniority_col.append('Principal')
    else:
        temp = title
        seniority_col.append(np.nan)
    

    temp = re.sub('[.!|–-]+', ' ', temp).strip()
    temp = temp.split('  ')[0] if '  ' in temp else temp
    temp = temp.split('(')[0].strip() if '(' in temp else temp
    temp = temp.split('[')[0].strip() if '[' in temp else temp
    normalized_title_col.append(temp)

valid_jobs_df['seniority'] = seniority_col
valid_jobs_df['normalized_title'] = normalized_title_col

# Establish a connection to your PostgreSQL database
conn = psycopg2.connect(
    dbname='postgres',
    user='postgres',
    password='mysecretpassword',
    host='db',
    port='5432'
)

with conn.cursor() as c:
    logger.info("Start of the insertion of jobs into PostgresDB")
    execute_values(
        cur=c,
        sql="""
            INSERT INTO jobs
            (id , normalized_title , seniority , title, company , location , city , country , job_geog, posted_at , url , salary , description)
            VALUES %s ON CONFLICT (id) DO NOTHING
            """,
        argslist=valid_jobs_df.to_dict(orient="records"),
        template="""
            (
                %(id)s, %(normalized_title)s, %(seniority)s,
                %(title)s, %(company)s, %(location)s,
                %(city)s, %(country)s, ST_SetSRID(ST_MakePoint(%(lat)s, %(lon)s), 4326)::geography,
                %(posted_at)s,
                %(url)s, %(salary)s, %(description)s
            )
            """
    )
    conn.commit()
    logger.info("End of the insertion of jobs into PostgresDB")