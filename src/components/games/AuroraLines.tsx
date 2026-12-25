import * as React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Lightbulb,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Point = { x: number; y: number };
type Level = {
  name: string;
  hint: string;
  rows: string[];
  solution: string;
};
type Board = {
  width: number;
  height: number;
  walls: Set<string>;
  start: Point;
  destination: Point;
};

const levels: Level[] = [
  {
    name: "First Glow",
    hint: "Follow the open channel down, then cross to the beacon.",
    rows: [
      "#######",
      "#S....#",
      "#.##..#",
      "#...#.#",
      "#.#...#",
      "#....D#",
      "#######",
    ],
    solution: "DDDDRRRR",
  },
  {
    name: "Forked Current",
    hint: "The center opens into a narrow passage. Stay between the ice walls.",
    rows: [
      "#######",
      "#S#...#",
      "#.#.#.#",
      "#...#.#",
      "###.#.#",
      "#....D#",
      "#######",
    ],
    solution: "DDRRDDRR",
  },
  {
    name: "Ice Bridge",
    hint: "Cross the top bridge first, then follow the lower channel east.",
    rows: [
      "#######",
      "#S....#",
      "###.#.#",
      "#...#.#",
      "#.#.###",
      "#....D#",
      "#######",
    ],
    solution: "RRDDDDRR",
  },
  {
    name: "Prism Bend",
    hint: "Take the left corridor to the bottom, then bend around the central wall.",
    rows: [
      "#######",
      "#S#...#",
      "#.#.#.#",
      "#.#...#",
      "#...#.#",
      "###..D#",
      "#######",
    ],
    solution: "DDDRRDRR",
  },
  {
    name: "Long Aurora",
    hint: "The beacon is tucked at the far end of the winding lower corridor.",
    rows: [
      "########",
      "#S.....#",
      "###.##.#",
      "#...#..#",
      "#.###..#",
      "#......#",
      "####.#D#",
      "########",
    ],
    solution: "RRRRRDDDDD",
  },
];

const keyOf = ({ x, y }: Point) => `${x},${y}`;
const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const directions = [
  { key: "ArrowUp", dx: 0, dy: -1 },
  { key: "ArrowDown", dx: 0, dy: 1 },
  { key: "ArrowLeft", dx: -1, dy: 0 },
  { key: "ArrowRight", dx: 1, dy: 0 },
];
const keyDirections: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
};

function makeBoard(level: Level): Board {
  const width = Math.max(...level.rows.map((row) => row.length));
  const walls = new Set<string>();
  const starts: Point[] = [];
  const destinations: Point[] = [];

  level.rows.forEach((row, y) => {
    for (let x = 0; x < width; x += 1) {
      const tile = row[x] ?? "#";
      const point = { x, y };
      if (tile === "#") walls.add(keyOf(point));
      if (tile === "S") starts.push(point);
      if (tile === "D") destinations.push(point);
    }
  });

  if (starts.length !== 1 || destinations.length !== 1) {
    throw new Error(`Invalid level endpoints: ${level.name}`);
  }

  const board = {
    width,
    height: level.rows.length,
    walls,
    start: starts[0],
    destination: destinations[0],
  };
  const solution = solutionPath(level, board);
  if (!samePoint(solution[solution.length - 1], board.destination)) {
    throw new Error(`Level solution does not reach destination: ${level.name}`);
  }

  return board;
}

