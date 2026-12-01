import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import { prisma } from "../src/lib/prisma";
import { redis } from "../src/lib/redis";
import { testQueue } from "../src/queues/test.queue";

const runId = Date.now();
const adminEmail = `admin.${runId}@taskflow.test`;
const managerEmail = `manager.${runId}@taskflow.test`;
const memberEmail = `member.${runId}@taskflow.test`;
const password = "TestPassword123!";

let adminCookies: string[] = [];
let managerCookies: string[] = [];
let memberCookies: string[] = [];

let workspaceId = "";
let projectId = "";
let taskId = "";
let commentId = "";

const createdUserEmails = [adminEmail, managerEmail, memberEmail];

describe("TaskFlow API Integration Tests", () => {
  afterAll(async () => {
    try {
      if (commentId) {
        await prisma.comment.deleteMany({ where: { id: commentId } });
      }
      if (taskId) {
        await prisma.comment.deleteMany({ where: { taskId } });
        await prisma.task.deleteMany({ where: { id: taskId } });
      }
      if (projectId) {
        await prisma.project.deleteMany({ where: { id: projectId } });
      }
      if (workspaceId) {
        await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
        await prisma.workspace.deleteMany({ where: { id: workspaceId } });
        await redis.del(`analytics:${workspaceId}`);
      }
      await prisma.user.deleteMany({
        where: { email: { in: createdUserEmails } },
      });
    } finally {
      await testQueue.close();
      await redis.quit();
      await prisma.$disconnect();
    }
  });

  it("GET /health reports OK with database and redis UP", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("OK");
    expect(res.body.services.database).toBe("UP");
    expect(res.body.services.redis).toBe("UP");
  });

  it("registers users, rejects duplicate emails, and authenticates /auth/me", async () => {
    const adminRes = await request(app).post("/api/v1/auth/register").send({
      name: "Admin User",
      email: adminEmail,
      password,
    });
    expect(adminRes.status).toBe(201);
    expect(adminRes.body.data.user.email).toBe(adminEmail);
    adminCookies = adminRes.headers["set-cookie"] as unknown as string[];
    expect(adminCookies?.length).toBeGreaterThan(0);

    const dupRes = await request(app).post("/api/v1/auth/register").send({
      name: "Admin Duplicate",
      email: adminEmail,
      password,
    });
    expect(dupRes.status).toBe(400);

    const unauthMe = await request(app).get("/api/v1/auth/me");
    expect(unauthMe.status).toBe(401);
    expect(unauthMe.body.stack).toBeUndefined();

    const authMe = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", adminCookies);
    expect(authMe.status).toBe(200);
    expect(authMe.body.data.user.email).toBe(adminEmail);

    const managerRes = await request(app).post("/api/v1/auth/register").send({
      name: "Manager User",
      email: managerEmail,
      password,
    });
    expect(managerRes.status).toBe(201);
    managerCookies = managerRes.headers["set-cookie"] as unknown as string[];

    const memberRes = await request(app).post("/api/v1/auth/register").send({
      name: "Member User",
      email: memberEmail,
      password,
    });
    expect(memberRes.status).toBe(201);
    memberCookies = memberRes.headers["set-cookie"] as unknown as string[];
  });

  it("creates workspace, invites members, and enforces RBAC properly", async () => {
    const wsRes = await request(app)
      .post("/api/v1/workspaces/create")
      .set("Cookie", adminCookies)
      .send({
        name: `Test Workspace ${runId}`,
        description: "Workspace for integration testing",
      });

    expect(wsRes.status).toBe(201);
    workspaceId = wsRes.body.data.id;
    expect(workspaceId).toBeTruthy();

    const inviteManagerRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", adminCookies)
      .send({
        email: managerEmail,
        role: "PROJECT_MANAGER",
      });
    expect(inviteManagerRes.status).toBe(201);

    const inviteMemberRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", adminCookies)
      .send({
        email: memberEmail,
        role: "MEMBER",
      });
    expect(inviteMemberRes.status).toBe(201);

    // PROJECT_MANAGER must be allowed to list workspace members
    const managerMembersRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", managerCookies);
    expect(managerMembersRes.status).toBe(200);
    expect(managerMembersRes.body.data.length).toBe(3);

    // Regular MEMBER cannot list members or create projects
    const memberMembersRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", memberCookies);
    expect(memberMembersRes.status).toBe(403);
  });

  it("creates project, manages task lifecycle across roles, and computes analytics", async () => {
    const memberProjRes = await request(app)
      .post("/api/v1/projects/create")
      .set("Cookie", memberCookies)
      .send({
        name: "Unauthorized Project",
        description: "Should be rejected",
        workspaceId,
      });
    expect(memberProjRes.status).toBe(401);

    const projRes = await request(app)
      .post("/api/v1/projects/create")
      .set("Cookie", adminCookies)
      .send({
        name: `Test Project ${runId}`,
        description: "Kanban test project",
        workspaceId,
      });
    expect(projRes.status).toBe(201);
    projectId = projRes.body.data.id;

    // PROJECT_MANAGER can create tasks
    const taskRes = await request(app)
      .post("/api/v1/tasks/create")
      .set("Cookie", managerCookies)
      .send({
        title: "Verify RBAC and Kanban API",
        description: "Ensure project manager can create and update tasks",
        priority: "HIGH",
        status: "TODO",
        projectId,
      });
    expect(taskRes.status).toBe(201);
    taskId = taskRes.body.data.task.id;

    // MEMBER cannot update task status
    const memberUpdateRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", memberCookies)
      .send({ status: "DONE" });
    expect(memberUpdateRes.status).toBe(403);

    // PROJECT_MANAGER can update task status to DONE
    const managerUpdateRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", managerCookies)
      .send({ status: "DONE" });
    expect(managerUpdateRes.status).toBe(200);
    expect(managerUpdateRes.body.data.task.status).toBe("DONE");

    // Analytics reflect 1 completed task (100%)
    const analyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", adminCookies);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.overview.totalTasks).toBe(1);
    expect(analyticsRes.body.data.overview.completedTasks).toBe(1);
    expect(analyticsRes.body.data.overview.completionRate).toBe(100);
  });

  it("creates, fetches, and deletes comments with ownership checks", async () => {
    const createCommentRes = await request(app)
      .post("/api/v1/comments/create")
      .set("Cookie", memberCookies)
      .send({
        taskId,
        content: "Integration test comment from member",
      });
    expect(createCommentRes.status).toBe(201);
    commentId = createCommentRes.body.data.comment.id;

    const listCommentsRes = await request(app)
      .get(`/api/v1/comments/task/${taskId}`)
      .set("Cookie", managerCookies);
    expect(listCommentsRes.status).toBe(200);
    expect(listCommentsRes.body.data.comments.length).toBe(1);

    const deleteCommentRes = await request(app)
      .delete(`/api/v1/comments/${commentId}`)
      .set("Cookie", memberCookies);
    expect(deleteCommentRes.status).toBe(200);
    commentId = "";

    // Recreate a comment and verify deleting the parent task cascades cleanly
    const secondCommentRes = await request(app)
      .post("/api/v1/comments/create")
      .set("Cookie", memberCookies)
      .send({
        taskId,
        content: "Comment before task deletion",
      });
    expect(secondCommentRes.status).toBe(201);

    const deleteTaskRes = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set("Cookie", managerCookies);
    expect(deleteTaskRes.status).toBe(200);
    taskId = "";
  });
});
