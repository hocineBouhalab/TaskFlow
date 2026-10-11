import { Queue } from "bullmq";
import { redisQueueConnection } from "../lib/queue";

export const testQueue = new Queue("test", {
  connection: redisQueueConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export const addTestJob = async (
  type: string,
  data: { name: string; email: string },
) => {
  await testQueue.add(type, data);
};
