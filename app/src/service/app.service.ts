import pool from "../config/postgres";
import { randomUUID } from "node:crypto";
import { logger } from "../config/pino";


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
    } catch (err) {
        logger.error(err);
    }
}


export const getUserJobMatches = async (limit: Number, offset: Number, userId: any) => {
    let queryResult: any = null
    try {
        const client = await pool.connect();
        const result = await client.query(`SELECT * FROM get_user_matches($1, $2, $3);`, [userId, limit, offset]);
        queryResult = result
        client.release();
    } catch (err) {
        logger.error(err);
    }
    return queryResult;
}