import z from "zod";

export const createCommentSchema = z.object({
  body: z.object({
    taskId: z.string().uuid(),
    content: z.string().min(1, "Comment cannot be empty"),
    userId: z.string().uuid().optional(),
  }),
});
