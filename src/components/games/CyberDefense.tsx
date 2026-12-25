import * as React from "react";
import {
  Activity,
  Crosshair,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Signal,
  Target,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const WIDTH = 720;
const HEIGHT = 480;
const TOTAL_WAVES = 3;
const MAX_INTEGRITY = 100;

const route = [
  { x: 0, y: 240 },
  { x: 170, y: 240 },
  { x: 170, y: 105 },
  { x: 350, y: 105 },
  { x: 350, y: 355 },
  { x: 540, y: 355 },
  { x: 540, y: 210 },
  { x: WIDTH, y: 210 },
];

const defenderTypes = {
  firewall: { name: "Firewall", cost: 90, range: 128, damage: 1, reload: 0.62, color: "#59e5ff", icon: Shield },
  monitor: { name: "Monitor", cost: 140, range: 176, damage: 1, reload: 0.39, color: "#bd8cff", icon: Activity },
  sentinel: { name: "Sentinel", cost: 190, range: 112, damage: 2, reload: 0.88, color: "#75ffb5", icon: Crosshair },
} as const;

type DefenderType = keyof typeof defenderTypes;
type Phase = "ready" | "playing" | "paused" | "between" | "won" | "lost";
type Tower = { x: number; y: number; type: DefenderType; cooldown: number };
type Intruder = {
  id: number;
  x: number;
  y: number;
  segment: number;
  health: number;
  maxHealth: number;
  speed: number;
};
type Pulse = { x: number; y: number; targetId: number; speed: number; damage: number; color: string };
type GameState = {
  phase: Phase;
  wave: number;
  credits: number;
  integrity: number;
  score: number;
  towers: Tower[];
  intruders: Intruder[];
  pulses: Pulse[];
  selected: DefenderType | null;
  spawned: number;
  totalToSpawn: number;
  spawnTimer: number;
  nextId: number;
  lastFrame: number;
  lastHud: number;
  message: string;
};
type Hud = Pick<GameState, "phase" | "wave" | "credits" | "integrity" | "score" | "selected" | "message">;

const makeGame = (): GameState => ({
  phase: "ready",
  wave: 0,
  credits: 320,
  integrity: MAX_INTEGRITY,
  score: 0,
  towers: [],
  intruders: [],
  pulses: [],
  selected: null,
  spawned: 0,
  totalToSpawn: 0,
  spawnTimer: 0,
  nextId: 1,
  lastFrame: 0,
  lastHud: 0,
  message: "Deploy defenders away from the simulated threat route.",
});

function getHud(game: GameState): Hud {
  return {
    phase: game.phase,
    wave: game.wave,
    credits: game.credits,
    integrity: game.integrity,
    score: game.score,
    selected: game.selected,
    message: game.message,
  };
}

function pointToSegmentDistance(point: { x: number; y: number }, start: typeof route[number], end: typeof route[number]) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

function onRoute(point: { x: number; y: number }) {
  return route.some((start, index) =>
    index < route.length - 1 && pointToSegmentDistance(point, start, route[index + 1]) < 36,
  );
}

function spawnIntruder(game: GameState) {
  const wave = game.wave;
  const maxHealth = 1 + Math.floor((wave - 1) / 2);
  const start = route[0];
  game.intruders.push({
    id: game.nextId,
    x: start.x,
    y: start.y,
    segment: 0,
    health: maxHealth,
    maxHealth,
    speed: 58 + wave * 10,
  });
  game.nextId += 1;
  game.spawned += 1;
}

function updateGame(game: GameState, dt: number) {
  if (game.phase !== "playing") return;

  if (game.spawned < game.totalToSpawn) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnIntruder(game);
      game.spawnTimer = Math.max(0.52, 0.9 - game.wave * 0.08);
    }
  }

  const breached = new Set<number>();
  for (const intruder of game.intruders) {
    let remaining = intruder.speed * dt;
    while (remaining > 0 && intruder.segment < route.length - 1) {
      const target = route[intruder.segment + 1];
      const distance = Math.hypot(target.x - intruder.x, target.y - intruder.y);
      if (distance <= remaining) {
        intruder.x = target.x;
        intruder.y = target.y;
        intruder.segment += 1;
        remaining -= distance;
        if (intruder.segment >= route.length - 1) breached.add(intruder.id);
      } else {
        intruder.x += ((target.x - intruder.x) / (distance || 1)) * remaining;
        intruder.y += ((target.y - intruder.y) / (distance || 1)) * remaining;
        remaining = 0;
      }
    }
  }

  game.intruders = game.intruders.filter((intruder) => !breached.has(intruder.id));
  if (breached.size > 0) {
    game.integrity = Math.max(0, game.integrity - breached.size * 20);
    game.message = `${breached.size} simulated threat${breached.size === 1 ? "" : "s"} reached the core.`;
  }

  for (const tower of game.towers) {
    tower.cooldown = Math.max(0, tower.cooldown - dt);
    if (tower.cooldown > 0) continue;

    const defender = defenderTypes[tower.type];
    let target: Intruder | undefined;
    let furthestProgress = -1;
    for (const intruder of game.intruders) {
      const distance = Math.hypot(intruder.x - tower.x, intruder.y - tower.y);
      const segmentStart = route[intruder.segment];
      const progress = intruder.segment +
        Math.hypot(intruder.x - segmentStart.x, intruder.y - segmentStart.y) / 1000;
      if (distance <= defender.range && progress > furthestProgress) {
        target = intruder;
        furthestProgress = progress;
      }
    }
    if (target) {
      game.pulses.push({
        x: tower.x,
        y: tower.y,
        targetId: target.id,
        speed: 420,
        damage: defender.damage,
        color: defender.color,
      });
      tower.cooldown = defender.reload;
    }
  }

  const neutralized = new Set<number>();
  game.pulses = game.pulses.filter((pulse) => {
    const target = game.intruders.find((intruder) => intruder.id === pulse.targetId);
    if (!target) return false;
    const distance = Math.hypot(target.x - pulse.x, target.y - pulse.y);
    const travel = pulse.speed * dt;
    if (distance <= travel + 7) {
      target.health -= pulse.damage;
      if (target.health <= 0) neutralized.add(target.id);
      return false;
    }
    pulse.x += ((target.x - pulse.x) / (distance || 1)) * travel;
    pulse.y += ((target.y - pulse.y) / (distance || 1)) * travel;
    return true;
  });

  if (neutralized.size > 0) {
    game.intruders = game.intruders.filter((intruder) => !neutralized.has(intruder.id));
    game.credits += neutralized.size * (30 + game.wave * 10);
    game.score += neutralized.size * 100 * game.wave;
    game.message = `${neutralized.size} simulated threat${neutralized.size === 1 ? "" : "s"} neutralized.`;
  }

  if (game.integrity <= 0) {
    game.phase = "lost";
    game.message = "The network core was overwhelmed. Reconfigure and try again.";
  } else if (game.spawned >= game.totalToSpawn && game.intruders.length === 0) {
    if (game.wave >= TOTAL_WAVES) {
      game.phase = "won";
      game.message = "All simulated threat waves contained. Network secured!";
    } else {
      game.phase = "between";
      game.message = `Wave ${game.wave} contained. Upgrade your grid before the next wave.`;
    }
  }
}

