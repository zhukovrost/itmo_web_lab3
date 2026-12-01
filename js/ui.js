var UI = (function () {
  'use strict';

  var SIZE = 4;
  var els = {};

  function init() {
    els.body = document.body;
    els.boardCells = document.getElementById('board-cells');
    els.tileLayer = document.getElementById('tile-layer');
    els.score = document.getElementById('score');
    els.best = document.getElementById('best');
    els.gameOver = document.getElementById('game-over');
    els.gameOverScore = document.getElementById('game-over-score');
    els.recordForm = document.getElementById('record-form');
    els.recordSaved = document.getElementById('record-saved');
    els.undo = document.getElementById('undo');

    if (els.boardCells && els.boardCells.children.length === 0) {
      var fragment = document.createDocumentFragment();
      for (var i = 0; i < SIZE * SIZE; i++) {
        var cell = document.createElement('div');
        cell.className = 'cell';
        fragment.appendChild(cell);
      }
      els.boardCells.appendChild(fragment);
    }
  }

  function createTile(row, col, value) {
    var tile = document.createElement('div');
    tile.className = 'tile';
    tile.style.setProperty('--x', String(col));
    tile.style.setProperty('--y', String(row));

    var inner = document.createElement('div');
    inner.className = 'tile__inner';
    inner.dataset.value = String(value);
    inner.textContent = String(value);

    if (value > 2048) {
      inner.classList.add('tile__inner--super');
    }

    tile.appendChild(inner);
    return tile;
  }

  function renderState(state) {
    if (!els.tileLayer) return;

    els.tileLayer.textContent = '';

    var fragment = document.createDocumentFragment();
    for (var row = 0; row < SIZE; row++) {
      for (var col = 0; col < SIZE; col++) {
        var value = state.grid[row][col];
        if (value !== 0) {
          fragment.appendChild(createTile(row, col, value));
        }
      }
    }
    els.tileLayer.appendChild(fragment);
  }

  function setScore(score, best) {
    if (els.score) els.score.textContent = String(score);
    if (els.best) els.best.textContent = String(best);
  }

  function setControlsEnabled(options) {
    if (els.undo) {
      els.undo.disabled = !options.undo;
    }
  }

  function showGameOver(state) {
    if (!els.gameOver) return;

    if (els.gameOverScore) {
      els.gameOverScore.textContent = String(state.score);
    }

    if (els.recordForm) els.recordForm.hidden = true;
    if (els.recordSaved) els.recordSaved.hidden = true;

    els.gameOver.hidden = false;
    if (els.body) els.body.classList.add('is-gameover');
  }

  function hideGameOver() {
    if (!els.gameOver) return;
    els.gameOver.hidden = true;
    if (els.body) els.body.classList.remove('is-gameover');
  }

  function updateControlsVisibility(state) {
    if (!els.body) return;
    els.body.classList.toggle('is-gameover', state.status === 'gameover');
  }

  return {
    init: init,
    renderState: renderState,
    setScore: setScore,
    setControlsEnabled: setControlsEnabled,
    showGameOver: showGameOver,
    hideGameOver: hideGameOver,
    updateControlsVisibility: updateControlsVisibility
  };
})();
