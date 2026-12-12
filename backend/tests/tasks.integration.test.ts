import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import {
  closeIntegrationResources,
  createTestProject,
  createTestTeam,
  TestTeam,
} from "./helpers/integration-fixtures";

let team!: TestTeam;
let projectId: string;
const emails: string[] = [];

describe("Task API", () => {
  beforeAll(async () => {
    team = await createTestTeam();
    emails.push(team.admin.email, team.manager.email, team.member.email, team.outsider.email);
    projectId = await createTestProject(team);
  });

  afterAll(async () => {
    if (!team) return;
    await closeIntegrationResources(emails, team.workspaceId);
  });

  it("enforces task access, assignment, validation, and role-based updates", async () => {
    const createResponse = await request(app)
      .post("/api/v1/tasks/create")
      .set("Cookie", team.manager.cookies)
      .send({
        title: "Verify task module",
        description: "Task integration coverage",
        priority: "URGENT",
        status: "IN_REVIEW",
        projectId,
        assigneeId: team.member.id,
      });
    expect(createResponse.status).toBe(201);
    const taskId = createResponse.body.data.task.id as string;
    expect(createResponse.body.data.task.status).toBe("IN_REVIEW");
    expect(createResponse.body.data.task.priority).toBe("URGENT");

    const outsiderTasksResponse = await request(app)
      .get(`/api/v1/tasks/project/${projectId}`)
      .set("Cookie", team.outsider.cookies);
    expect(outsiderTasksResponse.status).toBe(404);

    const outsiderUpdateResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.outsider.cookies)
      .send({ status: "IN_PROGRESS" });
    expect(outsiderUpdateResponse.status).toBe(404);

    const memberDeleteResponse = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.member.cookies);
    expect(memberDeleteResponse.status).toBe(403);

    const invalidStatusResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.manager.cookies)
      .send({ status: "INVALID" });
    expect(invalidStatusResponse.status).toBe(400);
    expect(invalidStatusResponse.body.message).not.toBe("Zod validation error");

    const outsiderAssignmentResponse = await request(app)
      .post("/api/v1/tasks/create")
      .set("Cookie", team.manager.cookies)
      .send({
        title: "Assign outside workspace",
        description: "This assignment must be rejected",
        priority: "HIGH",
        status: "TODO",
        projectId,
        assigneeId: team.outsider.id,
      });
    expect(outsiderAssignmentResponse.status).toBe(404);

    const myTasksResponse = await request(app)
      .get("/api/v1/tasks/me?scope=assigned")
      .set("Cookie", team.member.cookies);
    expect(myTasksResponse.status).toBe(200);
    expect(myTasksResponse.body.data.tasks.some((task: { id: string }) => task.id === taskId)).toBe(true);

    const memberTitleUpdateResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.member.cookies)
      .send({ title: "Illegal Title Edit" });
    expect(memberTitleUpdateResponse.status).toBe(403);

    const memberStatusUpdateResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.member.cookies)
      .send({ status: "IN_PROGRESS" });
    expect(memberStatusUpdateResponse.status).toBe(200);
    expect(memberStatusUpdateResponse.body.data.task.status).toBe("IN_PROGRESS");

    const managerStatusUpdateResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.manager.cookies)
      .send({ status: "DONE" });
    expect(managerStatusUpdateResponse.status).toBe(200);
    expect(managerStatusUpdateResponse.body.data.task.status).toBe("DONE");
    expect(managerStatusUpdateResponse.body.data.task.creator.id).toBe(team.manager.id);

    const unauthenticatedResponse = await request(app)
      .post("/api/v1/tasks/create")
      .send({});
    expect(unauthenticatedResponse.status).toBe(401);

    const outsiderReassignResponse = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", team.manager.cookies)
      .send({ assigneeId: team.outsider.id });
    expect(outsiderReassignResponse.status).toBe(404);
  });
});
