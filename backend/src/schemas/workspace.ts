import z from "zod";

export const createWorkspaceSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(3, "Workspace name must be at least 3 characters long")
      .max(100, "Workspace name must be at most 100 characters long"),
    description: z
      .string()
      .min(3, "Description must be at least 3 characters long")
      .max(1000, "Description must be at most 1000 characters long")
      .optional(),
  }),
});

export const addMemberSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email"),
    role: z
      .enum(["WORKSPACE_ADMIN", "PROJECT_MANAGER", "MEMBER"])
      .optional(),
  }),
});

export const updateMemberRoleSchema = z.object({
  body: z.object({
    role: z.enum(["WORKSPACE_ADMIN", "PROJECT_MANAGER", "MEMBER"]),
  }),
});