function solutionPath(level: Level, board: Board): Point[] {
  const path = [{ ...board.start }];
  for (const step of level.solution) {
    const direction = keyDirections[
      ({ U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight" } as const)[step]
    ];
    if (!direction) throw new Error(`Invalid solution step in ${level.name}`);
    const previous = path[path.length - 1];
    const next = { x: previous.x + direction.x, y: previous.y + direction.y };
    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x >= board.width ||
      next.y >= board.height ||
      board.walls.has(keyOf(next)) ||
      path.some((point) => samePoint(point, next))
    ) {
      throw new Error(`Invalid solution path in ${level.name}`);
    }
    path.push(next);
  }
  return path;
}

const AuroraLines = () => {
  const [levelIndex, setLevelIndex] = React.useState(0);
  const [path, setPath] = React.useState<Point[]>(() => [
    { ...makeBoard(levels[0]).start },
  ]);
  const [won, setWon] = React.useState(false);
  const [hintPoint, setHintPoint] = React.useState<Point | null>(null);
  const [notice, setNotice] = React.useState("");
  const board = React.useMemo(() => makeBoard(levels[levelIndex]), [levelIndex]);
  const level = levels[levelIndex];
  const current = path[path.length - 1];

  const resetLevel = React.useCallback(() => {
    setPath([{ ...makeBoard(levels[levelIndex]).start }]);
    setWon(false);
    setHintPoint(null);
    setNotice("");
  }, [levelIndex]);

  const extendPath = React.useCallback(
    (point: Point) => {
      if (won) return;

      const existingIndex = path.findIndex((step) => samePoint(step, point));
      if (existingIndex !== -1) {
        if (existingIndex < path.length - 1) {
          setPath(path.slice(0, existingIndex + 1));
          setHintPoint(null);
          setNotice("");
        }
        return;
      }

      const isAdjacent =
        Math.abs(current.x - point.x) + Math.abs(current.y - point.y) === 1;
      if (!isAdjacent || board.walls.has(keyOf(point))) return;
      if (path.some((step) => samePoint(step, point))) return;

      if (samePoint(point, board.destination)) {
        setPath([...path, point]);
        setWon(true);
        setHintPoint(null);
        setNotice("");
        return;
      }

      setPath([...path, point]);
      setHintPoint(null);
      setNotice("");
    },
    [board, current, path, won],
  );

  const undo = React.useCallback(() => {
    if (won || path.length <= 1) return;
    setPath(path.slice(0, -1));
    setHintPoint(null);
    setNotice("");
  }, [path, won]);

  const selectLevel = React.useCallback((nextIndex: number) => {
    setLevelIndex(nextIndex);
    setPath([{ ...makeBoard(levels[nextIndex]).start }]);
    setWon(false);
    setHintPoint(null);
    setNotice("");
  }, []);

  const showHint = React.useCallback(() => {
    if (won) return;
    const solution = solutionPath(level, board);
    const followsSolution = path.every((point, index) =>
      samePoint(point, solution[index]),
    );
    if (!followsSolution) {
      setHintPoint(null);
      setNotice("Your route has wandered off the hint path. Undo or reset to use a hint.");
      return;
    }
    setHintPoint(solution[path.length]);
    setNotice("The next glowing tile is on the route to the beacon.");
  }, [board, level, path, won]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
          (target.tagName === "BUTTON" &&
            !target.closest(".aurora-board, .aurora-touch-controls")))
      ) {
        return;
      }
      const direction = keyDirections[event.key] ?? keyDirections[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        if (!event.repeat) {
          extendPath({ x: current.x + direction.x, y: current.y + direction.y });
        }
      } else if (event.key === "Backspace") {
        event.preventDefault();
        undo();
      } else if (event.key.toLowerCase() === "r") {
        resetLevel();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, extendPath, resetLevel, undo]);

  const grid = Array.from({ length: board.height }, (_, y) =>
    Array.from({ length: board.width }, (_, x) => {
      const point = { x, y };
      const pointKey = keyOf(point);
      const isPath = path.some((step) => samePoint(step, point));
      const isCurrent = samePoint(current, point);
      const isStart = samePoint(board.start, point);
      const isDestination = samePoint(board.destination, point);
      const isHint = hintPoint !== null && samePoint(hintPoint, point);
      const isWall = board.walls.has(pointKey);

      return (
        <button
          key={pointKey}
          type="button"
          className={[
            "aurora-tile",
            isWall ? "aurora-wall" : "aurora-floor",
            isPath ? "aurora-path" : "",
            isCurrent ? "aurora-current" : "",
            isHint ? "aurora-hint" : "",
            isStart ? "aurora-start" : "",
            isDestination ? "aurora-destination" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => extendPath(point)}
          disabled={won || isWall}
          aria-label={
            isStart
              ? "Aurora source"
              : isDestination
                ? "Beacon destination"
                : isWall
                  ? "Ice wall"
                  : isCurrent
                    ? "Current route endpoint"
                    : isPath
                      ? "Route tile"
                      : "Open ice"
          }
          aria-pressed={isPath}
        >
          {isStart && <span aria-hidden="true">✦</span>}
          {isDestination && <span aria-hidden="true">{won ? "✓" : "◆"}</span>}
        </button>
      );
    }),
  );

  return (
    <section className="aurora-shell" aria-label="Aurora Lines game">
      <div className="courier-gamebar">
        <div>
          <p className="courier-eyebrow">ROUTE {levelIndex + 1} OF {levels.length}</p>
          <h2>{level.name}</h2>
        </div>
        <div className="courier-stats" aria-live="polite">
          <div><strong>{path.length - 1}</strong><span>Steps</span></div>
          <div><strong>{level.solution.length}</strong><span>Route par</span></div>
        </div>
      </div>

      <div className="courier-status" aria-live="polite">
        <span className={won ? "courier-status-dot is-ready" : "courier-status-dot"} />
        {won ? "Signal connected — route complete!" : level.hint}
      </div>

      <div
        className="aurora-board"
        role="grid"
        aria-label={`${level.name} route puzzle`}
        style={{ gridTemplateColumns: `repeat(${board.width}, minmax(0, 1fr))` }}
      >
        {grid}
      </div>

      <div className="courier-controls">
        <p>Extend from the endpoint with <kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd> or tap an adjacent tile.</p>
        <div className="courier-action-buttons">
          <Button variant="outline" onClick={undo} disabled={path.length <= 1 || won} aria-label="Undo route step">
            <Undo2 aria-hidden="true" /> Undo
          </Button>
          <Button variant="outline" onClick={showHint} disabled={won} aria-label="Show route hint">
            <Lightbulb aria-hidden="true" /> Hint
          </Button>
          <Button variant="outline" onClick={resetLevel} disabled={path.length === 1 && !won} aria-label="Restart route">
            <RotateCcw aria-hidden="true" /> Reset
          </Button>
        </div>
      </div>

      <div className="aurora-touch-controls" aria-label="Route movement controls">
        {directions.map(({ key, dx, dy }) => {
          const Icon =
            key === "ArrowUp"
              ? ArrowUp
              : key === "ArrowDown"
                ? ArrowDown
                : key === "ArrowLeft"
                  ? ArrowLeft
                  : ArrowRight;
          const position = key.slice(5).toLowerCase();
          return (
            <Button
              key={key}
              type="button"
              variant="outline"
              size="icon"
              className={`courier-direction courier-${position}`}
              onClick={() => extendPath({ x: current.x + dx, y: current.y + dy })}
              disabled={won}
              aria-label={`Extend route ${position}`}
            >
              <Icon aria-hidden="true" />
            </Button>
          );
        })}
      </div>

      {notice && <p className="courier-notice" role="status">{notice}</p>}

      {won && (
        <div className="courier-win" role="status">
          <div className="courier-win-icon"><Check aria-hidden="true" /></div>
          <div>
            <h3>{levelIndex === levels.length - 1 ? "All beacons connected!" : "Signal connected!"}</h3>
            <p>
              Routed in {path.length - 1} {path.length - 1 === 1 ? "step" : "steps"}
              {path.length - 1 <= level.solution.length ? " — on par!" : "."}
            </p>
          </div>
          <Button onClick={() => selectLevel((levelIndex + 1) % levels.length)}>
            {levelIndex === levels.length - 1 ? "Play again" : "Next route"}
          </Button>
        </div>
      )}
    </section>
  );
};

export default AuroraLines;
