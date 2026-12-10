import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import {
  closeIntegrationResources,
  createTestProject,
  createTestTask,
  createTestTeam,
  TestTeam,
} from "./helpers/integration-fixtures";

let team!: TestTeam;
let projectId: string;
const emails: string[] = [];

describe("Analytics API", () => {
  beforeAll(async () => {
    team = await createTestTeam();
    emails.push(team.admin.email, team.manager.email, team.member.email, team.outsider.email);
  });

  afterAll(async () => {
    if (!team) return;
    await closeIntegrationResources(emails, team.workspaceId);
  });

  it("returns empty, computed, and cached analytics and enforces membership", async () => {
    const emptyResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/analytics`)
      .set("Cookie", team.admin.cookies);
    expect(emptyResponse.status).toBe(200);
    expect(emptyResponse.body.data.overview.totalTasks).toBe(0);
    expect(emptyResponse.body.data.priorityBreakdown.URGENT).toBe(0);
    expect(emptyResponse.body.message).toBeUndefined();

    projectId = await createTestProject(team);
    const taskId = await createTestTask(team, projectId);

    const computedResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/analytics`)
      .set("Cookie", team.admin.cookies);
    expect(computedResponse.status).toBe(200);
    expect(computedResponse.body.data.overview.inReviewTasks).toBe(1);
    expect(computedResponse.body.data.priorityBreakdown.URGENT).toBe(1);
    expect(computedResponse.body.message).toBe("Analytics retrieved successfully");

    const cachedResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/analytics`)
      .set("Cookie", team.admin.cookies);
    expect(cachedResponse.status).toBe(200);
    expect(cachedResponse.body.data).toEqual(computedResponse.body.data);
    expect(cachedResponse.body.message).toBeUndefined();

    const updateResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.manager.cookies)
      .send({ status: "DONE" });
    expect(updateResponse.status).toBe(200);

    const updatedResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/analytics`)
      .set("Cookie", team.admin.cookies);
    expect(updatedResponse.status).toBe(200);
    expect(updatedResponse.body.data.overview.completedTasks).toBe(1);
    expect(updatedResponse.body.data.overview.inReviewTasks).toBe(0);

    const outsiderResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/analytics`)
      .set("Cookie", team.outsider.cookies);
    expect(outsiderResponse.status).toBe(403);
  });
});
