/* Игровая логика 2048 без работы с DOM. */
var Game = (function () {
  'use strict';

  var SIZE = 4;
  var CHANCE_OF_TWO = 0.9;
  var CASCADE_MERGES = true;

  function createEmptyGrid() {
    var grid = [];
    for (var row = 0; row < SIZE; row++) {
      grid.push(new Array(SIZE).fill(0));
    }
    return grid;
  }

  function cloneGrid(grid) {
    return grid.map(function (row) {
      return row.slice();
    });
  }

  function getEmptyCells(grid) {
    var cells = [];
    for (var row = 0; row < SIZE; row++) {
      for (var col = 0; col < SIZE; col++) {
        if (grid[row][col] === 0) {
          cells.push({ row: row, col: col });
        }
      }
    }
    return cells;
  }

  /* Добавляет count плиток (2 или 4) в случайные свободные клетки. */
  function spawnTiles(grid, count, rng) {
    var random = rng || Math.random;
    var next = cloneGrid(grid);
    var empty = getEmptyCells(next);
    var spawned = [];
    var amount = Math.min(count, empty.length);

    for (var i = 0; i < amount; i++) {
      var index = Math.floor(random() * empty.length);
      var cell = empty.splice(index, 1)[0];
      var value = random() < CHANCE_OF_TWO ? 2 : 4;
      next[cell.row][cell.col] = value;
      spawned.push({ row: cell.row, col: cell.col, value: value });
    }

    return { grid: next, spawned: spawned };
  }

  /* Возвращает линии поля в порядке обхода от края движения. */
  function getLines(direction) {
    var lines = [];
    var row;
    var col;
    var step;
    var line;

    if (direction === 'left' || direction === 'right') {
      for (row = 0; row < SIZE; row++) {
        line = [];
        for (step = 0; step < SIZE; step++) {
          col = direction === 'left' ? step : SIZE - 1 - step;
          line.push({ row: row, col: col });
        }
        lines.push(line);
      }
      return lines;
    }

    if (direction === 'up' || direction === 'down') {
      for (col = 0; col < SIZE; col++) {
        line = [];
        for (step = 0; step < SIZE; step++) {
          row = direction === 'up' ? step : SIZE - 1 - step;
          line.push({ row: row, col: col });
        }
        lines.push(line);
      }
      return lines;
    }

    throw new Error('Неизвестное направление: ' + direction);
  }

  /*
   * Схлопывает одну линию с каскадными слияниями:
   * [4, 4, 4, 4] влево превращается в [16], а очки растут на 8 + 8 + 16.
   */
  function collapseLine(grid, line, nextGrid, result) {
    var groups = [];
    var i;

    for (i = 0; i < line.length; i++) {
      var cell = line[i];
      var value = grid[cell.row][cell.col];
      if (value !== 0) {
        groups.push({
          value: value,
          cells: [{ row: cell.row, col: cell.col, value: value }]
        });
      }
    }

    var changed;
    do {
      changed = false;
      var mergedGroups = [];

      for (i = 0; i < groups.length; i++) {
        var current = groups[i];
        var following = groups[i + 1];

        if (following && current.value === following.value) {
          var mergedValue = current.value * 2;
          result.gained += mergedValue;
          mergedGroups.push({
            value: mergedValue,
            cells: current.cells.concat(following.cells)
          });
          i++;
          changed = true;
        } else {
          mergedGroups.push(current);
        }
      }

      groups = mergedGroups;
    } while (CASCADE_MERGES && changed);

    for (var slot = 0; slot < groups.length; slot++) {
      var target = line[slot];
      var group = groups[slot];
      var isMerged = group.cells.length > 1;

      nextGrid[target.row][target.col] = group.value;

      if (isMerged) {
        result.mergedCells.push({
          row: target.row,
          col: target.col,
          value: group.value
        });
      }

      for (var cellIndex = 0; cellIndex < group.cells.length; cellIndex++) {
        var source = group.cells[cellIndex];
        result.moves.push({
          from: { row: source.row, col: source.col },
          to: { row: target.row, col: target.col },
          value: source.value,
          merged: isMerged
        });

        if (source.row !== target.row || source.col !== target.col || isMerged) {
          result.moved = true;
        }
      }
    }
  }

  function moveGrid(grid, direction) {
    var lines = getLines(direction);
    var result = {
      grid: createEmptyGrid(),
      gained: 0,
      moved: false,
      moves: [],
      mergedCells: []
    };

    for (var i = 0; i < lines.length; i++) {
      collapseLine(grid, lines[i], result.grid, result);
    }

    return result;
  }

  function canMove(grid) {
    for (var row = 0; row < SIZE; row++) {
      for (var col = 0; col < SIZE; col++) {
        var value = grid[row][col];
        if (value === 0) return true;
        if (col + 1 < SIZE && value === grid[row][col + 1]) return true;
        if (row + 1 < SIZE && value === grid[row + 1][col]) return true;
      }
    }
    return false;
  }

  function isGameOver(grid) {
    return !canMove(grid);
  }

  return {
    SIZE: SIZE,
    createEmptyGrid: createEmptyGrid,
    cloneGrid: cloneGrid,
    spawnTiles: spawnTiles,
    moveGrid: moveGrid,
    canMove: canMove,
    isGameOver: isGameOver
  };
})();
