import * as React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const WIDTH = 720;
const HEIGHT = 480;
const WAVE_DURATION = 15;
const TOTAL_WAVES = 3;
const GAME_DURATION = WAVE_DURATION * TOTAL_WAVES;

type Phase = "ready" | "playing" | "paused" | "won" | "lost";
type Point = { x: number; y: number; size: number };
type Asteroid = {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  health: number;
  shape: number[];
};
type Shot = { x: number; y: number; vx: number; vy: number };
type Crystal = { x: number; y: number; vy: number; phase: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
type GameState = {
  phase: Phase;
  player: { x: number; y: number };
  held: Set<string>;
  asteroids: Asteroid[];
  shots: Shot[];
  crystals: Crystal[];
  sparks: Spark[];
  score: number;
  lives: number;
  time: number;
  spawnTimer: number;
  shotTimer: number;
  invulnerable: number;
  lastFrame: number;
  lastHud: number;
  randomSeed: number;
};
type Hud = { phase: Phase; score: number; lives: number; wave: number; timeLeft: number };

const keyDirections = [
  { key: "ArrowUp", code: "up", x: 0, y: -1, icon: ArrowUp },
  { key: "ArrowDown", code: "down", x: 0, y: 1, icon: ArrowDown },
  { key: "ArrowLeft", code: "left", x: -1, y: 0, icon: ArrowLeft },
  { key: "ArrowRight", code: "right", x: 1, y: 0, icon: ArrowRight },
];

const createGame = (phase: Phase = "ready"): GameState => ({
  phase,
  player: { x: WIDTH / 2, y: HEIGHT - 72 },
  held: new Set<string>(),
  asteroids: [],
  shots: [],
  crystals: [],
  sparks: [],
  score: 0,
  lives: 3,
  time: 0,
  spawnTimer: 0.7,
  shotTimer: 0,
  invulnerable: 0,
  lastFrame: 0,
  lastHud: 0,
  randomSeed: Date.now() % 2147483647 || 1,
});

function random(game: GameState): number {
  game.randomSeed = (game.randomSeed * 48271) % 2147483647;
  return game.randomSeed / 2147483647;
}

function getHud(game: GameState): Hud {
  return {
    phase: game.phase,
    score: game.score,
    lives: game.lives,
    wave: Math.min(TOTAL_WAVES, Math.floor(game.time / WAVE_DURATION) + 1),
    timeLeft: Math.max(0, Math.ceil(GAME_DURATION - game.time)),
  };
}

function spawnAsteroid(game: GameState, wave: number) {
  const radius = 15 + random(game) * 15;
  const sides = 8;
  const shape = Array.from({ length: sides }, () => 0.78 + random(game) * 0.36);
  game.asteroids.push({
    x: radius + random(game) * (WIDTH - radius * 2),
    y: -radius,
    radius,
    vx: (random(game) - 0.5) * (45 + wave * 20),
    vy: 88 + wave * 27 + random(game) * 42,
    rotation: random(game) * Math.PI * 2,
    spin: (random(game) - 0.5) * 1.2,
    health: radius > 25 ? 2 : 1,
    shape,
  });
}

function burst(game: GameState, x: number, y: number, color: string, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const angle = random(game) * Math.PI * 2;
    const speed = 35 + random(game) * 140;
    game.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25 + random(game) * 0.45,
      color,
    });
  }
}

