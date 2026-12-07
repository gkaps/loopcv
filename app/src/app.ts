import express, { Request, Response } from "express";
import dotenv from 'dotenv';
import queue from "./queue/app.queue";
import { logger } from "./config/pino";
import swaggerUI from 'swagger-ui-express';
import swaggerDocument from './swagger';
import "./worker/app.worker";
import { getUserJobMatches, insertUserPreferences } from "./service/app.service";


const app = express();

dotenv.config()
const HOST = process.env.HOST || 'localhost';
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve Swagger documentation
app.use('/docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));


/**
 * @swagger
 * /users/{id}/preferences:
 *   post:
 *     summary: Saves user's job preferences
 *     description: Saves user's job preferences by providing the prefered titles and location
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         type: string
 *         description: ID of the user
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titles:
 *                 type: string[]
 *                 description: Prefered job titles as a list of strings
 *               location:
 *                 type: string
 *                 description: Prefered location
 *               radius:
 *                 type: number
 *                 description: Prefered radius from the location (in km)
 *         
 *     responses:
 *       200:
 *         description: User's job preferences saved successfully
 *       400:
 *         description: Bad Request
 *       404:
 *         description: Not Found
 *       500:
 *         description: Internal Server Error
 */
app.post('/users/:id/preferences', async(req: Request, res: Response) => {
  const titles = req.body.titles;
  const location = req.body.location?.toString();
  const radius = Number(req.body.radius) * 1000;
  const userId = req.params.id?.toString();
  if (!Array.isArray(titles)) {
    res.sendStatus(400);
  }
  await insertUserPreferences(titles, location, radius, userId);
  logger.info(`Inserted user preferences with job titles: ${titles}, location: ${location} and radius`)
  res.sendStatus(200);  
});

/**
 * @swagger
 * /users/{id}/matches:
 *   get:
 *     summary: Get user's job matches according to preferences.
 *     description: Get user's job matches according to preferences paginated.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         type: string
 *         description: ID of the user
 *       - in: query
 *         name: page
 *         required: false
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: Object
 *     responses:
 *       200:
 *         description: User's job matches retrieved successfully as a list of Objects
 *       400:
 *         description: Bad Request
 *       404:
 *         description: Not Found
 *       500:
 *         description: Internal Server Error
 */
app.get('/users/:id/matches', async (req: Request, res: Response) => {
  // if (!Number.isInteger(req.query.page) || !Number.isInteger(req.query.limit)) {
  //   res.sendStatus(400)
  // }
  const page = req.query.page || 1;
  const limit = req.query.limit || 20; 
  const offset = (Number(page) - 1) * Number(limit);
  const userId = req.params.id
  
  const resp = await getUserJobMatches(Number(limit), offset, userId);
  res.send(resp? resp.rows : []);
});

/**
 * @swagger
 * /users/{id}/apply-runs:
 *   post:
 *     summary: Enqueue and simulate the user's current matches for "application".
 *     description: Provide user Id and user's current matches in order to simulate a queue that stores the user matches and apply to these job matches asyncronously.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         type: string
 *         description: ID of the user
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *              properties:
 *                titles:
 *                  type: string[]
 *                  description: Prefered job titles as a list of strings
 *                location:
 *                  type: string
 *                  description: Prefered location
 *                     
 *     responses:
 *       200:
 *         description: User's job matches have been successfully enqueued
 *       400:
 *         description: Bad Request
 *       404:
 *         description: Not Found
 *       500:
 *         description: Internal Server Error
 */
app.post('/users/:id/apply-runs', async(req: Request, res: Response) => {
  const applications = req.body;
  const userId = req.params.id;
  const jobsInTheQueue = await queue.getJobs(['active','delayed','prioritized','waiting','waiting-children'])
  const jobsStillInQueue = jobsInTheQueue.some((job: any) => job.data.user === userId)
  if (!jobsStillInQueue) {
    applications.forEach((app: any, index: any) => {
      let priority = 1;
      if (index > 500) {
        priority += 20;
      } else if (index > 250) {
        priority += 10; // Lower priority for heavy users
      } else if (index > 100) {
        priority += 5;
      } else if (index > 50) {
        priority += 2;
      }
      queue.add('application-runs', {application: app, user: userId},  {
        priority: priority,        
        attempts: 3,              
        backoff: { 
          type: 'exponential', 
          delay: 1000 
        },
        removeOnComplete: true,        
        removeOnFail: true,        
      });
    });
    logger.info(`Successfully enqueued ${applications.length} job applications for user: ${userId}`)  
  }  
  res.send(jobsStillInQueue ? `Jobs still in queue for user: ${userId}`:`Successfully enqueued job applications for user: ${userId}`);
});

app.listen(PORT, () => {
 logger.info(`✅ Server running at http://${HOST}:${PORT}`);
});
