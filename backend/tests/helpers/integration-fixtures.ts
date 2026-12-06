import { randomUUID } from "node:crypto";
import request from "supertest";
import { app, httpServer } from "../../src/server";
import { prisma } from "../../src/lib/prisma";
import { redis } from "../../src/lib/redis";

const password = "TestPassword123!";

export interface TestUser {
  id: string;
  email: string;
  cookies: string[];
}

export interface TestTeam {
  admin: TestUser;
  manager: TestUser;
  member: TestUser;
  outsider: TestUser;
  workspaceId: string;
  memberMembershipId: string;
}

export async function registerTestUser(name: string): Promise<TestUser> {
  const email = `${name.toLowerCase().replace(/\s+/g, ".")}.${randomUUID()}@taskflow.test`;
  const response = await request(app).post("/api/v1/auth/register").send({
    name,
    email,
    password,
  });

  if (response.status !== 201) {
    throw new Error(`Failed to register integration test user: ${response.status}`);
  }

  return {
    id: response.body.data.user.id,
    email,
    cookies: response.headers["set-cookie"] as unknown as string[],
  };
}

export async function createTestTeam(): Promise<TestTeam> {
  const admin = await registerTestUser("Admin User");
  const manager = await registerTestUser("Manager User");
  const member = await registerTestUser("Member User");
  const outsider = await registerTestUser("Outsider User");

  const workspaceResponse = await request(app)
    .post("/api/v1/workspaces/create")
    .set("Cookie", admin.cookies)
    .send({ name: `Integration Workspace ${randomUUID()}` });

  if (workspaceResponse.status !== 201) {
    throw new Error(
      `Failed to create integration test workspace: ${workspaceResponse.status}`,
    );
  }
  const workspaceId = workspaceResponse.body.data.id as string;

  const managerResponse = await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/members`)
    .set("Cookie", admin.cookies)
    .send({ email: manager.email, role: "PROJECT_MANAGER" });
  if (managerResponse.status !== 201) {
    throw new Error(
      `Failed to add integration test manager: ${managerResponse.status}`,
    );
  }

  const memberResponse = await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/members`)
    .set("Cookie", admin.cookies)
    .send({ email: member.email, role: "MEMBER" });
  if (memberResponse.status !== 201) {
    throw new Error(
      `Failed to add integration test member: ${memberResponse.status}`,
    );
  }

  return {
    admin,
    manager,
    member,
    outsider,
    workspaceId,
    memberMembershipId: memberResponse.body.data.id,
  };
}

export async function createTestProject(team: TestTeam): Promise<string> {
  const response = await request(app)
    .post("/api/v1/projects/create")
    .set("Cookie", team.admin.cookies)
    .send({
      name: `Integration Project ${randomUUID()}`,
      description: "Project fixture",
      workspaceId: team.workspaceId,
    });

  if (response.status !== 201) {
    throw new Error(`Failed to create integration test project: ${response.status}`);
  }
  return response.body.data.id as string;
}

export async function createTestTask(
  team: TestTeam,
  projectId: string,
): Promise<string> {
  const response = await request(app)
    .post("/api/v1/tasks/create")
    .set("Cookie", team.manager.cookies)
    .send({
      title: "Integration test task",
      description: "Task fixture for module tests",
      priority: "URGENT",
      status: "IN_REVIEW",
      projectId,
      assigneeId: team.member.id,
    });

  if (response.status !== 201) {
    throw new Error(`Failed to create integration test task: ${response.status}`);
  }
  return response.body.data.task.id as string;
}

export async function closeIntegrationResources(
  emails: string[],
  workspaceId?: string,
): Promise<void> {
  try {
    if (httpServer.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
      });
    }

    if (workspaceId) {
      const projects = await prisma.project.findMany({
        where: { workspaceId },
        select: { id: true },
      });
      const projectIds = projects.map((project) => project.id);

      if (projectIds.length > 0) {
        await prisma.comment.deleteMany({
          where: { task: { projectId: { in: projectIds } } },
        });
        await prisma.task.deleteMany({
          where: { projectId: { in: projectIds } },
        });
        await prisma.project.deleteMany({ where: { id: { in: projectIds } } });
      }

      await prisma.workspaceMember.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
      await redis.del(`analytics:${workspaceId}`);
    }

    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  } finally {
    await redis.quit();
    await prisma.$disconnect();
  }
}