function drawRoute(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(route[0].x, route[0].y);
  route.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
  ctx.strokeStyle = "rgba(55, 119, 147, 0.25)";
  ctx.lineWidth = 68;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = "rgba(80, 207, 231, 0.3)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 12]);
  ctx.stroke();
  ctx.setLineDash([]);

  const core = route[route.length - 1];
  ctx.save();
  ctx.shadowColor = "#62f2ce";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#83ffe0";
  ctx.beginPath();
  ctx.arc(core.x - 16, core.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGame(ctx: CanvasRenderingContext2D, game: GameState) {
  ctx.fillStyle = "#08121e";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "rgba(91, 157, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 24; x < WIDTH; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 16; y < HEIGHT; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  drawRoute(ctx);

  for (const tower of game.towers) {
    const defender = defenderTypes[tower.type];
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, defender.range, 0, Math.PI * 2);
    ctx.fillStyle = `${defender.color}0c`;
    ctx.fill();
    ctx.strokeStyle = `${defender.color}24`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.save();
    ctx.shadowColor = defender.color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#102638";
    ctx.strokeStyle = defender.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = defender.color;
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const intruder of game.intruders) {
    ctx.save();
    ctx.shadowColor = "#ff668a";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ff6d8d";
    ctx.beginPath();
    ctx.moveTo(intruder.x, intruder.y - 11);
    ctx.lineTo(intruder.x + 10, intruder.y);
    ctx.lineTo(intruder.x, intruder.y + 11);
    ctx.lineTo(intruder.x - 10, intruder.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(5, 12, 20, 0.85)";
    ctx.fillRect(intruder.x - 12, intruder.y - 19, 24, 4);
    ctx.fillStyle = "#8dffbd";
    ctx.fillRect(intruder.x - 12, intruder.y - 19, 24 * Math.max(0, intruder.health / intruder.maxHealth), 4);
  }

  for (const pulse of game.pulses) {
    ctx.save();
    ctx.shadowColor = pulse.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = pulse.color;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (game.selected) {
    const defender = defenderTypes[game.selected];
    ctx.fillStyle = defender.color;
    ctx.font = "12px ui-monospace, monospace";
    ctx.fillText("SELECT A CLEAR GRID TILE TO DEPLOY", 16, HEIGHT - 14);
  }
}

const CyberDefense = () => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gameRef = React.useRef<GameState>(makeGame());
  const [hud, setHud] = React.useState<Hud>(() => getHud(gameRef.current));

  const syncHud = React.useCallback(() => setHud(getHud(gameRef.current)), []);

  const startWave = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase !== "ready" && game.phase !== "between") return;
    game.wave += 1;
    game.phase = "playing";
    game.spawned = 0;
    game.totalToSpawn = 4 + game.wave * 2;
    game.spawnTimer = 0.25;
    game.message = `Wave ${game.wave} incoming — protect the network core.`;
    syncHud();
  }, [syncHud]);

  const restart = React.useCallback(() => {
    gameRef.current = makeGame();
    syncHud();
  }, [syncHud]);

  const togglePause = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase === "playing") game.phase = "paused";
    else if (game.phase === "paused") game.phase = "playing";
    else return;
    syncHud();
  }, [syncHud]);

  const selectDefender = React.useCallback((type: DefenderType) => {
    const game = gameRef.current;
    if (game.phase === "won" || game.phase === "lost" || game.phase === "paused") return;
    const defender = defenderTypes[type];
    if (game.credits < defender.cost) {
      game.message = `Need ${defender.cost - game.credits} more credits for ${defender.name}.`;
      syncHud();
      return;
    }
    game.selected = game.selected === type ? null : type;
    game.message = game.selected
      ? `${defender.name} selected. Tap an open grid tile to deploy.`
      : "Defender selection cleared.";
    syncHud();
  }, [syncHud]);

  const placeDefender = React.useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
    const game = gameRef.current;
    if (!game.selected || game.phase === "paused" || game.phase === "won" || game.phase === "lost") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: ((event.clientX - bounds.left) / bounds.width) * WIDTH,
      y: ((event.clientY - bounds.top) / bounds.height) * HEIGHT,
    };
    const defender = defenderTypes[game.selected];
    if (point.x < 25 || point.x > WIDTH - 25 || point.y < 25 || point.y > HEIGHT - 25 || onRoute(point)) {
      game.message = "Choose a clear tile away from the threat route.";
      syncHud();
      return;
    }
    if (game.towers.some((tower) => Math.hypot(tower.x - point.x, tower.y - point.y) < 42)) {
      game.message = "Defenders need a little room. Choose another tile.";
      syncHud();
      return;
    }
    if (game.credits < defender.cost) {
      game.message = `Need ${defender.cost - game.credits} more credits for ${defender.name}.`;
      syncHud();
      return;
    }

    game.credits -= defender.cost;
    game.towers.push({ x: point.x, y: point.y, type: game.selected, cooldown: 0.2 });
    game.message = `${defender.name} deployed. Keep the route covered.`;
    syncHud();
  }, [syncHud]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) throw new Error("Cyber Defense requires a 2D canvas context.");

    let animationFrame = 0;
    const frame = (timestamp: number) => {
      const game = gameRef.current;
      const dt = game.lastFrame === 0 ? 0 : Math.min((timestamp - game.lastFrame) / 1000, 0.04);
      game.lastFrame = timestamp;
      updateGame(game, dt);
      drawGame(ctx, game);
      if (timestamp - game.lastHud >= 100) {
        game.lastHud = timestamp;
        setHud(getHud(game));
      }
      animationFrame = window.requestAnimationFrame(frame);
    };

    animationFrame = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") togglePause();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePause]);

  const overlayTitle =
    hud.phase === "ready" ? "CYBER DEFENSE" :
      hud.phase === "paused" ? "DEFENSE PAUSED" :
        hud.phase === "between" ? `WAVE ${hud.wave} CONTAINED` :
          hud.phase === "won" ? "NETWORK SECURED" : "CORE OFFLINE";
  const overlayCopy =
    hud.phase === "ready"
      ? "Place defensive nodes around the simulated threat route. Protect the network core through three waves."
      : hud.phase === "paused"
        ? "Your defense grid is holding. Resume when ready."
        : hud.phase === "between"
          ? "Wave contained. Deploy or reposition your strategy with the credits earned."
          : hud.phase === "won"
            ? `All waves contained. Final defense score: ${hud.score}.`
            : `The network core fell during wave ${hud.wave}. Score: ${hud.score}.`;

  return (
    <section className="cyber-defense-shell" aria-label="Cyber Defense strategy game">
      <div className="cyber-defense-header">
        <div>
          <p className="courier-eyebrow">DEFENSE GRID · WAVE {Math.max(1, hud.wave)} / {TOTAL_WAVES}</p>
          <h2>Protect the Network Core</h2>
        </div>
        <div className="cyber-defense-stats" aria-live="polite">
          <div><strong>{hud.credits}</strong><span>Credits</span></div>
          <div className="cyber-integrity">
            <strong><Heart aria-hidden="true" /> {hud.integrity}%</strong>
            <span>Core integrity</span>
          </div>
          <div><strong>{hud.score.toLocaleString()}</strong><span>Score</span></div>
        </div>
      </div>

      <p className="cyber-defense-status" role="status" aria-live="polite">
        <span aria-hidden="true" />{hud.message}
      </p>

      <div className="cyber-defense-arena">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="cyber-defense-canvas"
          onClick={placeDefender}
          aria-label="Network defense map. Select a defender, then tap a clear grid tile to place it."
        />
        {hud.phase !== "playing" && (
          <div className="cyber-defense-overlay">
            <div className="cyber-defense-overlay-content">
              <ShieldCheck className="cyber-defense-mark" aria-hidden="true" />
              <h3>{overlayTitle}</h3>
              <p>{overlayCopy}</p>
              {hud.phase === "ready" || hud.phase === "between" ? (
                <Button className="cyber-wave-button" onClick={startWave}>
                  <Play aria-hidden="true" /> {hud.phase === "ready" ? "Start defense" : `Start wave ${hud.wave + 1}`}
                </Button>
              ) : hud.phase === "paused" ? (
                <Button className="cyber-wave-button" onClick={togglePause}>
                  <Play aria-hidden="true" /> Resume defense
                </Button>
              ) : (
                <Button className="cyber-wave-button" onClick={restart}>
                  <RotateCcw aria-hidden="true" /> Restart defense
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="cyber-defense-controls">
        <div className="cyber-defender-picker" aria-label="Choose a defensive node">
          {(Object.keys(defenderTypes) as DefenderType[]).map((type) => {
            const defender = defenderTypes[type];
            const Icon = defender.icon;
            return (
              <Button
                key={type}
                type="button"
                variant="outline"
                className={`cyber-defender${hud.selected === type ? " is-selected" : ""}`}
                onClick={() => selectDefender(type)}
                disabled={hud.phase === "paused" || hud.phase === "won" || hud.phase === "lost"}
                aria-pressed={hud.selected === type}
              >
                <Icon aria-hidden="true" />
                <span>{defender.name}<small>{defender.cost} credits</small></span>
              </Button>
            );
          })}
        </div>
        <div className="cyber-defense-actions">
          {hud.phase === "playing" && (
            <Button variant="outline" onClick={togglePause}><Pause aria-hidden="true" /> Pause</Button>
          )}
          {(hud.phase === "won" || hud.phase === "lost") && (
            <Button variant="outline" onClick={restart}><RotateCcw aria-hidden="true" /> Restart</Button>
          )}
        </div>
      </div>

      <div className="cyber-defense-instructions">
        <Signal aria-hidden="true" />
        <p>Deploy nodes off the glowing route. Defenders automatically contain passing simulated threats. Earn credits to expand your grid between waves.</p>
        <Target aria-hidden="true" />
      </div>
      <p className="cyber-defense-disclaimer"><Zap aria-hidden="true" /> Fictional strategy game — all threats and defenses are simulated.</p>
    </section>
  );
};

export default CyberDefense;
