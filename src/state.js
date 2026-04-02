const state = {
  sessions: [],
  currentSession: null,
  raceMode: 'danger',
  timeRemaining: 0,
  timerInterval: null,
  lapData: {}
};

function getNextCarNumber(session) {
  const usedCars = session.drivers.map(d => d.car);
  for (let i = 1; i <= 8; i++) {
    if (!usedCars.includes(i)) return i;
  }
  return null;
}

function getNextSessionId() {
  if (state.sessions.length === 0) return 1;
  return Math.max(...state.sessions.map(s => s.id)) + 1;
}

function initLapData(session) {
  state.lapData = {};
  session.drivers.forEach(driver => {
    state.lapData[driver.car] = {
      laps: 0,
      fastestLap: null,
      lastCrossing: null
    };
  });
}

module.exports = { state, getNextCarNumber, getNextSessionId, initLapData };