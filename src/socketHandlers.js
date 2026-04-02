const { state, getNextCarNumber, getNextSessionId } = require('./state');
const { startRace, changeMode, recordLap, endSession, getPublicState } = require('./raceManager');

const KEYS = {
  receptionist: process.env.RECEPTIONIST_KEY,
  observer: process.env.OBSERVER_KEY,
  safety: process.env.SAFETY_KEY
};

function registerHandlers(io) {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.emit('stateUpdate', getPublicState());

    socket.on('auth', ({ role, key }, callback) => {
      console.log('Auth attempt - role:', role, '| key:', key);
      console.log('Expected key:', KEYS[role]);
      setTimeout(() => {
        if (KEYS[role] && KEYS[role] === key) {
          socket.data.role = role;
          socket.data.authenticated = true;
          callback({ success: true });
        } else {
          callback({ success: false, message: 'Incorrect access key' });
        }
      }, 500);
    });

  socket.on('addSession', (callback) => {
    if (typeof callback !== 'function') return;
    if (!isAuth(socket, 'receptionist')) return callback({ success: false });

    const session = {
      id: getNextSessionId(),
      drivers: []
    };
    state.sessions.push(session);
    io.emit('stateUpdate', getPublicState());
    callback({ success: true, session });
  });

    socket.on('removeSession', ({ sessionId }, callback) => {
      if (!isAuth(socket, 'receptionist')) return callback({ success: false });

      state.sessions = state.sessions.filter(s => s.id !== sessionId);
      io.emit('stateUpdate', getPublicState());
      callback({ success: true });
    });

    socket.on('addDriver', ({ sessionId, name }, callback) => {
      if (!isAuth(socket, 'receptionist')) return callback({ success: false });

      const session = state.sessions.find(s => s.id === sessionId);
      if (!session) return callback({ success: false, message: 'Session not found' });

      const nameExists = session.drivers.some(
        d => d.name.toLowerCase() === name.toLowerCase()
      );
      if (nameExists) return callback({ success: false, message: 'Driver name must be unique' });

      if (session.drivers.length >= 8) {
        return callback({ success: false, message: 'Maximum 8 drivers per session' });
      }

      const car = getNextCarNumber(session);
      if (!car) return callback({ success: false, message: 'No cars available' });

      session.drivers.push({ name, car });
      io.emit('stateUpdate', getPublicState());
      callback({ success: true });
    });

    socket.on('removeDriver', ({ sessionId, name }, callback) => {
      if (!isAuth(socket, 'receptionist')) return callback({ success: false });

      const session = state.sessions.find(s => s.id === sessionId);
      if (!session) return callback({ success: false, message: 'Session not found' });

      session.drivers = session.drivers.filter(d => d.name !== name);
      io.emit('stateUpdate', getPublicState());
      callback({ success: true });
    });

    socket.on('editDriver', ({ sessionId, oldName, newName }, callback) => {
      if (!isAuth(socket, 'receptionist')) return callback({ success: false });

      const session = state.sessions.find(s => s.id === sessionId);
      if (!session) return callback({ success: false, message: 'Session not found' });

      const nameExists = session.drivers.some(
        d => d.name.toLowerCase() === newName.toLowerCase() && d.name !== oldName
      );
      if (nameExists) return callback({ success: false, message: 'Driver name must be unique' });

      const driver = session.drivers.find(d => d.name === oldName);
      if (!driver) return callback({ success: false, message: 'Driver not found' });

      driver.name = newName;
      io.emit('stateUpdate', getPublicState());
      callback({ success: true });
    });

    socket.on('startRace', (callback) => {
      if (!isAuth(socket, 'safety')) return callback({ success: false });

      if (state.sessions.length === 0) {
        return callback({ success: false, message: 'No sessions available' });
      }
      if (state.currentSession) {
        return callback({ success: false, message: 'Race already in progress' });
      }

      startRace(io);
      callback({ success: true });
    });

    socket.on('changeMode', ({ mode }, callback) => {
      if (!isAuth(socket, 'safety')) return callback({ success: false });

      const validModes = ['safe', 'hazard', 'danger', 'finish'];
      if (!validModes.includes(mode)) {
        return callback({ success: false, message: 'Invalid mode' });
      }
      if (state.raceMode === 'finish') {
        return callback({ success: false, message: 'Race already finished' });
      }

      changeMode(mode, io);
      callback({ success: true });
    });

    socket.on('endSession', (callback) => {
      if (!isAuth(socket, 'safety')) return callback({ success: false });

      if (state.raceMode !== 'finish') {
        return callback({ success: false, message: 'Race must be in finish mode first' });
      }

      endSession(io);
      callback({ success: true });
    });

    socket.on('recordLap', ({ carNumber }, callback) => {
      if (!isAuth(socket, 'observer')) return callback({ success: false });

      if (!state.currentSession) {
        return callback({ success: false, message: 'No active race' });
      }
      if (state.raceMode === 'danger') {
        return callback({ success: false, message: 'Race not active' });
      }

      recordLap(carNumber, io);
      callback({ success: true });
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
}

function isAuth(socket, role) {
  return socket.data.authenticated && socket.data.role === role;
}

module.exports = { registerHandlers };