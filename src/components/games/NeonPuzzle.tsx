import * as React from "react";
import { Check, RotateCcw, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const GRID_SIZE = 6;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;

const levels = [
  { name: "First Pulse", target: 33, top: [1, 3, 5, 1, 3, 5], bottom: [2, 4, 6, 2, 4, 6] },
  { name: "Color Shift", target: 30, top: [3, 5, 1, 6, 2, 4], bottom: [4, 6, 2, 5, 1, 3] },
  { name: "Prism Circuit", target: 27, top: [6, 2, 4, 5, 1, 3], bottom: [3, 1, 5, 4, 2, 6] },
  { name: "Deep Signal", target: 24, top: [2, 4, 6, 3, 5, 1], bottom: [1, 5, 3, 6, 4, 2] },
  { name: "Neon Finale", target: 21, top: [5, 1, 3, 4, 6, 2], bottom: [6, 2, 4, 1, 3, 5] },
];

const colorNames = ["", "cyan", "pink", "violet", "lime", "amber", "blue"];
type Level = (typeof levels)[number];

function createBoard(level: Level): number[] {
  return Array.from({ length: CELL_COUNT }, (_, index) => {
    const row = Math.floor(index / GRID_SIZE);
    const column = index % GRID_SIZE;
    return row < GRID_SIZE / 2 ? level.top[column] : level.bottom[column];
  });
}

function getGroup(board: number[], startIndex: number): number[] {
  const color = board[startIndex];
  if (!color) return [];

  const group = new Set([startIndex]);
  const pending = [startIndex];
  while (pending.length > 0) {
    const index = pending.pop();
    if (index === undefined) continue;

    const row = Math.floor(index / GRID_SIZE);
    const column = index % GRID_SIZE;
    const neighbors = [
      row > 0 ? index - GRID_SIZE : -1,
      row < GRID_SIZE - 1 ? index + GRID_SIZE : -1,
      column > 0 ? index - 1 : -1,
      column < GRID_SIZE - 1 ? index + 1 : -1,
    ];

    for (const neighbor of neighbors) {
      if (neighbor >= 0 && board[neighbor] === color && !group.has(neighbor)) {
        group.add(neighbor);
        pending.push(neighbor);
      }
    }
  }
  return [...group];
}

function applyGravity(board: number[]): number[] {
  const nextBoard = Array.from({ length: CELL_COUNT }, () => 0);
  for (let column = 0; column < GRID_SIZE; column += 1) {
    let writeRow = GRID_SIZE - 1;
    for (let row = GRID_SIZE - 1; row >= 0; row -= 1) {
      const value = board[row * GRID_SIZE + column];
      if (value !== 0) {
        nextBoard[writeRow * GRID_SIZE + column] = value;
        writeRow -= 1;
      }
    }
  }
  return nextBoard;
}

const NeonPuzzle = () => {
  const [levelIndex, setLevelIndex] = React.useState(0);
  const [board, setBoard] = React.useState(() => createBoard(levels[0]));
  const [selected, setSelected] = React.useState<number[]>([]);
  const [remaining, setRemaining] = React.useState(CELL_COUNT);
  const [score, setScore] = React.useState(0);
  const [moves, setMoves] = React.useState(0);
  const [combo, setCombo] = React.useState(0);
  const [complete, setComplete] = React.useState(false);
  const [notice, setNotice] = React.useState("Choose a glowing group of at least 3 matching blocks.");
  const level = levels[levelIndex];
  const selectedSet = React.useMemo(() => new Set(selected), [selected]);

  const resetLevel = React.useCallback(() => {
    setBoard(createBoard(levels[levelIndex]));
    setSelected([]);
    setRemaining(CELL_COUNT);
    setMoves(0);
    setCombo(0);
    setComplete(false);
    setNotice("Choose a glowing group of at least 3 matching blocks.");
  }, [levelIndex]);

  const newGame = React.useCallback(() => {
    setLevelIndex(0);
    setBoard(createBoard(levels[0]));
    setSelected([]);
    setRemaining(CELL_COUNT);
    setScore(0);
    setMoves(0);
    setCombo(0);
    setComplete(false);
    setNotice("Choose a glowing group of at least 3 matching blocks.");
  }, []);

  const chooseGroup = React.useCallback(
    (index: number) => {
      if (complete || board[index] === 0) return;
      const group = getGroup(board, index);
      if (group.length < 3) {
        setSelected([]);
        setNotice("That signal is too small. Select a connected group of 3 or more.");
        return;
      }
      setSelected(group);
      setNotice(`${group.length} connected ${colorNames[board[index]]} blocks selected.`);
    },
    [board, complete],
  );

  const clearGroup = React.useCallback(() => {
    if (complete || selected.length < 3) return;
    const nextBoard = [...board];
    selected.forEach((index) => {
      nextBoard[index] = 0;
    });
    const settledBoard = applyGravity(nextBoard);
    const nextRemaining = settledBoard.filter((cell) => cell !== 0).length;
    const nextCombo = combo + 1;
    const basePoints = selected.length * 10;
    const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 25 : 0;
    const completionBonus = nextRemaining <= level.target
      ? Math.max(0, level.target - nextRemaining) * 25
      : 0;

    setBoard(settledBoard);
    setSelected([]);
    setRemaining(nextRemaining);
    setMoves((current) => current + 1);
    setCombo(nextCombo);
    setScore((current) => current + basePoints + comboBonus + completionBonus);

    if (nextRemaining <= level.target) {
      setComplete(true);
      setNotice(`Signal synchronized! ${completionBonus} bonus points earned.`);
    } else {
      setNotice(`${selected.length} blocks cleared. Keep going — reach ${level.target} or fewer.`);
    }
  }, [board, combo, complete, level.target, selected]);

  const nextLevel = React.useCallback(() => {
    const nextIndex = (levelIndex + 1) % levels.length;
    setLevelIndex(nextIndex);
    setBoard(createBoard(levels[nextIndex]));
    setSelected([]);
    setRemaining(CELL_COUNT);
    setMoves(0);
    setCombo(0);
    setComplete(false);
    setNotice("Choose a glowing group of at least 3 matching blocks.");
  }, [levelIndex]);

  const grid = board.map((color, index) => {
    const row = Math.floor(index / GRID_SIZE) + 1;
    const column = (index % GRID_SIZE) + 1;
    const isSelected = selectedSet.has(index);
    return (
      <button
        key={index}
        type="button"
        className={`neon-tile${color ? "" : " is-empty"}${isSelected ? " is-selected" : ""}`}
        data-color={color || undefined}
        onClick={() => chooseGroup(index)}
        disabled={color === 0 || complete}
        aria-label={
          color
            ? `Row ${row}, column ${column}: ${colorNames[color]} block${isSelected ? ", selected" : ""}`
            : `Row ${row}, column ${column}: empty`
        }
        aria-pressed={isSelected}
      >
        {color > 0 && <span aria-hidden="true" />}
      </button>
    );
  });

  return (
    <section className="neon-puzzle-shell" aria-label="Neon Puzzle block-matching game">
      <div className="neon-puzzle-header">
        <div>
          <p className="courier-eyebrow">LEVEL {levelIndex + 1} OF {levels.length}</p>
          <h2>{level.name}</h2>
        </div>
        <div className="neon-puzzle-stats" aria-live="polite">
          <div><strong>{score.toLocaleString()}</strong><span>Score</span></div>
          <div><strong>{remaining}<small> / {level.target}</small></strong><span>Left / target</span></div>
          <div><strong>{moves}</strong><span>Clears</span></div>
        </div>
      </div>

      <p className="neon-puzzle-status" role="status" aria-live="polite">
        <span className={complete ? "is-complete" : ""} aria-hidden="true" />
        {notice}
      </p>

      <div
        className="neon-puzzle-grid"
        role="group"
        aria-label={`${level.name}, ${GRID_SIZE} by ${GRID_SIZE} block grid`}
      >
        {grid}
      </div>

      <div className="neon-puzzle-actions">
        <p>Tap a group of 3+ connected matching blocks, then clear it. Blocks above fall down.</p>
        <div>
          <Button variant="outline" onClick={resetLevel} disabled={complete}>
            <RotateCcw aria-hidden="true" /> Reset level
          </Button>
          <Button variant="outline" onClick={newGame}>
            <RotateCcw aria-hidden="true" /> New game
          </Button>
          {selected.length >= 3 && !complete && (
            <Button className="neon-clear-button" onClick={clearGroup}>
              <Zap aria-hidden="true" /> Clear {selected.length}
            </Button>
          )}
        </div>
      </div>

      {complete && (
        <div className="neon-puzzle-complete" role="status">
          <div className="neon-complete-icon"><Check aria-hidden="true" /></div>
          <div>
            <h3>{levelIndex === levels.length - 1 ? "All signals synchronized!" : "Level synchronized!"}</h3>
            <p>
              {remaining} blocks left · {moves} {moves === 1 ? "clear" : "clears"} · {score.toLocaleString()} points
            </p>
          </div>
          <Button onClick={nextLevel}>
            <Sparkles aria-hidden="true" />
            {levelIndex === levels.length - 1 ? "Play again" : "Next level"}
          </Button>
        </div>
      )}
    </section>
  );
};

export default NeonPuzzle;
