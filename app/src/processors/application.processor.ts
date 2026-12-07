import { logger } from "../config/pino";
import { willFail } from "../utils/app.utils";

const DELAY = 200;

export async function runApplication(job: any) {
    await new Promise(resolve => setTimeout(resolve, DELAY));
    
    if (willFail()) {
        logger.error(`❌ Failure for job ${job.id} for user ${job.data.user}`);
        throw new Error(`❌ Failure for job ${job.id} for user ${job.data.user}`);
    }

    
    logger.info(`✅ Application ${job.id} for user ${job.data.user} simulated successfully"`);
    return { success: true };
}