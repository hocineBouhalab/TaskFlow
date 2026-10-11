import { Worker, Job } from "bullmq";
import { redisQueueConnection } from "../lib/queue";
import logger from "../lib/logger";

export const testWorker = new Worker(
  "test",
  async (job: Job) => {
    const name = job.data.name;
    const email = job.data.email;
    logger.info(
      {
        name,
        email,
        jobId: job.id,
      },
      "Test job processed successfully",
    );
  },
  { connection: redisQueueConnection, concurrency: 5 },
);

testWorker.on("failed", (job: Job | undefined, error: Error) => {
  logger.error(
    {
      jobId: job?.id,
      jobName: job?.name,
      jobData: job?.data,
      error,
    },
    "Test job failed",
  );
});