function updateGame(game: GameState, dt: number) {
  if (game.phase !== "playing") return;

  game.time = Math.min(GAME_DURATION, game.time + dt);
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  const wave = Math.min(TOTAL_WAVES, Math.floor(game.time / WAVE_DURATION) + 1);
  const horizontal =
    Number(game.held.has("ArrowRight") || game.held.has("d")) -
    Number(game.held.has("ArrowLeft") || game.held.has("a"));
  const vertical =
    Number(game.held.has("ArrowDown") || game.held.has("s")) -
    Number(game.held.has("ArrowUp") || game.held.has("w"));
  const magnitude = Math.hypot(horizontal, vertical) || 1;
  game.player.x = Math.max(28, Math.min(WIDTH - 28, game.player.x + (horizontal / magnitude) * 255 * dt));
  game.player.y = Math.max(35, Math.min(HEIGHT - 34, game.player.y + (vertical / magnitude) * 255 * dt));

  game.spawnTimer -= dt;
  const spawnDelay = Math.max(0.38, 1.15 - (wave - 1) * 0.28);
  if (game.spawnTimer <= 0) {
    if (game.asteroids.length < 14) spawnAsteroid(game, wave);
    game.spawnTimer += spawnDelay * (0.72 + random(game) * 0.5);
  }

  game.shotTimer -= dt;
  if (game.shotTimer <= 0) {
    let target: Asteroid | undefined;
    let targetDistance = 380;
    for (const asteroid of game.asteroids) {
      const distance = Math.hypot(asteroid.x - game.player.x, asteroid.y - game.player.y);
      if (distance < targetDistance) {
        target = asteroid;
        targetDistance = distance;
      }
    }

    if (target) {
      const dx = target.x - game.player.x;
      const dy = target.y - game.player.y;
      const distance = Math.hypot(dx, dy) || 1;
      game.shots.push({
        x: game.player.x,
        y: game.player.y - 15,
        vx: (dx / distance) * 500,
        vy: (dy / distance) * 500,
      });
      game.shotTimer = 0.24;
    } else {
      game.shotTimer = 0.08;
    }
  }

  game.shots = game.shots.filter((shot) => {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    return shot.x > -10 && shot.x < WIDTH + 10 && shot.y > -10 && shot.y < HEIGHT + 10;
  });

  game.asteroids = game.asteroids.filter((asteroid) => {
    asteroid.x += asteroid.vx * dt;
    asteroid.y += asteroid.vy * dt;
    asteroid.rotation += asteroid.spin * dt;
    if (asteroid.x < asteroid.radius || asteroid.x > WIDTH - asteroid.radius) asteroid.vx *= -1;

    for (let index = game.shots.length - 1; index >= 0; index -= 1) {
      const shot = game.shots[index];
      if (Math.hypot(shot.x - asteroid.x, shot.y - asteroid.y) < asteroid.radius + 3) {
        game.shots.splice(index, 1);
        asteroid.health -= 1;
        burst(game, shot.x, shot.y, "#a9f7ff", 3);
        if (asteroid.health <= 0) {
          game.score += 10 + Math.round(asteroid.radius);
          burst(game, asteroid.x, asteroid.y, "#ffbd76");
          if (random(game) < 0.16) {
            game.crystals.push({ x: asteroid.x, y: asteroid.y, vy: 72, phase: random(game) * 6 });
          }
          return false;
        }
        break;
      }
    }

    if (
      game.invulnerable <= 0 &&
      Math.hypot(asteroid.x - game.player.x, asteroid.y - game.player.y) < asteroid.radius + 14
    ) {
      game.lives -= 1;
      game.invulnerable = 1.35;
      burst(game, game.player.x, game.player.y, "#ff718b", 18);
      if (game.lives <= 0) game.phase = "lost";
      return false;
    }

    return asteroid.y < HEIGHT + asteroid.radius;
  });

  game.crystals = game.crystals.filter((crystal) => {
    crystal.y += crystal.vy * dt;
    crystal.phase += dt * 5;
    if (Math.hypot(crystal.x - game.player.x, crystal.y - game.player.y) < 25) {
      game.score += 75;
      burst(game, crystal.x, crystal.y, "#70ffdc", 12);
      return false;
    }
    return crystal.y < HEIGHT + 12;
  });

  game.sparks = game.sparks.filter((spark) => {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.985;
    spark.vy *= 0.985;
    spark.life -= dt;
    return spark.life > 0;
  });

  if (game.time >= GAME_DURATION && game.phase === "playing") {
    game.phase = "won";
    game.asteroids = [];
    game.shots = [];
    game.crystals = [];
  }
}

