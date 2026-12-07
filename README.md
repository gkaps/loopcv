# Introduction
This document provides useful information related to Backend Developer assessment test that requires to build a service that ingests messy job postings, matches them to users, and queues application runs fairly.

# Modules and structure

## Worker

The worker module is the Python script that reads Job data from the provided "jobs.json" file into a Pandas Dataframe, validates those data using Pydantic models, skips and logs the invalid ones, reshapes the Dataframe to allow geolocation filtering, removes duplicates, removes noise from 'title' columns and extracts 'normalized_title' and 'seniority' columns and finally save job data into PostgreSQL database table jobs (note that longitude and latitude values are stores as a geography point using the geolocation functionalities of PostGIS).


## Postgres Database

The Postgres Database schema consists of two tables, "jobs" and "user_preferences" and one function called "get_user_matches. 
The detailed queries are available into 

### Jobs
The jobs table contains the job data preprocessed and ingested in the Worker module. 
It consists of the following columns:

- id (uuid that is the primary key of the table)
- normalized_title (text)
- seniority (text)
- title (text) 
- company (text)
- location (text) 
- city (text)
- country (text)
- job_geog (GEOGRAPHY(Point) which is a special type on PostGIS which works with geography data) 
- posted_at (text) 
- url (text)
- salary (text) 
- description (text)

### User_Preferences
Since the user preferences insertion (which is data filter) and user match retrieval (which is data retrieval) are done on seperate HTTP requests 
it is needed to store user_preferences into the database. This table consists of the following columns:

- id (uuid that should not be null)
- prefered_titles (text)
- location (text)
- radius (numeric)
- user_id (uuid that should be unique and not null)
    
The primary key of this table is a composite primary key that is formed by the combination of id and user_id columns. 
This is decided because every time a user with a specific id apply its preferences the user_preferences record should be updated and not creating a new record.

### Get_User_Matches function
This function is created to simplify the work on the Express JS application side since otherwise it would be needed to call PostgreSQL driver in Express JS three time to make three seperate SELECT queries in very small timeframe. This function accepts three arguments, <em> user_id</em>, <em>limit</em> and <em>offset</em> and returns a jobs table queries with the matches. 
First it queries the user_preferences table and save <em>prefered_titles</em>, <em>location</em> and <em>radius</em> columns on temporary variables. Next it gets geolocation data column <em>job_geog</em> from jobs table that matches with the location input. Finally it queries again jobs table to get the matches (paginated using <em>limit</em> and <em>offset</em> variables).


## Express JS application
The Express JS application constists of three endpoints:

- POST /users/:id/preferences that receives <em>userId</em> as query parameter with a payload that contains <em>titles</em>, <em>location</em> and <em>radius</em> and save those into the database
- GET /users/:id/matches?page=&limit= that receives <em>userId</em> as query parameter with <em>page</em> and <em>limit</em> as query parameters return all list of jobs matching the preferences, paginated
- POST /users/:id/apply-runs that receives <em>userId</em> as query parameter with payload the job matches table from the previous endpointa and enqueues the user's current matches for "application"

There is also Swagger documentation for the endpoints in the "/docs" path.

Inside the application a Redis cache is also used since it is needed for BullMQ Queues that are used on the last endpoint.

## Queues
Regarding the Queuing mechanism the jobs are inserted into the queue in the <em>apply-runs</em> endpoint. In order to have Fair Queuing the priorities on the jobs change according on how many records are on the apply runs. More specifically, the priority "penalty" (bigger number less priority) goes like this (base priority equals to 1):

- Number of applications > 500 : base priority + 20
- Number of applications > 250 and <= 500 : base priority + 10
- Number of applications > 100 and <= 250 : base priority + 5
- Number of applications > 50 and <= 100 : base priority + 2

In this way application runs with many applications are not blocking the ones with few applications.

# How to run the modules

Before triggering the whole application it is needed for the golang migrate tool to be installed. It is installed by running the commands:

- Windows (Scoop): scoop install migrate

- MacOS: brew install golang-migrate

- Linux: curl -L https://github.com/golang-migrate/migrate/releases/download/v4.16.2/migrate.linux-amd64.tar.gz | tar xvz mv migrate.linux-amd64 /usr/local/bin migrate

The <em>docker compose up</em> command triggers all the modules as docker services (worker, database, migrations, redis and web application). Note: In order to generate uuid for the user a random generated UUID can be created on this site https://www.uuidgenerator.net/

# What I could improve

Some improvement on the structure of the web app application (Express JS) could be possible (like using routes or separating the codebase more efficiently) and also making some more tests. I could also make a more efficient database design (e.g. seperating users and preferences and puting a foreign key relation of user inside preferences table)

# AI Prompts
- Simulate bullmq queue with 200 ms delay and 10% random failure (Queue - testing)
- Enforce 10% random failure on bullmq queue javascript (Queues - testing)
- Explain seed random calculation (Queues - testing)
- Query to insert geography point postgis with longitude latitude with python execute_values with templates (Radius location filter)
- PostGIS insert point from longitute lattitude template (Radius location filter)