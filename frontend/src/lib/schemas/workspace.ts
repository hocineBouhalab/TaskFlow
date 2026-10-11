import z from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .min(3, "Workspace name must be at least 3 characters long")
    .max(100, "Workspace name must be at most 100 characters long"),
  description: z
    .string()
    .min(3, "Description must be at least 3 characters long")
    .max(1000, "Description must be at most 1000 characters long")
    .optional(),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
