import pool from "../config/postgres";
import { randomUUID } from "node:crypto";
import { logger } from "../config/pino";

// Call PostgreSQL to insert a user preference, if present on the database it updates the record
export const insertUserPreferences = async (titles: any, location: any, radius:any, userId: any) => {
    try {
      const client = await pool.connect();
      await client.query(
        `INSERT INTO user_preferences 
        (id, prefered_titles, location, radius, user_id) VALUES 
        ($1, $2, $3, $4, $5) ON CONFLICT (user_id) 
        DO UPDATE SET 
        prefered_titles = $2, 
        location=$3,
        radius=$4;`, 
        [randomUUID(), `(${titles.join('|')})`, `%${location}%`, radius, userId]
      );
        client.release();
    } catch (err: any) {
        logger.error(err);
        throw new Error(err);
    }
}

// Call PostgreSQL get_user_matches function to retrieve all the job matches for a specific user
export const getUserJobMatches = async (limit: Number, offset: Number, userId: any) => {
    let queryResult: any = null
    try {
        const client = await pool.connect();
        const result = await client.query(`SELECT * FROM get_user_matches($1, $2, $3);`, [userId, limit, offset]);
        queryResult = result
        client.release();
    } catch (err: any) {
        logger.error(err);
        throw new Error(err);
    }
    return queryResult;
}