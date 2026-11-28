import { Server } from 'socket.io';
import { registerSignalingHandlers } from './signalingHandler.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/environment.js';
import { isOriginAllowed } from '../utils/networkUtils.js';

export const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, config.clientUrl, config.env)) {
          return callback(null, true);
        }
        callback(null, false);
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    logger.debug(`[Socket] New connection established: ${socket.id}`);
    registerSignalingHandlers(io, socket);
  });

  return io;
};
