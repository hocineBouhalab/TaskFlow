import pino from "pino";

const logger = pino({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  transport:
    process.env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: {
            singleLine: false,
            colorize: true,
            ignore: "pid,hostname",
          },
        }
      : undefined,
});

export default logger;
