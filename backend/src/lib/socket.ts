import { Server as httpServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
import { jwtAccessSecret } from "./secrets";
import { z } from "zod";
import logger from "./logger";

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

const workspaceIdSchema = z.string().uuid();

export const getAllowedOrigins = (): string[] => {
  const rawClientUrls = process.env.CLIENT_URL || "http://localhost:3000";
  const clientUrls = rawClientUrls
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  if (clientUrls.length === 0) {
    throw new Error("CLIENT_URL must contain at least one origin");
  }

  return [...new Set(
    clientUrls.map((url) => {
      try {
        return new URL(url).origin;
      } catch {
        throw new Error(`Invalid origin in CLIENT_URL: ${url}`);
      }
    }),
  )];
};

let io: Server;

const setupSocket = (httpServer: httpServer, allowedOrigins: string[]) => {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use((socket: AuthenticatedSocket, next) => {
    let token = socket.handshake.auth?.token;

    if (!token && socket.handshake.headers.cookie) {
      const cookies = socket.handshake.headers.cookie
        .split(";")
        .reduce((acc: Record<string, string>, item) => {
          const [key, val] = item.trim().split("=");
          if (key && val) acc[key] = decodeURIComponent(val);
          return acc;
        }, {});
      token = cookies["accessToken"];
    }

    if (!token) {
      return next(new Error("Authentication error: Token not provided"));
    }

    try {
      const decoded = jwt.verify(token, jwtAccessSecret) as { userId: string };

      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error("Authentication error: Invalid or expired token"));
    }
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    console.log(`⚡ Socket Connected: User ${socket.userId}`);

    socket.on(
      "join_workspace",
      async (
        workspaceId: unknown,
        acknowledge?: (result: { joined: boolean }) => void,
      ) => {
        const reply =
          typeof acknowledge === "function" ? acknowledge : () => {};
        const parsedWorkspaceId = workspaceIdSchema.safeParse(workspaceId);
        if (
          !socket.userId ||
          !parsedWorkspaceId.success
        ) {
          reply({ joined: false });
          return;
        }

        const validatedWorkspaceId = parsedWorkspaceId.data;
        try {
          const membership = await prisma.workspaceMember.findUnique({
            where: {
              userId_workspaceId: {
                userId: socket.userId,
                workspaceId: validatedWorkspaceId,
              },
            },
            select: { id: true },
          });
          if (!membership) {
            reply({ joined: false });
            return;
          }

          await socket.join(`workspace:${validatedWorkspaceId}`);
          reply({ joined: true });
        } catch (error) {
          logger.error(
            { err: error, userId: socket.userId, workspaceId: validatedWorkspaceId },
            "Workspace socket membership check failed",
          );
          reply({ joined: false });
        }
      },
    );

    socket.on("leave_workspace", (workspaceId: unknown) => {
      if (workspaceIdSchema.safeParse(workspaceId).success) {
        socket.leave(`workspace:${workspaceId}`);
      }
    });

    socket.on("disconnect", () => {
      logger.info({ userId: socket.userId }, "Socket disconnected");
    });

    logger.info({ userId: socket.userId }, "Socket connected");
  });

  return io;
};

const getIO = (): Server => {
  if (!io) {
    throw new Error("Socket.io is not initialized!");
  }
  return io;
};

export { getIO, setupSocket };
