import { Worker } from "bullmq";
import { logger } from "../config/pino";
import connection from "../config/redis";
import { runApplication } from "../processors/application.processor";

// Worker to process jobs
const worker: any = new Worker(
  "application-runs",
  async (job: any) => runApplication(job), { connection, concurrency: 5 }
);

worker.on('completed', (job: any) => {
    logger.info(`🎉 Job completed with id ${job?.id}`);
});

worker.on('failed', (job: any, err: any) => {
    logger.error(`❌ Job failed with id ${job?.id} and error: ${err.message}`);
});
