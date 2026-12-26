const Storage = (function () {
  'use strict';

  const STATE_KEY = 'game2048:state:v1';
  const LEADERBOARD_KEY = 'game2048:leaderboard:v1';
  const VERSION = 1;
  const MAX_RECORDS = 10;
  const MAX_NAME_LENGTH = 20;

  let availabilityChecked = false;
  let availableStorage = null;
  let memoryLeaderboard = [];
  let onError = null;

  function reportError(message) {
    if (typeof onError === 'function') {
      onError(message);
    }
  }

  function getStorage() {
    if (availabilityChecked) return availableStorage;
    availabilityChecked = true;

    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;

      let testKey = '__2048_storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      availableStorage = window.localStorage;
    } catch (error) {
      availableStorage = null;
      reportError('Хранилище недоступно: прогресс и рекорды не сохранятся.');
    }

    return availableStorage;
  }

  function safeGet(key) {
    let storage = getStorage();
    if (!storage) return null;
    try {
      return storage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeSet(key, value) {
    let storage = getStorage();
    if (!storage) return;
    try {
      storage.setItem(key, value);
    } catch (error) {
      availableStorage = null;
      reportError('Не удалось сохранить прогресс: хранилище недоступно.');
    }
  }

  function safeRemove(key) {
    let storage = getStorage();
    if (!storage) return;
    try {
      storage.removeItem(key);
    } catch (error) {
      reportError('Не удалось удалить сохранённые данные.');
    }
  }

  function cloneGrid(grid) {
    return grid.map(function (row) {
      return row.slice();
    });
  }

  function isPowerOfTwo(value) {
    return value >= 2 &&
      Number.isInteger(value) &&
      Number.isInteger(Math.log2(value));
  }

  function isValidGrid(grid) {
    if (!Array.isArray(grid) || grid.length !== 4) return false;

    for (let row = 0; row < 4; row++) {
      if (!Array.isArray(grid[row]) || grid[row].length !== 4) return false;
      for (let col = 0; col < 4; col++) {
        let value = grid[row][col];
        if (value !== 0 && !isPowerOfTwo(value)) return false;
      }
    }

    return true;
  }

  function isValidScore(score) {
    return Number.isInteger(score) && score >= 0;
  }

  function isValidSnapshot(snapshot) {
    return !!snapshot &&
      typeof snapshot === 'object' &&
      isValidGrid(snapshot.grid) &&
      isValidScore(snapshot.score);
  }

  function isValidState(data) {
    return !!data &&
      typeof data === 'object' &&
      data.version === VERSION &&
      isValidGrid(data.grid) &&
      isValidScore(data.score) &&
      (data.status === 'playing' || data.status === 'gameover') &&
      typeof data.recordSaved === 'boolean';
  }

  function normalizeSnapshot(snapshot) {
    if (!isValidSnapshot(snapshot)) return null;
    return {
      grid: cloneGrid(snapshot.grid),
      score: snapshot.score
    };
  }

  function loadState() {
    let raw = safeGet(STATE_KEY);
    if (!raw) return null;

    try {
      let data = JSON.parse(raw);
      if (!isValidState(data)) {
        safeRemove(STATE_KEY);
        return null;
      }

      return {
        grid: cloneGrid(data.grid),
        score: data.score,
        status: data.status,
        recordSaved: data.status === 'gameover' ? data.recordSaved : false,
        history: normalizeSnapshot(data.history),
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0
      };
    } catch (error) {
      safeRemove(STATE_KEY);
      return null;
    }
  }

  function saveState(state) {
    if (!state ||
        !isValidGrid(state.grid) ||
        !isValidScore(state.score) ||
        (state.status !== 'playing' && state.status !== 'gameover')) {
      return;
    }

    let data = {
      version: VERSION,
      grid: cloneGrid(state.grid),
      score: state.score,
      status: state.status,
      recordSaved: state.status === 'gameover' ? !!state.recordSaved : false,
      history: state.history ? normalizeSnapshot(state.history) : null,
      updatedAt: Date.now()
    };

    safeSet(STATE_KEY, JSON.stringify(data));
  }

  function clearState() {
    safeRemove(STATE_KEY);
  }

  function normalizeName(name) {
    return String(name || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, MAX_NAME_LENGTH);
  }

  function isValidRecord(record) {
    return !!record &&
      typeof record === 'object' &&
      typeof record.name === 'string' &&
      record.name.trim().length > 0 &&
      record.name.length <= MAX_NAME_LENGTH &&
      isValidScore(record.score) &&
      typeof record.date === 'string' &&
      !isNaN(Date.parse(record.date));
  }

  function sortRecords(records) {
    return records.slice().sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }

  function getLeaderboard() {
    if (!getStorage()) {
      return sortRecords(memoryLeaderboard.slice()).slice(0, MAX_RECORDS);
    }

    let raw = safeGet(LEADERBOARD_KEY);
    if (!raw) return [];

    try {
      let data = JSON.parse(raw);
      if (!Array.isArray(data)) {
        safeRemove(LEADERBOARD_KEY);
        return [];
      }

      let records = [];
      for (let i = 0; i < data.length; i++) {
        if (isValidRecord(data[i])) {
          records.push({
            name: data[i].name.trim(),
            score: data[i].score,
            date: data[i].date
          });
        }
      }

      return sortRecords(records).slice(0, MAX_RECORDS);
    } catch (error) {
      safeRemove(LEADERBOARD_KEY);
      return [];
    }
  }

  function addRecord(name, score) {
    let records = getLeaderboard();
    let normalized = normalizeName(name);

    if (!normalized || !isValidScore(score)) {
      return records;
    }

    records.push({
      name: normalized,
      score: score,
      date: new Date().toISOString()
    });

    records = sortRecords(records).slice(0, MAX_RECORDS);

    if (getStorage()) {
      safeSet(LEADERBOARD_KEY, JSON.stringify(records));
    } else {
      memoryLeaderboard = records.slice();
    }

    return records;
  }

  function getBestScore() {
    let records = getLeaderboard();
    return records.length ? records[0].score : 0;
  }

  return {
    setErrorHandler: function (handler) {
      onError = typeof handler === 'function' ? handler : null;
    },
    loadState: loadState,
    saveState: saveState,
    clearState: clearState,
    getLeaderboard: getLeaderboard,
    addRecord: addRecord,
    getBestScore: getBestScore
  };
})();
