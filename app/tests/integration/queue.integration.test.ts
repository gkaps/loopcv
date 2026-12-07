import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {runApplication} from '../../src/processors/application.processor'

const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

describe('application run queue', () => {
  let name: string;
  let queue: Queue;
  let events: QueueEvents;
  let worker: Worker | undefined;

  beforeEach(async () => {
    name = 'application-' + randomUUID();
    queue = new Queue(name, { connection });
    events = new QueueEvents(name, { connection });
    await events.waitUntilReady();
  });

  afterEach(async () => {
    await worker?.close();
    await events.close();
    await queue.obliterate({ force: true });
    await queue.close();
  });

  afterAll(async () => {
    await connection.quit();
  });

  it('processes a job and returns the handler result', async () => {
    worker = new Worker(name, (job) => runApplication(job), { connection });

    const job = await queue.add('send', { id: 1, data: {location: 'Thessaloniki', title: 'Frontend Engineer'}, user: crypto.randomUUID() });

    await expect(job.waitUntilFinished(events)).resolves.toEqual({ success: true });
  });

  it('retries a transient failure and then succeeds', async () => {
    let calls = 0;
    worker = new Worker(name, async () => {
        calls += 1;
        if (calls === 1) throw new Error('temporary');
           return 'ok';
        },{ connection },
    );

    const job = await queue.add('flaky', {}, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 50 },
    });

    await expect(job.waitUntilFinished(events)).resolves.toBe('ok');
    expect(calls).toBe(2);
    });

  it('marks the job as failed after the last attempt', async () => {
    worker = new Worker(
        name,
        async () => {
        throw new Error('always fails');
        },
        { connection },
    );

    const job = await queue.add('doomed', {}, {
        attempts: 2,
        backoff: { type: 'fixed', delay: 50 },
    });

    await expect(job.waitUntilFinished(events)).rejects.toThrow('always fails');
    expect(await job.getState()).toBe('failed');
  });
});