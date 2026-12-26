/* Игровая логика 2048 без работы с DOM. */
const Game = (function () {
  'use strict';

  const SIZE = 4;
  const CHANCE_OF_TWO = 0.9;
  const CASCADE_MERGES = true;

  function createEmptyGrid() {
    let grid = [];
    for (let row = 0; row < SIZE; row++) {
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
    let cells = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        if (grid[row][col] === 0) {
          cells.push({ row: row, col: col });
        }
      }
    }
    return cells;
  }

  /* Добавляет count плиток (2 или 4) в случайные свободные клетки. */
  function spawnTiles(grid, count, rng) {
    let random = rng || Math.random;
    let next = cloneGrid(grid);
    let empty = getEmptyCells(next);
    let spawned = [];
    let amount = Math.min(count, empty.length);

    for (let i = 0; i < amount; i++) {
      let index = Math.floor(random() * empty.length);
      let cell = empty.splice(index, 1)[0];
      let value = random() < CHANCE_OF_TWO ? 2 : 4;
      next[cell.row][cell.col] = value;
      spawned.push({ row: cell.row, col: cell.col, value: value });
    }

    return { grid: next, spawned: spawned };
  }

  /* Возвращает линии поля в порядке обхода от края движения. */
  function getLines(direction) {
    let lines = [];
    let row;
    let col;
    let step;
    let line;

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
    let groups = [];
    let i;

    for (i = 0; i < line.length; i++) {
      let cell = line[i];
      let value = grid[cell.row][cell.col];
      if (value !== 0) {
        groups.push({
          value: value,
          cells: [{ row: cell.row, col: cell.col, value: value }]
        });
      }
    }

    let changed;
    do {
      changed = false;
      let mergedGroups = [];

      for (i = 0; i < groups.length; i++) {
        let current = groups[i];
        let following = groups[i + 1];

        if (following && current.value === following.value) {
          let mergedValue = current.value * 2;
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

    for (let slot = 0; slot < groups.length; slot++) {
      let target = line[slot];
      let group = groups[slot];
      let isMerged = group.cells.length > 1;

      nextGrid[target.row][target.col] = group.value;

      if (isMerged) {
        result.mergedCells.push({
          row: target.row,
          col: target.col,
          value: group.value
        });
      }

      for (let cellIndex = 0; cellIndex < group.cells.length; cellIndex++) {
        let source = group.cells[cellIndex];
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
    let lines = getLines(direction);
    let result = {
      grid: createEmptyGrid(),
      gained: 0,
      moved: false,
      moves: [],
      mergedCells: []
    };

    for (let i = 0; i < lines.length; i++) {
      collapseLine(grid, lines[i], result.grid, result);
    }

    return result;
  }

  function canMove(grid) {
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        let value = grid[row][col];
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
