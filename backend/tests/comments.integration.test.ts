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
let taskId: string;
const emails: string[] = [];

describe("Comment API", () => {
  beforeAll(async () => {
    team = await createTestTeam();
    emails.push(team.admin.email, team.manager.email, team.member.email, team.outsider.email);
    const projectId = await createTestProject(team);
    taskId = await createTestTask(team, projectId);
  });

  afterAll(async () => {
    if (!team) return;
    await closeIntegrationResources(emails, team.workspaceId);
  });

  it("creates, lists, and deletes comments on a task", async () => {
    const createResponse = await request(app)
      .post("/api/v1/comments/create")
      .set("Cookie", team.member.cookies)
      .send({ taskId, content: "Integration test comment" });
    expect(createResponse.status).toBe(201);
    const commentId = createResponse.body.data.comment.id as string;

    const listResponse = await request(app)
      .get(`/api/v1/comments/task/${taskId}`)
      .set("Cookie", team.manager.cookies);
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.comments).toHaveLength(1);

    const outsiderDeleteResponse = await request(app)
      .delete(`/api/v1/comments/${commentId}`)
      .set("Cookie", team.outsider.cookies);
    expect(outsiderDeleteResponse.status).toBe(403);

    const deleteResponse = await request(app)
      .delete(`/api/v1/comments/${commentId}`)
      .set("Cookie", team.member.cookies);
    expect(deleteResponse.status).toBe(200);
    expect(await prisma.comment.findUnique({ where: { id: commentId } })).toBeNull();
  });
});
