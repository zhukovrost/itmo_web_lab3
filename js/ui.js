var UI = (function () {
  'use strict';

  var SIZE = 4;
  var ANIMATION_MS = 130;
  var els = {};
  var tilesByCell = {};

  function cellKey(row, col) {
    return row + ',' + col;
  }

  function init() {
    els.body = document.body;
    els.board = document.getElementById('board');
    els.boardCells = document.getElementById('board-cells');
    els.tileLayer = document.getElementById('tile-layer');
    els.score = document.getElementById('score');
    els.best = document.getElementById('best');
    els.gameOver = document.getElementById('game-over');
    els.gameOverScore = document.getElementById('game-over-score');
    els.recordForm = document.getElementById('record-form');
    els.recordSaved = document.getElementById('record-saved');
    els.recordError = document.getElementById('record-error');
    els.playerName = document.getElementById('player-name');
    els.restartGame = document.getElementById('restart-game');
    els.undo = document.getElementById('undo');
    els.mobileControls = document.getElementById('mobile-controls');
    els.leaderboard = document.getElementById('leaderboard');
    els.leaderboardBody = document.getElementById('leaderboard-body');
    els.leaderboardEmpty = document.getElementById('leaderboard-empty');
    els.openLeaderboard = document.getElementById('open-leaderboard');
    els.closeLeaderboard = document.getElementById('close-leaderboard');

    if (els.mobileControls) {
      els.mobileControls.hidden = false;
    }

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

  function makeCellSet(cells) {
    var set = {};
    if (!cells) return set;
    for (var i = 0; i < cells.length; i++) {
      set[cellKey(cells[i].row, cells[i].col)] = true;
    }
    return set;
  }

  function createTile(row, col, value, mergedCells, newCells) {
    var key = cellKey(row, col);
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
    if (mergedCells[key]) {
      inner.classList.add('tile__inner--merged');
    }
    if (newCells[key]) {
      inner.classList.add('tile__inner--new');
    }

    tile.appendChild(inner);
    tilesByCell[key] = tile;
    return tile;
  }

  function renderState(state, options) {
    if (!els.tileLayer) return;

    options = options || {};
    var mergedCells = makeCellSet(options.mergedCells);
    var newCells = makeCellSet(options.spawned);

    tilesByCell = {};
    els.tileLayer.textContent = '';

    var fragment = document.createDocumentFragment();
    for (var row = 0; row < SIZE; row++) {
      for (var col = 0; col < SIZE; col++) {
        var value = state.grid[row][col];
        if (value !== 0) {
          fragment.appendChild(
            createTile(row, col, value, mergedCells, newCells)
          );
        }
      }
    }
    els.tileLayer.appendChild(fragment);
  }

  function getWindow() {
    return typeof window !== 'undefined' ? window : null;
  }

  function renderInstant(state) {
    if (els.board) {
      els.board.classList.add('board--no-anim');
    }

    renderState(state);

    var win = getWindow();
    var raf = win && win.requestAnimationFrame
      ? win.requestAnimationFrame.bind(win)
      : function (fn) { return setTimeout(fn, 0); };

    raf(function () {
      raf(function () {
        if (els.board) {
          els.board.classList.remove('board--no-anim');
        }
      });
    });
  }

  function prefersReducedMotion() {
    var win = getWindow();
    return !!(win && win.matchMedia &&
      win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /*
   * Двигает существующие плитки по событиям хода и вызывает onDone,
   * когда все transitionend получены или сработал страховочный таймер.
   */
  function animateMove(moves, onDone) {
    if (!els.tileLayer) {
      onDone();
      return;
    }

    var moving = 0;

    for (var i = 0; i < moves.length; i++) {
      var move = moves[i];
      if (move.from.row === move.to.row && move.from.col === move.to.col) {
        continue;
      }

      var tile = tilesByCell[cellKey(move.from.row, move.from.col)];
      if (!tile) continue;

      tile.style.setProperty('--x', String(move.to.col));
      tile.style.setProperty('--y', String(move.to.row));
      moving++;
    }

    if (moving === 0 || prefersReducedMotion()) {
      onDone();
      return;
    }

    var finished = false;
    var timer = setTimeout(finish, ANIMATION_MS + 60);

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      els.tileLayer.removeEventListener('transitionend', onTransitionEnd);
      onDone();
    }

    function onTransitionEnd(event) {
      if (event.propertyName !== 'transform') return;
      moving--;
      if (moving <= 0) finish();
    }

    els.tileLayer.addEventListener('transitionend', onTransitionEnd);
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

  function formatDate(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('ru-RU');
  }

  function renderLeaderboard(records) {
    if (!els.leaderboardBody) return;

    els.leaderboardBody.textContent = '';

    if (!records || records.length === 0) {
      if (els.leaderboardEmpty) els.leaderboardEmpty.hidden = false;
      return;
    }

    if (els.leaderboardEmpty) els.leaderboardEmpty.hidden = true;

    for (var i = 0; i < records.length; i++) {
      var record = records[i];
      var row = document.createElement('tr');

      var rank = document.createElement('td');
      rank.textContent = String(i + 1);

      var name = document.createElement('td');
      name.textContent = record.name;

      var score = document.createElement('td');
      score.textContent = String(record.score);

      var date = document.createElement('td');
      date.textContent = formatDate(record.date);

      row.appendChild(rank);
      row.appendChild(name);
      row.appendChild(score);
      row.appendChild(date);
      els.leaderboardBody.appendChild(row);
    }
  }

  function openLeaderboard(records) {
    if (!els.leaderboard) return;

    renderLeaderboard(records);

    if (!els.leaderboard.open) {
      if (typeof els.leaderboard.showModal === 'function') {
        els.leaderboard.showModal();
      } else {
        els.leaderboard.setAttribute('open', '');
      }
    }

    if (els.body) els.body.classList.add('modal-open');
  }

  function closeLeaderboard() {
    if (!els.leaderboard) return;

    if (typeof els.leaderboard.close === 'function') {
      els.leaderboard.close();
    } else {
      els.leaderboard.removeAttribute('open');
    }

    if (els.body) els.body.classList.remove('modal-open');
    if (els.openLeaderboard && els.openLeaderboard.focus) {
      els.openLeaderboard.focus();
    }
  }

  function showRecordError() {
    if (els.recordError) els.recordError.hidden = false;
    if (els.playerName && els.playerName.focus) els.playerName.focus();
  }

  function hideRecordError() {
    if (els.recordError) els.recordError.hidden = true;
  }

  function showSavedMessage() {
    if (els.recordForm) els.recordForm.hidden = true;
    if (els.recordError) els.recordError.hidden = true;
    if (els.recordSaved) els.recordSaved.hidden = false;
    if (els.restartGame && els.restartGame.focus) els.restartGame.focus();
  }

  function showGameOver(state) {
    if (!els.gameOver) return;

    if (els.gameOverScore) {
      els.gameOverScore.textContent = String(state.score);
    }

    els.gameOver.hidden = false;
    if (els.body) els.body.classList.add('is-gameover');

    if (state.recordSaved) {
      showSavedMessage();
      return;
    }

    if (els.recordForm) els.recordForm.hidden = false;
    if (els.recordSaved) els.recordSaved.hidden = true;
    hideRecordError();

    if (els.playerName) {
      els.playerName.value = '';
      if (els.playerName.focus) els.playerName.focus();
    }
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
    renderInstant: renderInstant,
    animateMove: animateMove,
    setScore: setScore,
    setControlsEnabled: setControlsEnabled,
    renderLeaderboard: renderLeaderboard,
    openLeaderboard: openLeaderboard,
    closeLeaderboard: closeLeaderboard,
    showRecordError: showRecordError,
    hideRecordError: hideRecordError,
    showSavedMessage: showSavedMessage,
    showGameOver: showGameOver,
    hideGameOver: hideGameOver,
    updateControlsVisibility: updateControlsVisibility
  };
})();
