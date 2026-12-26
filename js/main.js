(function () {
  'use strict';

  const DIRECTIONS = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right'
  };

  let state = null;
  let bestScore = 0;
  let history = null;
  let isAnimating = false;

  function refreshBest(records) {
    let list = records || Storage.getLeaderboard();
    let top = list.length ? list[0].score : 0;
    if (top > bestScore) {
      bestScore = top;
    }
  }

  function updateScore() {
    if (state.score > bestScore) {
      bestScore = state.score;
    }
    UI.setScore(state.score, bestScore);
  }

  function updateUndoButton() {
    let canUndo = !!state && !!history &&
      state.status === 'playing' && !isAnimating;
    UI.setControlsEnabled({ undo: canUndo });
  }

  function saveSession() {
    if (!state) return;

    Storage.saveState({
      grid: state.grid,
      score: state.score,
      status: state.status,
      recordSaved: state.recordSaved,
      history: history
    });
  }

  function newGame() {
    if (isAnimating) return;

    let started = Game.spawnTiles(Game.createEmptyGrid(), 2);

    state = {
      grid: started.grid,
      score: 0,
      status: 'playing',
      recordSaved: false
    };
    history = null;

    refreshBest();
    UI.hideGameOver();
    UI.renderInstant(state);
    updateScore();
    UI.updateControlsVisibility(state);
    updateUndoButton();
    saveSession();
  }

  function restoreGame() {
    let saved = Storage.loadState();

    if (!saved) {
      newGame();
      return;
    }

    state = {
      grid: saved.grid,
      score: saved.score,
      status: saved.status,
      recordSaved: saved.recordSaved
    };
    history = saved.history;

    if (state.status === 'playing' && Game.isGameOver(state.grid)) {
      state.status = 'gameover';
      history = null;
    }

    refreshBest();
    UI.hideGameOver();
    UI.renderInstant(state);
    updateScore();
    UI.updateControlsVisibility(state);
    updateUndoButton();

    if (state.status === 'gameover') {
      UI.showGameOver(state);
    }
  }

  function undo() {
    if (!state || !history || state.status !== 'playing' || isAnimating) {
      return;
    }

    state.grid = Game.cloneGrid(history.grid);
    state.score = history.score;
    state.status = 'playing';
    history = null;

    UI.hideGameOver();
    UI.renderInstant(state);
    updateScore();
    UI.updateControlsVisibility(state);
    updateUndoButton();
    saveSession();
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing' || isAnimating) return;

    let result = Game.moveGrid(state.grid, direction);
    if (!result.moved) return;

    history = {
      grid: Game.cloneGrid(state.grid),
      score: state.score
    };
    isAnimating = true;
    updateUndoButton();

    state.grid = result.grid;
    state.score += result.gained;

    let spawnCount = Math.random() < 0.1 ? 2 : 1;
    let spawnResult = Game.spawnTiles(state.grid, spawnCount);
    state.grid = spawnResult.grid;

    if (Game.isGameOver(state.grid)) {
      state.status = 'gameover';
      history = null;
    }

    saveSession();
    updateScore();
    UI.updateControlsVisibility(state);

    UI.animateMove(result.moves, function () {
      UI.renderState(state, {
        mergedCells: result.mergedCells,
        spawned: spawnResult.spawned
      });

      isAnimating = false;
      updateUndoButton();

      if (state.status === 'gameover') {
        UI.showGameOver(state);
      }
    });
  }

  function saveRecord(rawName) {
    if (!state || state.status !== 'gameover' || state.recordSaved) {
      return;
    }

    let name = String(rawName || '').trim();
    if (!name) {
      UI.showRecordError();
      return;
    }

    state.recordSaved = true;

    let records = Storage.addRecord(name, state.score);
    refreshBest(records);
    updateScore();
    saveSession();
    UI.showSavedMessage();
  }

  function onMobileDirection(direction) {
    if (document.body.classList.contains('modal-open')) return;
    if (!state || state.status !== 'playing') return;
    applyMove(direction);
  }

  function onKeyDown(event) {
    let direction = DIRECTIONS[event.key];
    if (!direction || event.repeat) return;

    let tagName = event.target && event.target.tagName;
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return;
    if (document.body.classList.contains('modal-open')) return;
    if (!state || state.status !== 'playing') return;

    event.preventDefault();

    if (isAnimating) return;
    applyMove(direction);
  }

  function bindEvents() {
    document.addEventListener('keydown', onKeyDown);

    let newGameButton = document.getElementById('new-game');
    if (newGameButton) {
      newGameButton.addEventListener('click', newGame);
    }

    let restartButton = document.getElementById('restart-game');
    if (restartButton) {
      restartButton.addEventListener('click', newGame);
    }

    let undoButton = document.getElementById('undo');
    if (undoButton) {
      undoButton.addEventListener('click', undo);
    }

    let mobileControls = document.getElementById('mobile-controls');
    if (mobileControls) {
      let mobileButtons = mobileControls.children;
      for (let i = 0; i < mobileButtons.length; i++) {
        let direction = mobileButtons[i].getAttribute('data-direction');
        if (!direction) continue;

        (function (button, dir) {
          button.addEventListener('click', function () {
            onMobileDirection(dir);
          });
        })(mobileButtons[i], direction);
      }
    }

    let openLeaderboardButton = document.getElementById('open-leaderboard');
    if (openLeaderboardButton) {
      openLeaderboardButton.addEventListener('click', function () {
        UI.openLeaderboard(Storage.getLeaderboard());
      });
    }

    let closeLeaderboardButton = document.getElementById('close-leaderboard');
    if (closeLeaderboardButton) {
      closeLeaderboardButton.addEventListener('click', UI.closeLeaderboard);
    }

    let leaderboard = document.getElementById('leaderboard');
    if (leaderboard) {
      leaderboard.addEventListener('close', function () {
        document.body.classList.remove('modal-open');
      });

      leaderboard.addEventListener('click', function (event) {
        if (event.target === leaderboard) {
          UI.closeLeaderboard();
        }
      });
    }

    let nameInput = document.getElementById('player-name');
    if (nameInput) {
      nameInput.addEventListener('input', UI.hideRecordError);
    }

    let recordForm = document.getElementById('record-form');
    if (recordForm) {
      recordForm.addEventListener('submit', function (event) {
        event.preventDefault();
        let input = document.getElementById('player-name');
        saveRecord(input ? input.value : '');
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        saveSession();
      }
    });

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pagehide', saveSession);
    }
  }

  function init() {
    UI.init();
    Storage.setErrorHandler(UI.showError);
    bindEvents();
    restoreGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
