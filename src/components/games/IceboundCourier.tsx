import * as React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Point = { x: number; y: number };
type Level = { name: string; hint: string; rows: string[] };
type Board = {
  width: number;
  height: number;
  walls: Set<string>;
  goals: Set<string>;
  exit: Point;
  player: Point;
  crates: Point[];
};
type Snapshot = { player: Point; crates: Point[] };

const levels: Level[] = [
  {
    name: "First Delivery",
    hint: "Push the crate down onto the glowing depot, then walk to the exit.",
    rows: [
      "#########",
      "#..P....#",
      "#..C....#",
      "#..G....#",
      "#....E..#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Double Drop",
    hint: "Deliver both crates. You can walk around them to line up each push.",
    rows: [
      "#########",
      "#.P.....#",
      "#.C..C..#",
      "#.......#",
      "#.G..G.E#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Crosswind",
    hint: "Route both crates to their depots, then reach the exit on the right.",
    rows: [
      "#########",
      "#.......#",
      "#.C.G...#",
      "#.#.....#",
      "#P......#",
      "#...C.GE#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Whiteout",
    hint: "The ice wall blocks a straight route. Move the crate around it to reach the depot.",
    rows: [
      "#########",
      "#.......#",
      "#.P.C...#",
      "#...#...#",
      "#...G..E#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Twin Harbor",
    hint: "Deliver both crates. Leave yourself room to get behind each one before pushing.",
    rows: [
      "#########",
      "#.......#",
      "#P.C.C..#",
      "#.......#",
      "#.G..G.E#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Switchback",
    hint: "Thread the cargo past the ice pillars. Both depots must be filled to unlock the exit.",
    rows: [
      "#########",
      "#......E#",
      "#.C.....#",
      "#.#.#...#",
      "#P.G.GC.#",
      "#.......#",
      "#########",
    ],
  },
  {
    name: "Last Light",
    hint: "Plan each push carefully around the staggered ice walls, then head for the exit.",
    rows: [
      "#########",
      "#.......#",
      "#P.C.#..#",
      "#...##..#",
      "#..G...E#",
      "#.......#",
      "#########",
    ],
  },
];

const keyOf = ({ x, y }: Point) => `${x},${y}`;
const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

function makeBoard(level: Level): Board {
  const width = Math.max(...level.rows.map((row) => row.length));
  const walls = new Set<string>();
  const goals = new Set<string>();
  const crates: Point[] = [];
  let player: Point | undefined;
  let exit: Point | undefined;

  level.rows.forEach((row, y) => {
    for (let x = 0; x < width; x += 1) {
      const tile = row[x] ?? "#";
      const point = { x, y };
      if (tile === "#") walls.add(keyOf(point));
      if (tile === "G") goals.add(keyOf(point));
      if (tile === "C") crates.push(point);
      if (tile === "P") player = point;
      if (tile === "E") exit = point;
    }
  });

  if (!player || !exit || crates.length !== goals.size) {
    throw new Error(`Invalid level data: ${level.name}`);
  }

  return { width, height: level.rows.length, walls, goals, exit, player, crates };
}

function copySnapshot(player: Point, crates: Point[]): Snapshot {
  return {
    player: { ...player },
    crates: crates.map((crate) => ({ ...crate })),
  };
}

const IceboundCourier = () => {
  const [levelIndex, setLevelIndex] = React.useState(0);
  const [board, setBoard] = React.useState(() => makeBoard(levels[0]));
  const [moves, setMoves] = React.useState(0);
  const [history, setHistory] = React.useState<Snapshot[]>([]);
  const [won, setWon] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const cratesOnGoals = board.crates.filter((crate) =>
    board.goals.has(keyOf(crate)),
  ).length;
  const delivered = cratesOnGoals === board.goals.size;

  const resetLevel = React.useCallback(() => {
    setBoard(makeBoard(levels[levelIndex]));
    setMoves(0);
    setHistory([]);
    setWon(false);
    setNotice("");
  }, [levelIndex]);

  const move = React.useCallback(
    (dx: number, dy: number) => {
      if (won) return;

      const next = { x: board.player.x + dx, y: board.player.y + dy };
      const nextKey = keyOf(next);
      if (board.walls.has(nextKey)) return;

      if (samePoint(next, board.exit) && !delivered) {
        setNotice("The exit is locked. Deliver every crate first.");
        return;
      }

      const crateIndex = board.crates.findIndex((crate) =>
        samePoint(crate, next),
      );
      let nextCrates = board.crates;

      if (crateIndex !== -1) {
        const crateDestination = { x: next.x + dx, y: next.y + dy };
        const destinationKey = keyOf(crateDestination);
        const occupied = board.crates.some((crate) =>
          samePoint(crate, crateDestination),
        );
        if (board.walls.has(destinationKey) || occupied) return;

        nextCrates = board.crates.map((crate, index) =>
          index === crateIndex ? crateDestination : crate,
        );
      }

      const snapshot = copySnapshot(board.player, board.crates);
      setHistory((previous) => [...previous, snapshot]);
      setBoard((previous) => ({
        ...previous,
        player: next,
        crates: nextCrates,
      }));
      setMoves((previous) => previous + 1);
      setNotice("");

      if (
        samePoint(next, board.exit) &&
        nextCrates.every((crate) => board.goals.has(keyOf(crate)))
      ) {
        setWon(true);
      }
    },
    [board, delivered, won],
  );

  const undo = React.useCallback(() => {
    const previous = history[history.length - 1];
    if (!previous || won) return;
    setBoard((current) => ({
      ...current,
      player: previous.player,
      crates: previous.crates,
    }));
    setHistory((current) => current.slice(0, -1));
    setMoves((current) => Math.max(0, current - 1));
    setNotice("");
  }, [history, won]);

  const selectLevel = React.useCallback((index: number) => {
    setLevelIndex(index);
    setBoard(makeBoard(levels[index]));
    setMoves(0);
    setHistory([]);
    setWon(false);
    setNotice("");
  }, []);

  const nextLevel = React.useCallback(() => {
    if (levelIndex === levels.length - 1) {
      selectLevel(0);
    } else {
      selectLevel(levelIndex + 1);
    }
  }, [levelIndex, selectLevel]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      const directions: Record<string, Point> = {
        ArrowUp: { x: 0, y: -1 },
        w: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        s: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        a: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        d: { x: 1, y: 0 },
      };
      const direction = directions[event.key] ?? directions[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        if (!event.repeat) move(direction.x, direction.y);
      } else if (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        undo();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        undo();
      } else if (event.key.toLowerCase() === "r") {
        resetLevel();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move, resetLevel, undo]);

  const renderBoard = () =>
    Array.from({ length: board.height }, (_, y) =>
      Array.from({ length: board.width }, (_, x) => {
        const point = { x, y };
        const pointKey = keyOf(point);
        const isWall = board.walls.has(pointKey);
        const isGoal = board.goals.has(pointKey);
        const crate = board.crates.some((item) => samePoint(item, point));
        const player = samePoint(board.player, point);
        const exit = samePoint(board.exit, point);

        return (
          <div
            key={pointKey}
            role="gridcell"
            aria-rowindex={y + 1}
            aria-colindex={x + 1}
            className={[
              "courier-tile",
              isWall ? "courier-wall" : "courier-floor",
              isGoal ? "courier-goal" : "",
              crate ? "courier-crate" : "",
              player ? "courier-player" : "",
              exit ? "courier-exit" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={
              isWall
                ? "Wall"
                : player
                  ? "Courier"
                  : crate
                    ? isGoal
                      ? "Delivered crate"
                      : "Crate"
                    : exit
                      ? delivered
                        ? "Unlocked exit"
                        : "Locked exit"
                      : isGoal
                        ? "Depot"
                        : "Snow"
            }
          >
            {player && <span aria-hidden="true">✦</span>}
            {crate && <span aria-hidden="true">◆</span>}
            {exit && !crate && !player && <span aria-hidden="true">{delivered ? "↗" : "▣"}</span>}
            {isGoal && !crate && !player && <span aria-hidden="true">◇</span>}
          </div>
        );
      }),
    );

  const directions = [
    { label: "Move up", icon: ArrowUp, dx: 0, dy: -1, position: "up" },
    { label: "Move left", icon: ArrowLeft, dx: -1, dy: 0, position: "left" },
    { label: "Move down", icon: ArrowDown, dx: 0, dy: 1, position: "down" },
    { label: "Move right", icon: ArrowRight, dx: 1, dy: 0, position: "right" },
  ];

  return (
    <section className="courier-shell" aria-label="Icebound Courier game">
      <div className="courier-gamebar">
        <div>
          <p className="courier-eyebrow">PUZZLE {levelIndex + 1} OF {levels.length}</p>
          <h2>{levels[levelIndex].name}</h2>
        </div>
        <div className="courier-stats" aria-live="polite">
          <div><strong>{moves}</strong><span>Moves</span></div>
          <div><strong>{cratesOnGoals}/{board.goals.size}</strong><span>Delivered</span></div>
        </div>
      </div>

      <div className="courier-status" aria-live="polite">
        <span className={delivered ? "courier-status-dot is-ready" : "courier-status-dot"} />
        {won
          ? "Delivery complete — nice work!"
          : delivered
            ? "All cargo delivered. The exit is open!"
            : levels[levelIndex].hint}
      </div>

      <div
        className="courier-board"
        role="grid"
        aria-label={`${levels[levelIndex].name} puzzle board`}
        style={{ gridTemplateColumns: `repeat(${board.width}, minmax(0, 1fr))` }}
      >
        {renderBoard()}
      </div>

      <div className="courier-controls">
        <p>Move with <kbd>W A S D</kbd> or <kbd>↑ ↓ ← →</kbd></p>
        <div className="courier-action-buttons">
          <Button variant="outline" onClick={undo} disabled={!history.length || won} aria-label="Undo move">
            <Undo2 aria-hidden="true" /> Undo
          </Button>
          <Button variant="outline" onClick={resetLevel} disabled={moves === 0 && !won} aria-label="Restart puzzle">
            <RotateCcw aria-hidden="true" /> Restart
          </Button>
        </div>
      </div>

      <div className="courier-touch-controls" aria-label="Touch movement controls">
        {directions.map(({ label, icon: Icon, dx, dy, position }) => (
          <Button
            key={label}
            variant="outline"
            size="icon"
            className={`courier-direction courier-${position}`}
            onClick={() => move(dx, dy)}
            disabled={won}
            aria-label={label}
          >
            <Icon aria-hidden="true" />
          </Button>
        ))}
      </div>

      {notice && <p className="courier-notice" role="status">{notice}</p>}

      {won && (
        <div className="courier-win" role="status">
          <div className="courier-win-icon"><Check aria-hidden="true" /></div>
          <div>
            <h3>{levelIndex === levels.length - 1 ? "All routes cleared!" : "Delivery complete!"}</h3>
            <p>You solved {levels[levelIndex].name} in {moves} moves.</p>
          </div>
          <Button onClick={nextLevel}>
            {levelIndex === levels.length - 1 ? "Play again" : "Next puzzle"}
          </Button>
        </div>
      )}
    </section>
  );
};

export default IceboundCourier;
