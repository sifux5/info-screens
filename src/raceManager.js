const { state, initLapData } = require('./state');

const RACE_DURATION = process.env.RACE_DURATION
  ? parseInt(process.env.RACE_DURATION)
  : 600;

function startRace(io) {
  const session = state.sessions[0];
  if (!session) return;

  state.currentSession = session;
  state.sessions.shift();
  state.raceMode = 'safe';
  state.timeRemaining = RACE_DURATION;

  initLapData(session);

  io.emit('stateUpdate', getPublicState());

  state.timerInterval = setInterval(() => {
    state.timeRemaining--;

    io.emit('timerUpdate', { timeRemaining: state.timeRemaining });

    if (state.timeRemaining <= 0) {
      changeMode('finish', io);
    }
  }, 1000);
}

function changeMode(mode, io) {
  if (state.raceMode === 'finish') return;

  state.raceMode = mode;

  if (mode === 'finish') {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }

  io.emit('stateUpdate', getPublicState());
}

function recordLap(carNumber, io) {
  const lapEntry = state.lapData[carNumber];
  if (!lapEntry) return;

  const now = Date.now();

  if (lapEntry.lastCrossing === null) {
    lapEntry.lastCrossing = now;
    lapEntry.laps = 1;
  } else {
    const lapTime = now - lapEntry.lastCrossing;
    lapEntry.lastCrossing = now;
    lapEntry.laps++;

    if (lapEntry.fastestLap === null || lapTime < lapEntry.fastestLap) {
      lapEntry.fastestLap = lapTime;
    }
  }

  io.emit('stateUpdate', getPublicState());
}

function endSession(io) {
  if (state.raceMode !== 'finish') return;

  state.currentSession = null;
  state.raceMode = 'danger';
  state.timeRemaining = 0;
  state.lapData = {};

  io.emit('stateUpdate', getPublicState());
}

function getPublicState() {
  return {
    sessions: state.sessions,
    currentSession: state.currentSession,
    raceMode: state.raceMode,
    timeRemaining: state.timeRemaining,
    lapData: state.lapData
  };
}

module.exports = { startRace, changeMode, recordLap, endSession, getPublicState };