function drawGame(ctx: CanvasRenderingContext2D, game: GameState, stars: Point[]) {
  const background = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  background.addColorStop(0, "#10142f");
  background.addColorStop(1, "#080d1b");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const star of stars) {
    ctx.globalAlpha = 0.35 + (Math.sin(game.time * 2 + star.x) + 1) * 0.25;
    ctx.fillStyle = "#d5edff";
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  for (const crystal of game.crystals) {
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    ctx.rotate(crystal.phase);
    ctx.shadowColor = "#62ffe0";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#7affdf";
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const shot of game.shots) {
    ctx.strokeStyle = "#9dfbff";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#38eaff";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(shot.x, shot.y);
    ctx.lineTo(shot.x - shot.vx * 0.025, shot.y - shot.vy * 0.025);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  for (const asteroid of game.asteroids) {
    ctx.save();
    ctx.translate(asteroid.x, asteroid.y);
    ctx.rotate(asteroid.rotation);
    ctx.beginPath();
    asteroid.shape.forEach((scale, index) => {
      const angle = (index / asteroid.shape.length) * Math.PI * 2;
      const x = Math.cos(angle) * asteroid.radius * scale;
      const y = Math.sin(angle) * asteroid.radius * scale;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "#7a5067";
    ctx.strokeStyle = "#ffc08a";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#f1879d";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.shadowBlur = 0;

  for (const spark of game.sparks) {
    ctx.globalAlpha = Math.min(1, spark.life * 2);
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x - 2, spark.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  const blinking = game.invulnerable > 0 && Math.floor(game.invulnerable * 12) % 2 === 0;
  if (!blinking) {
    ctx.save();
    ctx.translate(game.player.x, game.player.y);
    ctx.shadowColor = "#65eaff";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#d9fbff";
    ctx.strokeStyle = "#57dffc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(15, 13);
    ctx.lineTo(0, 8);
    ctx.lineTo(-15, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (game.phase === "ready") {
    ctx.fillStyle = "rgba(5, 9, 22, 0.44)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

const CometKeeper = () => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gameRef = React.useRef<GameState>(createGame());
  const [hud, setHud] = React.useState<Hud>(() => getHud(gameRef.current));

  const startGame = React.useCallback(() => {
    gameRef.current = createGame("playing");
    setHud(getHud(gameRef.current));
  }, []);

  const togglePause = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase === "playing") game.phase = "paused";
    else if (game.phase === "paused") game.phase = "playing";
    else return;
    game.held.clear();
    setHud(getHud(game));
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) throw new Error("Comet Keeper requires a 2D canvas context.");

    const stars = Array.from({ length: 85 }, (_, index) => ({
      x: (index * 197 + 31) % WIDTH,
      y: (index * 113 + 17) % HEIGHT,
      size: index % 9 === 0 ? 2 : 1,
    }));
    let animationFrame = 0;

    const frame = (timestamp: number) => {
      const current = gameRef.current;
      const dt = current.lastFrame === 0 ? 0 : Math.min((timestamp - current.lastFrame) / 1000, 0.04);
      current.lastFrame = timestamp;
      updateGame(current, dt);
      drawGame(ctx, current, stars);
      if (timestamp - current.lastHud >= 100) {
        current.lastHud = timestamp;
        setHud(getHud(current));
      }
      animationFrame = window.requestAnimationFrame(frame);
    };

    animationFrame = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        return;
      }
      const game = gameRef.current;
      if (event.key === "Escape") {
        event.preventDefault();
        togglePause();
        return;
      }
      if (event.key.toLowerCase() === "r" && (game.phase === "won" || game.phase === "lost")) {
        startGame();
        return;
      }
      if (game.phase !== "playing") return;
      const direction = keyDirections.find(({ key }) => key === event.key);
      const normalized = event.key.toLowerCase();
      if (direction || ["w", "a", "s", "d"].includes(normalized)) {
        event.preventDefault();
        game.held.add(direction?.key ?? normalized);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      gameRef.current.held.delete(event.key);
      gameRef.current.held.delete(event.key.toLowerCase());
    };
    const clearHeld = () => gameRef.current.held.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearHeld);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearHeld);
    };
  }, [startGame, togglePause]);

  const holdDirection = (direction: string, event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    gameRef.current.held.add(direction);
  };

  const releaseDirection = (direction: string) => {
    gameRef.current.held.delete(direction);
  };

  const overlayTitle =
    hud.phase === "ready"
      ? "DEFEND THE COMET"
      : hud.phase === "paused"
        ? "PAUSED"
        : hud.phase === "won"
          ? "SECTOR SECURED"
          : "SHIP LOST";
  const overlayText =
    hud.phase === "ready"
      ? "Dodge the debris and let the ship's cannons take care of the rest."
      : hud.phase === "paused"
        ? "Take a breath, pilot."
        : hud.phase === "won"
          ? `Three waves cleared. Final score: ${hud.score}.`
          : `You scored ${hud.score}. Take another run?`;

  return (
    <section className="comet-shell" aria-label="Comet Keeper arcade game">
      <div className="comet-gamebar">
        <div>
          <p className="courier-eyebrow">SURVIVE THE DEBRIS</p>
          <h2>Sector {String(hud.wave).padStart(2, "0")}</h2>
        </div>
        <div className="comet-stats" aria-live="polite">
          <div><strong>{hud.score.toLocaleString()}</strong><span>Score</span></div>
          <div><strong>{hud.timeLeft}s</strong><span>Time left</span></div>
          <div className="comet-lives" aria-label={`${hud.lives} lives left`}>
            {Array.from({ length: 3 }, (_, index) => (
              <Heart key={index} aria-hidden="true" className={index < hud.lives ? "is-alive" : "is-lost"} />
            ))}
            <span>Lives</span>
          </div>
        </div>
      </div>

      <div className="comet-progress" aria-label={`Wave ${hud.wave} of ${TOTAL_WAVES}`}>
        <span style={{ width: `${(hud.timeLeft / GAME_DURATION) * 100}%` }} />
      </div>

      <div className="comet-arena">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="comet-canvas"
          aria-label="Comet Keeper playfield"
        />
        {hud.phase !== "playing" && (
          <div className="comet-overlay">
            <div className="comet-overlay-content">
              <span className="comet-overlay-mark" aria-hidden="true">✦</span>
              <h3>{overlayTitle}</h3>
              <p>{overlayText}</p>
              {hud.phase === "ready" || hud.phase === "won" || hud.phase === "lost" ? (
                <Button size="lg" className="neu-btn" onClick={startGame}>
                  <Play aria-hidden="true" />
                  {hud.phase === "ready" ? "Launch" : "Play again"}
                </Button>
              ) : (
                <Button size="lg" className="neu-btn" onClick={togglePause}>
                  <Play aria-hidden="true" />
                  Resume
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="comet-controls">
        <p>Move with <kbd>W A S D</kbd> or <kbd>↑ ↓ ← →</kbd>. Cannons auto-fire at nearby debris. <kbd>Esc</kbd> pauses.</p>
        {hud.phase === "playing" && (
          <Button variant="outline" onClick={togglePause} className="comet-pause">
            <Pause aria-hidden="true" /> Pause
          </Button>
        )}
        {(hud.phase === "won" || hud.phase === "lost") && (
          <Button variant="outline" onClick={startGame} className="comet-pause">
            <RotateCcw aria-hidden="true" /> Restart
          </Button>
        )}
      </div>

      <div className="comet-touch-controls" aria-label="Ship movement controls">
        {keyDirections.map(({ key, code, icon: Icon }) => (
          <Button
            key={key}
            type="button"
            variant="outline"
            size="icon"
            className={`courier-direction courier-${code}`}
            disabled={hud.phase !== "playing"}
            onPointerDown={(event) => holdDirection(key, event)}
            onPointerUp={() => releaseDirection(key)}
            onPointerCancel={() => releaseDirection(key)}
            onLostPointerCapture={() => releaseDirection(key)}
            aria-label={`Move ship ${code}`}
          >
            <Icon aria-hidden="true" />
          </Button>
        ))}
      </div>
    </section>
  );
};

export default CometKeeper;
