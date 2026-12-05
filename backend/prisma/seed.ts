import "dotenv/config";
import { PrismaClient, TaskPriority, TaskStatus, WorkspaceRole } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run seed");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seed data must not be used in production");
  }

  const demoPassword = await bcrypt.hash("Demo123456!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@taskflow.demo" },
    update: {},
    create: {
      email: "admin@taskflow.demo",
      name: "Hocine Admin",
      password: demoPassword,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@taskflow.demo" },
    update: {},
    create: {
      email: "manager@taskflow.demo",
      name: "Sara Manager",
      password: demoPassword,
    },
  });

  const member = await prisma.user.upsert({
    where: { email: "member@taskflow.demo" },
    update: {},
    create: {
      email: "member@taskflow.demo",
      name: "Karim Engineer",
      password: demoPassword,
    },
  });

  const existingWorkspace = await prisma.workspace.findFirst({
    where: { name: "TaskFlow Product Engineering" },
  });

  if (existingWorkspace) {
    console.log("Seed data already exists, skipping creation.");
    return;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: "TaskFlow Product Engineering",
      description:
        "Core SaaS engineering workspace tracking API infrastructure, UI/UX refinements, and production deployments.",
      members: {
        create: [
          { userId: admin.id, role: WorkspaceRole.WORKSPACE_ADMIN },
          { userId: manager.id, role: WorkspaceRole.PROJECT_MANAGER },
          { userId: member.id, role: WorkspaceRole.MEMBER },
        ],
      },
    },
  });

  const apiProject = await prisma.project.create({
    data: {
      name: "Core Platform API v2",
      description:
        "Express 5, Prisma 7, Redis caching, and Docker production hardening.",
      workspaceId: workspace.id,
    },
  });

  const uiProject = await prisma.project.create({
    data: {
      name: "Web Application & Kanban UI",
      description:
        "Next.js 16 App Router dashboard, real-time WebSockets, and bilingual RTL/LTR support.",
      workspaceId: workspace.id,
    },
  });

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const task1 = await prisma.task.create({
    data: {
      title: "Configure Nginx reverse proxy & SSL on Contabo VPS",
      description:
        "Route api.taskflow domain to 127.0.0.1:5002 with WebSocket upgrade headers enabled.",
      status: TaskStatus.DONE,
      priority: TaskPriority.HIGH,
      projectId: apiProject.id,
      creatorId: admin.id,
      assigneeId: member.id,
      dueDate: yesterday,
    },
  });

  await prisma.task.create({
    data: {
      title: "Add Redis cache invalidation on project deletion",
      description:
        "Clear analytics:{workspaceId} key whenever a project is deleted so dashboard KPIs stay accurate.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      projectId: apiProject.id,
      creatorId: manager.id,
      assigneeId: member.id,
      dueDate: nextWeek,
    },
  });

  await prisma.task.create({
    data: {
      title: "Write integration tests for token refresh & blacklisting",
      description:
        "Verify /auth/refresh rotates cookies and /auth/logout invalidates tokens in Redis.",
      status: TaskStatus.TODO,
      priority: TaskPriority.MEDIUM,
      projectId: apiProject.id,
      creatorId: manager.id,
      assigneeId: manager.id,
      dueDate: nextWeek,
    },
  });

  await prisma.task.create({
    data: {
      title: "Build My Tasks cross-workspace table view",
      description:
        "Allow engineers to filter and update status across all assigned tasks in one screen.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      projectId: uiProject.id,
      creatorId: admin.id,
      assigneeId: member.id,
      dueDate: nextWeek,
    },
  });

  await prisma.task.create({
    data: {
      title: "Verify RTL/LTR spacing across mobile breakpoints",
      description:
        "Audit Arabic and English views on 375px and 1280px viewports.",
      status: TaskStatus.TODO,
      priority: TaskPriority.LOW,
      projectId: uiProject.id,
      creatorId: manager.id,
      assigneeId: admin.id,
    },
  });

  await prisma.comment.createMany({
    data: [
      {
        taskId: task1.id,
        userId: manager.id,
        content: "WebSocket upgrade headers verified on staging.",
      },
      {
        taskId: task1.id,
        userId: member.id,
        content: "Healthcheck endpoint returning 200 OK behind proxy.",
      },
    ],
  });

  console.log("Demo seed completed:");
  console.log("- Admin:   admin@taskflow.demo / Demo123456!");
  console.log("- Manager: manager@taskflow.demo / Demo123456!");
  console.log("- Member:  member@taskflow.demo / Demo123456!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });