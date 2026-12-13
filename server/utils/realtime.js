let ioInstance = null;

function setIO(io) {
  ioInstance = io;
}

function getIO() {
  return ioInstance;
}

function emitRealtime(event, payload = {}) {
  if (!ioInstance) return;
  ioInstance.emit(event, {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  setIO,
  getIO,
  emitRealtime,
};
