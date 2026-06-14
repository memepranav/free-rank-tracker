import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const pool = new Pool({
  host:     process.env.PG_HOST     || "localhost",
  port:     Number(process.env.PG_PORT) || 5432,
  database: process.env.PG_DB       || "rank_tracker_ai",
  user:     process.env.PG_USER     || process.env.USER,
  password: process.env.PG_PASSWORD || undefined,
});

export const query = (text, params) => pool.query(text, params);
export default pool;
