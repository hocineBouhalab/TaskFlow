import pino from "pino-http";
import logger from "../lib/logger";

const requestLogger = pino({
  logger,
  customSuccessMessage: (req, res) =>
    `${req.method} ${req.url} - Status: ${res.statusCode}`,
  customErrorMessage: (req, res, err) =>
    `${req.method} ${req.url} - Error: ${err.message}`,
});

export default requestLogger;
