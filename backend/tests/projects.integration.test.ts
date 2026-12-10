import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import { prisma } from "../src/lib/prisma";
import {
  closeIntegrationResources,
  createTestProject,
  createTestTask,
  createTestTeam,
  TestTeam,
} from "./helpers/integration-fixtures";

let team!: TestTeam;
let projectId: string;
let taskId: string;
const emails: string[] = [];

describe("Project API", () => {
  beforeAll(async () => {
    team = await createTestTeam();
    emails.push(team.admin.email, team.manager.email, team.member.email, team.outsider.email);
    projectId = await createTestProject(team);
    taskId = await createTestTask(team, projectId);

    const commentResponse = await request(app)
      .post("/api/v1/comments/create")
      .set("Cookie", team.member.cookies)
      .send({ taskId, content: "Comment removed with its project" });
    if (commentResponse.status !== 201) {
      throw new Error(`Failed to create project deletion fixture: ${commentResponse.status}`);
    }
  });

  afterAll(async () => {
    if (!team) return;
    await closeIntegrationResources(emails, team.workspaceId);
  });

  it("restricts project creation and deletion to workspace admins", async () => {
    const createResponse = await request(app)
      .post("/api/v1/projects/create")
      .set("Cookie", team.member.cookies)
      .send({
        name: "Unauthorized Project",
        description: "Should be rejected",
        workspaceId: team.workspaceId,
      });
    expect(createResponse.status).toBe(401);

    const deleteResponse = await request(app)
      .delete(`/api/v1/projects/delete/${projectId}`)
      .set("Cookie", team.manager.cookies);
    expect(deleteResponse.status).toBe(401);
  });

  it("lists projects for a member and cascades deletion of its tasks and comments", async () => {
    const projectsResponse = await request(app)
      .get("/api/v1/projects/me")
      .set("Cookie", team.member.cookies);
    expect(projectsResponse.status).toBe(200);
    expect(projectsResponse.body.data.some((project: { id: string }) => project.id === projectId)).toBe(true);

    const deleteResponse = await request(app)
      .delete(`/api/v1/projects/delete/${projectId}`)
      .set("Cookie", team.admin.cookies);
    expect(deleteResponse.status).toBe(204);

    expect(await prisma.project.findUnique({ where: { id: projectId } })).toBeNull();
    expect(await prisma.task.findUnique({ where: { id: taskId } })).toBeNull();
    expect(await prisma.comment.count({ where: { taskId } })).toBe(0);
  });
});
