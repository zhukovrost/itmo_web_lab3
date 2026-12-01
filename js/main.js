(function () {
  'use strict';

  var DIRECTIONS = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right'
  };

  var state = null;
  var bestScore = 0;
  var history = null;
  var isAnimating = false;

  function updateScore() {
    if (state.score > bestScore) {
      bestScore = state.score;
    }
    UI.setScore(state.score, bestScore);
  }

  function updateUndoButton() {
    var canUndo = !!state && !!history &&
      state.status === 'playing' && !isAnimating;
    UI.setControlsEnabled({ undo: canUndo });
  }

  function newGame() {
    if (isAnimating) return;

    var started = Game.spawnTiles(Game.createEmptyGrid(), 2);

    state = {
      grid: started.grid,
      score: 0,
      status: 'playing'
    };
    history = null;

    UI.hideGameOver();
    UI.renderInstant(state);
    updateScore();
    UI.updateControlsVisibility(state);
    updateUndoButton();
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
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing' || isAnimating) return;

    var result = Game.moveGrid(state.grid, direction);
    if (!result.moved) return;

    history = {
      grid: Game.cloneGrid(state.grid),
      score: state.score
    };
    isAnimating = true;
    updateUndoButton();

    state.grid = result.grid;
    state.score += result.gained;

    var spawnCount = Math.random() < 0.1 ? 2 : 1;
    var spawnResult = Game.spawnTiles(state.grid, spawnCount);
    state.grid = spawnResult.grid;

    if (Game.isGameOver(state.grid)) {
      state.status = 'gameover';
      history = null;
    }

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

  function onKeyDown(event) {
    var direction = DIRECTIONS[event.key];
    if (!direction || event.repeat) return;

    var tagName = event.target && event.target.tagName;
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return;
    if (document.body.classList.contains('modal-open')) return;
    if (!state || state.status !== 'playing') return;

    event.preventDefault();

    if (isAnimating) return;
    applyMove(direction);
  }

  function bindEvents() {
    document.addEventListener('keydown', onKeyDown);

    var newGameButton = document.getElementById('new-game');
    if (newGameButton) {
      newGameButton.addEventListener('click', newGame);
    }

    var restartButton = document.getElementById('restart-game');
    if (restartButton) {
      restartButton.addEventListener('click', newGame);
    }

    var undoButton = document.getElementById('undo');
    if (undoButton) {
      undoButton.addEventListener('click', undo);
    }

    var recordForm = document.getElementById('record-form');
    if (recordForm) {
      recordForm.addEventListener('submit', function (event) {
        event.preventDefault(); // сохранение рекорда — в следующем коммите
      });
    }
  }

  function init() {
    UI.init();
    bindEvents();
    newGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
