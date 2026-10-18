import { Server as httpServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

interface DecodedToken {
  userId: string;
  role: string;
  email: string;
}

let io: Server;

const setupSocket = (httpServer: httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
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
      const decoded = jwt.verify(
        token,
        process.env.JWT_ACCESS_SECRET || "fallback_secret",
      ) as { userId: string };

      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error("Authentication error: Invalid or expired token"));
    }
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    console.log(`⚡ Socket Connected: User ${socket.userId}`);

    socket.on("join_workspace", (workspaceId: string) => {
      socket.join(`workspace:${workspaceId}`);
    });

    socket.on("leave_workspace", (workspaceId: string) => {
      socket.leave(`workspace:${workspaceId}`);
    });

    socket.on("disconnect", () => {
      console.log(`❌ Socket Disconnected`);
    });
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
