// Socket event names as constants to avoid typos
export const SOCKET_EVENTS = {
  // Client -> Server
  JOIN_DOCUMENT: 'join-document',
  TEXT_CHANGE: 'text-change',
  CURSOR_MOVE: 'cursor-move',
  GET_STATS: 'get-stats',

  // Server -> Client
  USER_INFO: 'user-info',
  DOCUMENT_STATE: 'document-state',
  TEXT_UPDATE: 'text-update',
  CURSOR_UPDATE: 'cursor-update',
  USER_JOINED: 'user-joined',
  USER_LEFT: 'user-left',
  STATS: 'stats',

  // Connection events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error'
};
