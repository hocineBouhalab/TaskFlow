import { z } from "zod";

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, "Title must be at least 3 characters long"),
    description: z
      .string()
      .min(3, "Description must be at least 3 characters long"),
    dueDate: z.string().optional().nullable(),
    priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
    status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
    projectId: z.string().uuid(),
    assigneeId: z.string().uuid().optional().nullable(),
  }),
});

export const updateTaskSchema = z.object({
  body: z.object({
    title: z
      .string()
      .min(3, "Title must be at least 3 characters long")
      .optional(),
    description: z
      .string()
      .min(3, "Description must be at least 3 characters long")
      .optional(),
    dueDate: z.string().optional().nullable(),
    priority: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
    status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
    assigneeId: z.string().uuid().optional().nullable(),
  }),
});
