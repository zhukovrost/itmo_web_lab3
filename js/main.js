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

  function updateScore() {
    if (state.score > bestScore) {
      bestScore = state.score;
    }
    UI.setScore(state.score, bestScore);
  }

  function newGame() {
    var started = Game.spawnTiles(Game.createEmptyGrid(), 2);

    state = {
      grid: started.grid,
      score: 0,
      status: 'playing'
    };

    UI.hideGameOver();
    UI.renderState(state);
    updateScore();
    UI.updateControlsVisibility(state);
    UI.setControlsEnabled({ undo: false });
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing') return;

    var result = Game.moveGrid(state.grid, direction);
    if (!result.moved) return;

    state.grid = result.grid;
    state.score += result.gained;

    var spawnCount = Math.random() < 0.1 ? 2 : 1;
    state.grid = Game.spawnTiles(state.grid, spawnCount).grid;

    if (Game.isGameOver(state.grid)) {
      state.status = 'gameover';
    }

    UI.renderState(state);
    updateScore();
    UI.updateControlsVisibility(state);

    if (state.status === 'gameover') {
      UI.showGameOver(state);
    }
  }

  function onKeyDown(event) {
    var direction = DIRECTIONS[event.key];
    if (!direction || event.repeat) return;

    var tagName = event.target && event.target.tagName;
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return;
    if (document.body.classList.contains('modal-open')) return;
    if (!state || state.status !== 'playing') return;

    event.preventDefault();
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
