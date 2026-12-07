import { Queue } from "bullmq";
import connection from "../config/redis";

// Queue with connection
const queue = new Queue('application-runs', { connection });

export default queue;
