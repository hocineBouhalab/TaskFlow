import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { AddressInfo } from "node:net";
import { io as createSocketClient } from "socket.io-client";
import { app, httpServer } from "../src/server";
import { prisma } from "../src/lib/prisma";
import { generateTokens } from "../src/utils/auth";
import {
  closeIntegrationResources,
  createTestTeam,
  TestTeam,
} from "./helpers/integration-fixtures";

let team!: TestTeam;

describe("Workspace API", () => {
  beforeAll(async () => {
    team = await createTestTeam();
  });

  afterAll(async () => {
    if (!team) return;
    await closeIntegrationResources(
      [team.admin.email, team.manager.email, team.member.email, team.outsider.email],
      team.workspaceId,
    );
  });

  it("enforces member management and workspace role permissions", async () => {
    const nonAdminAddResponse = await request(app)
      .post(`/api/v1/workspaces/${team.workspaceId}/members`)
      .set("Cookie", team.manager.cookies)
      .send({ email: team.outsider.email, role: "MEMBER" });
    expect(nonAdminAddResponse.status).toBe(401);

    const duplicateMemberResponse = await request(app)
      .post(`/api/v1/workspaces/${team.workspaceId}/members`)
      .set("Cookie", team.admin.cookies)
      .send({ email: team.member.email, role: "MEMBER" });
    expect(duplicateMemberResponse.status).toBe(400);

    const adminMembership = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: team.admin.id,
          workspaceId: team.workspaceId,
        },
      },
    });
    expect(adminMembership).toBeTruthy();

    const demoteOnlyAdminResponse = await request(app)
      .patch(`/api/v1/workspaces/${team.workspaceId}/members/${adminMembership?.id}`)
      .set("Cookie", team.admin.cookies)
      .send({ role: "MEMBER" });
    expect(demoteOnlyAdminResponse.status).toBe(400);

    const removeOnlyAdminResponse = await request(app)
      .delete(`/api/v1/workspaces/${team.workspaceId}/members/${adminMembership?.id}`)
      .set("Cookie", team.admin.cookies);
    expect(removeOnlyAdminResponse.status).toBe(400);

    const managerRosterResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/members`)
      .set("Cookie", team.manager.cookies);
    expect(managerRosterResponse.status).toBe(200);
    expect(managerRosterResponse.body.data).toHaveLength(3);

    const outsiderRosterResponse = await request(app)
      .get(`/api/v1/workspaces/${team.workspaceId}/members`)
      .set("Cookie", team.outsider.cookies);
    expect(outsiderRosterResponse.status).toBe(403);

    const managerRoleChangeResponse = await request(app)
      .patch(`/api/v1/workspaces/${team.workspaceId}/members/${team.memberMembershipId}`)
      .set("Cookie", team.manager.cookies)
      .send({ role: "PROJECT_MANAGER" });
    expect(managerRoleChangeResponse.status).toBe(403);

    const promoteResponse = await request(app)
      .patch(`/api/v1/workspaces/${team.workspaceId}/members/${team.memberMembershipId}`)
      .set("Cookie", team.admin.cookies)
      .send({ role: "PROJECT_MANAGER" });
    expect(promoteResponse.status).toBe(200);
    expect(promoteResponse.body.data.role).toBe("PROJECT_MANAGER");

    const demoteResponse = await request(app)
      .patch(`/api/v1/workspaces/${team.workspaceId}/members/${team.memberMembershipId}`)
      .set("Cookie", team.admin.cookies)
      .send({ role: "MEMBER" });
    expect(demoteResponse.status).toBe(200);
  });

  it("only lets workspace members join the Socket.IO workspace room", async () => {
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const address = httpServer.address() as AddressInfo;
    const url = `http://127.0.0.1:${address.port}`;

    const memberSocket = createSocketClient(url, {
      auth: {
        token: generateTokens(team.member.id, "USER", team.member.email).accessToken,
      },
      transports: ["websocket"],
    });
    const outsiderSocket = createSocketClient(url, {
      auth: {
        token: generateTokens(team.outsider.id, "USER", team.outsider.email).accessToken,
      },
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
        .emitWithAck("join_workspace", team.workspaceId);
      const outsiderJoin = await outsiderSocket
        .timeout(2000)
        .emitWithAck("join_workspace", team.workspaceId);

      expect(memberJoin).toEqual({ joined: true });
      expect(outsiderJoin).toEqual({ joined: false });
    } finally {
      memberSocket.disconnect();
      outsiderSocket.disconnect();
    }
  });
});
