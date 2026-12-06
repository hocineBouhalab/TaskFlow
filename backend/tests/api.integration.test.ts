import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app, httpServer } from "../src/server";
import { prisma } from "../src/lib/prisma";
import { redis } from "../src/lib/redis";
import { generateTokens } from "../src/utils/auth";
import { io as createSocketClient } from "socket.io-client";
import { AddressInfo } from "node:net";

const runId = Date.now();
const adminEmail = `admin.${runId}@taskflow.test`;
const managerEmail = `manager.${runId}@taskflow.test`;
const memberEmail = `member.${runId}@taskflow.test`;
const outsiderEmail = `outsider.${runId}@taskflow.test`;
const password = "TestPassword123!";
const updatedMemberPassword = "NewTestPassword123!";

let adminCookies: string[] = [];
let managerCookies: string[] = [];
let memberCookies: string[] = [];
let outsiderCookies: string[] = [];

let workspaceId = "";
let projectId = "";
let taskId = "";
let commentId = "";
let memberMembershipId = "";
let memberUserId = "";
let outsiderUserId = "";

const createdUserEmails = [
  adminEmail,
  managerEmail,
  memberEmail,
  outsiderEmail,
];

describe("TaskFlow API Integration Tests", () => {
  afterAll(async () => {
    try {
      if (httpServer.listening) {
        await new Promise<void>((resolve, reject) => {
          httpServer.close((error) => (error ? reject(error) : resolve()));
        });
      }
      if (commentId) {
        await prisma.comment.deleteMany({ where: { id: commentId } });
      }
      if (taskId) {
        await prisma.comment.deleteMany({ where: { taskId } });
        await prisma.task.deleteMany({ where: { id: taskId } });
      }
      if (projectId) {
        await prisma.comment.deleteMany({ where: { task: { projectId } } });
        await prisma.task.deleteMany({ where: { projectId } });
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

  it("registers users, rejects duplicate emails, updates profile/password, and blacklists tokens on logout", async () => {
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

    const profileRes = await request(app)
      .patch("/api/v1/auth/me")
      .set("Cookie", adminCookies)
      .send({ name: "Admin Updated" });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.user.name).toBe("Admin Updated");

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
    memberUserId = memberRes.body.data.user.id;
    memberCookies = memberRes.headers["set-cookie"] as unknown as string[];

    // Refresh token rotation
    const previousMemberCookies = memberCookies;
    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", memberCookies);
    expect(refreshRes.status).toBe(200);
    memberCookies = refreshRes.headers["set-cookie"] as unknown as string[];

    const replayRefreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", previousMemberCookies);
    expect(replayRefreshRes.status).toBe(401);

    // Password change + login with new password + logout blacklisting
    const pwdRes = await request(app)
      .patch("/api/v1/auth/password")
      .set("Cookie", memberCookies)
      .send({ currentPassword: password, newPassword: updatedMemberPassword });
    expect(pwdRes.status).toBe(200);

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", memberCookies);
    expect(logoutRes.status).toBe(200);

    const blacklistedMe = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", memberCookies);
    expect(blacklistedMe.status).toBe(401);

    const reLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: memberEmail,
      password: updatedMemberPassword,
    });
    expect(reLoginRes.status).toBe(200);
    memberCookies = reLoginRes.headers["set-cookie"] as unknown as string[];

    const outsiderRes = await request(app).post("/api/v1/auth/register").send({
      name: "Outsider User",
      email: outsiderEmail,
      password,
    });
    expect(outsiderRes.status).toBe(201);
    outsiderUserId = outsiderRes.body.data.user.id;
    outsiderCookies = outsiderRes.headers["set-cookie"] as unknown as string[];
  });

  it("creates workspace, manages team members, and enforces RBAC properly", async () => {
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

    const nonAdminAddMemberRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", managerCookies)
      .send({
        email: outsiderEmail,
        role: "MEMBER",
      });
    expect(nonAdminAddMemberRes.status).toBe(401);

    const inviteMemberRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", adminCookies)
      .send({
        email: memberEmail,
        role: "MEMBER",
      });
    expect(inviteMemberRes.status).toBe(201);
    memberMembershipId = inviteMemberRes.body.data.id;

    const duplicateMemberRes = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", adminCookies)
      .send({
        email: memberEmail,
        role: "MEMBER",
      });
    expect(duplicateMemberRes.status).toBe(400);

    // Workspace members (Admin, Manager, Member) can read roster
    const managerMembersRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", managerCookies);
    expect(managerMembersRes.status).toBe(200);
    expect(managerMembersRes.body.data.length).toBe(3);

    const memberMembersRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", memberCookies);
    expect(memberMembersRes.status).toBe(200);

    // Non-member outsider is blocked
    const outsiderMembersRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Cookie", outsiderCookies);
    expect(outsiderMembersRes.status).toBe(403);

    // Non-admin cannot change roles
    const managerRoleUpdateRes = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${memberMembershipId}`)
      .set("Cookie", managerCookies)
      .send({ role: "PROJECT_MANAGER" });
    expect(managerRoleUpdateRes.status).toBe(403);

    // Admin can update and restore member role
    const adminPromoteRes = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${memberMembershipId}`)
      .set("Cookie", adminCookies)
      .send({ role: "PROJECT_MANAGER" });
    expect(adminPromoteRes.status).toBe(200);
    expect(adminPromoteRes.body.data.role).toBe("PROJECT_MANAGER");

    const adminDemoteRes = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${memberMembershipId}`)
      .set("Cookie", adminCookies)
      .send({ role: "MEMBER" });
    expect(adminDemoteRes.status).toBe(200);
    expect(adminDemoteRes.body.data.role).toBe("MEMBER");
  });

  it("only lets workspace members join the Socket.IO workspace room", async () => {
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const address = httpServer.address() as AddressInfo;
    const url = `http://127.0.0.1:${address.port}`;

    const memberToken = generateTokens(
      memberUserId,
      "USER",
      memberEmail,
    ).accessToken;
    const memberSocket = createSocketClient(url, {
      auth: { token: memberToken },
      transports: ["websocket"],
    });

    const outsiderToken = generateTokens(
      outsiderUserId,
      "USER",
      outsiderEmail,
    ).accessToken;
    const outsiderSocket = createSocketClient(url, {
      auth: { token: outsiderToken },
      transports: ["websocket"],
    });

    try {
      await Promise.all([
        new Promise<void>((resolve, reject) => {
          memberSocket.once("connect", resolve);
          memberSocket.once("connect_error", reject);
        }),
        new Promise<void>((resolve, reject) => {
          outsiderSocket.once("connect", resolve);
          outsiderSocket.once("connect_error", reject);
        }),
      ]);

      const memberJoin = await memberSocket
        .timeout(2000)
        .emitWithAck("join_workspace", workspaceId);
      const outsiderJoin = await outsiderSocket
        .timeout(2000)
        .emitWithAck("join_workspace", workspaceId);

      expect(memberJoin).toEqual({ joined: true });
      expect(outsiderJoin).toEqual({ joined: false });
    } finally {
      memberSocket.disconnect();
      outsiderSocket.disconnect();
    }
  });

  it("creates projects, manages cross-role task lifecycle & /projects/me /tasks/me, and invalidates analytics cache", async () => {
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

    // Cross-workspace projects endpoint
    const myProjectsRes = await request(app)
      .get("/api/v1/projects/me")
      .set("Cookie", memberCookies);
    expect(myProjectsRes.status).toBe(200);
    expect(myProjectsRes.body.data.some((p: { id: string }) => p.id === projectId)).toBe(true);

    // PROJECT_MANAGER creates task assigned to MEMBER
    const taskRes = await request(app)
      .post("/api/v1/tasks/create")
      .set("Cookie", managerCookies)
      .send({
        title: "Verify RBAC and Kanban API",
        description: "Ensure project manager and assignee rules work",
        priority: "URGENT",
        status: "IN_REVIEW",
        projectId,
        assigneeId: memberUserId,
      });
    expect(taskRes.status).toBe(201);
    taskId = taskRes.body.data.task.id;
    expect(taskRes.body.data.task.status).toBe("IN_REVIEW");
    expect(taskRes.body.data.task.priority).toBe("URGENT");

    const outsiderProjectTasksRes = await request(app)
      .get(`/api/v1/tasks/project/${projectId}`)
      .set("Cookie", outsiderCookies);
    expect(outsiderProjectTasksRes.status).toBe(404);

    const outsiderTaskUpdateRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", outsiderCookies)
      .send({ status: "IN_PROGRESS" });
    expect(outsiderTaskUpdateRes.status).toBe(404);

    const assigneeDeleteRes = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set("Cookie", memberCookies);
    expect(assigneeDeleteRes.status).toBe(403);

    const invalidTaskStatusRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", managerCookies)
      .send({ status: "INVALID" });
    expect(invalidTaskStatusRes.status).toBe(400);

    const assignOutsiderRes = await request(app)
      .post("/api/v1/tasks/create")
      .set("Cookie", managerCookies)
      .send({
        title: "Assign outside workspace",
        description: "This assignment must be rejected",
        priority: "HIGH",
        status: "TODO",
        projectId,
        assigneeId: outsiderUserId,
      });
    expect(assignOutsiderRes.status).toBe(404);

    const reviewAnalyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", adminCookies);
    expect(reviewAnalyticsRes.status).toBe(200);
    expect(reviewAnalyticsRes.body.data.overview.inReviewTasks).toBe(1);
    expect(reviewAnalyticsRes.body.data.priorityBreakdown.URGENT).toBe(1);

    // Cross-workspace /tasks/me returns assigned task for MEMBER
    const myTasksRes = await request(app)
      .get("/api/v1/tasks/me?scope=assigned")
      .set("Cookie", memberCookies);
    expect(myTasksRes.status).toBe(200);
    expect(myTasksRes.body.data.tasks.some((t: { id: string }) => t.id === taskId)).toBe(true);

    // Assigned MEMBER cannot change title (403)
    const memberEditTitleRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", memberCookies)
      .send({ title: "Illegal Title Edit" });
    expect(memberEditTitleRes.status).toBe(403);

    // Assigned MEMBER CAN move task status
    const memberMoveRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", memberCookies)
      .send({ status: "IN_PROGRESS" });
    expect(memberMoveRes.status).toBe(200);
    expect(memberMoveRes.body.data.task.status).toBe("IN_PROGRESS");

    const managerReviewRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", managerCookies)
      .send({ status: "IN_REVIEW" });
    expect(managerReviewRes.status).toBe(200);
    expect(managerReviewRes.body.data.task.status).toBe("IN_REVIEW");

    const updatedReviewAnalyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", adminCookies);
    expect(updatedReviewAnalyticsRes.status).toBe(200);
    expect(updatedReviewAnalyticsRes.body.data.overview.inReviewTasks).toBe(1);

    // PROJECT_MANAGER updates status to DONE
    const managerUpdateRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}`)
      .set("Cookie", managerCookies)
      .send({ status: "DONE" });
    expect(managerUpdateRes.status).toBe(200);
    expect(managerUpdateRes.body.data.task.status).toBe("DONE");

    // Analytics reflect the completed task and retain its urgent priority.
    const analyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", adminCookies);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.overview.totalTasks).toBe(1);
    expect(analyticsRes.body.data.overview.completedTasks).toBe(1);
    expect(analyticsRes.body.data.overview.inReviewTasks).toBe(0);
    expect(analyticsRes.body.data.priorityBreakdown.URGENT).toBe(1);
    expect(analyticsRes.body.data.overview.completionRate).toBe(100);

    const outsiderAnalyticsRes = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", outsiderCookies);
    expect(outsiderAnalyticsRes.status).toBe(403);
  });

  it("creates/deletes comments and cascades project deletion while clearing analytics cache", async () => {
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

    // Recreate a comment and verify deleting parent project cascades comments+tasks and invalidates Redis analytics cache
    const secondCommentRes = await request(app)
      .post("/api/v1/comments/create")
      .set("Cookie", memberCookies)
      .send({
        taskId,
        content: "Comment before project deletion",
      });
    expect(secondCommentRes.status).toBe(201);

    const deleteProjectRes = await request(app)
      .delete(`/api/v1/projects/delete/${projectId}`)
      .set("Cookie", adminCookies);
    expect(deleteProjectRes.status).toBe(204);
    projectId = "";
    taskId = "";

    const analyticsAfterDelete = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/analytics`)
      .set("Cookie", adminCookies);
    expect(analyticsAfterDelete.status).toBe(200);
    expect(analyticsAfterDelete.body.data.overview.totalTasks).toBe(0);

    // Admin can remove member from workspace
    const removeMemberRes = await request(app)
      .delete(`/api/v1/workspaces/${workspaceId}/members/${memberMembershipId}`)
      .set("Cookie", adminCookies);
    expect(removeMemberRes.status).toBe(200);
  });
});
