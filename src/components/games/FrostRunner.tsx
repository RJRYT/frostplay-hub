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

const WIDTH = 800;
const HEIGHT = 450;
const GROUND = 354;
const PLAYER_X = 148;
const PLAYER_WIDTH = 34;
const PLAYER_HEIGHT = 48;

type Phase = "ready" | "playing" | "paused" | "over";
type Hazard = {
  x: number;
  width: number;
  height: number;
  kind: "spike" | "gate";
};
type Shard = { x: number; y: number; phase: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number };
type GameState = {
  phase: Phase;
  playerY: number;
  velocityY: number;
  grounded: boolean;
  slideTime: number;
  invulnerable: number;
  hazards: Hazard[];
  shards: Shard[];
  particles: Particle[];
  distance: number;
  collected: number;
  lives: number;
  speed: number;
  spawnTimer: number;
  shardTimer: number;
  runTime: number;
  lastFrame: number;
  lastHud: number;
  randomSeed: number;
};
type Hud = { phase: Phase; distance: number; collected: number; lives: number; speed: number; score: number };

const createGame = (phase: Phase = "ready"): GameState => ({
  phase,
  playerY: GROUND - PLAYER_HEIGHT,
  velocityY: 0,
  grounded: true,
  slideTime: 0,
  invulnerable: 0,
  hazards: [],
  shards: [],
  particles: [],
  distance: 0,
  collected: 0,
  lives: 3,
  speed: 300,
  spawnTimer: 1.1,
  shardTimer: 2.5,
  runTime: 0,
  lastFrame: 0,
  lastHud: 0,
  randomSeed: Date.now() % 2147483647 || 1,
});

function random(game: GameState): number {
  game.randomSeed = (game.randomSeed * 48271) % 2147483647;
  return game.randomSeed / 2147483647;
}

function getHud(game: GameState, best: number): Hud {
  const score = Math.floor(game.distance) + game.collected * 50;
  return {
    phase: game.phase,
    distance: Math.floor(game.distance),
    collected: game.collected,
    lives: game.lives,
    speed: Math.round(game.speed),
    score: Math.max(best, score),
  };
}

function burst(game: GameState, x: number, y: number, count = 8) {
  for (let index = 0; index < count; index += 1) {
    const angle = random(game) * Math.PI * 2;
    const speed = 40 + random(game) * 130;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25 + random(game) * 0.4,
    });
  }
}

function spawnHazard(game: GameState) {
  const kind = random(game) < 0.58 ? "spike" : "gate";
  game.hazards.push({
    x: WIDTH + 25,
    width: kind === "spike" ? 30 + random(game) * 16 : 42,
    height: kind === "spike" ? 32 + random(game) * 12 : 54,
    kind,
  });
}

function updateGame(game: GameState, dt: number) {
  if (game.phase !== "playing") return;

  game.runTime += dt;
  game.distance += game.speed * dt / 100;
  game.speed = Math.min(520, 300 + game.distance * 0.16);
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  game.slideTime = Math.max(0, game.slideTime - dt);

  if (!game.grounded) {
    game.velocityY += 1550 * dt;
    game.playerY += game.velocityY * dt;
    if (game.playerY >= GROUND - PLAYER_HEIGHT) {
      game.playerY = GROUND - PLAYER_HEIGHT;
      game.velocityY = 0;
      game.grounded = true;
    }
  }

  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) {
    spawnHazard(game);
    game.spawnTimer = Math.max(0.88, 1.3 - (game.speed - 300) / 650) * (0.82 + random(game) * 0.42);
  }

  game.shardTimer -= dt;
  if (game.shardTimer <= 0) {
    game.shards.push({
      x: WIDTH + 15,
      y: GROUND - 74 - random(game) * 74,
      phase: random(game) * Math.PI * 2,
    });
    game.shardTimer = 2.4 + random(game) * 2.8;
  }

  const sliding = game.slideTime > 0 && game.grounded;
  const playerHeight = sliding ? 25 : PLAYER_HEIGHT;
  const playerTop = sliding ? GROUND - playerHeight : game.playerY;
  const playerLeft = PLAYER_X - PLAYER_WIDTH / 2 + 5;
  const playerRight = PLAYER_X + PLAYER_WIDTH / 2 - 5;
  const playerBottom = playerTop + playerHeight - 3;

  game.hazards = game.hazards.filter((hazard) => {
    hazard.x -= game.speed * dt;
    const hazardTop = GROUND - hazard.height;
    const horizontalOverlap =
      playerRight > hazard.x + 3 &&
      playerLeft < hazard.x + hazard.width - 3;
    const overlap =
      horizontalOverlap &&
      (hazard.kind === "gate"
        ? !sliding
        : playerBottom > hazardTop + 3 && playerTop < GROUND);

    if (overlap && game.invulnerable <= 0) {
      game.lives -= 1;
      game.invulnerable = 1.2;
      burst(game, PLAYER_X, playerTop + playerHeight / 2, 14);
      if (game.lives <= 0) game.phase = "over";
      return false;
    }
    return hazard.x + hazard.width > -10;
  });

  game.shards = game.shards.filter((shard) => {
    shard.x -= game.speed * dt;
    shard.phase += dt * 5;
    const playerCenterY = playerTop + playerHeight / 2;
    if (Math.hypot(shard.x - PLAYER_X, shard.y - playerCenterY) < 28) {
      game.collected += 1;
      burst(game, shard.x, shard.y, 10);
      return false;
    }
    return shard.x > -20;
  });

  game.particles = game.particles.filter((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    particle.life -= dt;
    return particle.life > 0;
  });
}

function drawMountain(
  ctx: CanvasRenderingContext2D,
  offset: number,
  y: number,
  amplitude: number,
  color: string,
) {
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let x = 0; x <= WIDTH + 20; x += 20) {
    const worldX = x + offset;
    const ridge =
      Math.sin(worldX * 0.007) * amplitude * 0.45 +
      Math.sin(worldX * 0.016 + 1.4) * amplitude * 0.2 +
      Math.sin(worldX * 0.002 + 2.3) * amplitude * 0.35;
    ctx.lineTo(x, y + ridge);
  }
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawPlayer(ctx: CanvasRenderingContext2D, game: GameState) {
  const sliding = game.slideTime > 0 && game.grounded;
  if (game.invulnerable > 0 && Math.floor(game.invulnerable * 12) % 2 === 0) return;

  ctx.save();
  ctx.translate(PLAYER_X, sliding ? GROUND - 25 : game.playerY);
  if (sliding) {
    ctx.fillStyle = "#b5f2ff";
    ctx.shadowColor = "#65dfff";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.roundRect(-22, 7, 45, 17, 8);
    ctx.fill();
    ctx.fillStyle = "#4ee4ff";
    ctx.fillRect(-21, 10, 23, 5);
    ctx.fillStyle = "#eaffff";
    ctx.beginPath();
    ctx.arc(13, 11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18364a";
    ctx.fillRect(15, 9, 3, 3);
    ctx.restore();
    return;
  }

  const bob = game.grounded ? Math.sin(game.runTime * (game.speed / 27)) * 2 : 0;
  ctx.translate(0, bob);
  ctx.shadowColor = "#5cdcf7";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#98eaff";
  ctx.beginPath();
  ctx.roundRect(-12, 14, 24, 28, 8);
  ctx.fill();

  ctx.fillStyle = "#dff9ff";
  ctx.beginPath();
  ctx.arc(0, 10, 13, Math.PI, 0);
  ctx.lineTo(13, 18);
  ctx.quadraticCurveTo(0, 25, -13, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#17384b";
  ctx.beginPath();
  ctx.arc(4, 12, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffcf7a";
  ctx.beginPath();
  ctx.moveTo(-10, 24);
  ctx.lineTo(-27, 31 + Math.sin(game.runTime * 16) * 3);
  ctx.lineTo(-10, 33);
  ctx.fill();
  ctx.shadowBlur = 0;

  const legSwing = game.grounded ? Math.sin(game.runTime * (game.speed / 10)) * 7 : 0;
  ctx.strokeStyle = "#d9f9ff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 39);
  ctx.lineTo(-8 + legSwing, 48);
  ctx.moveTo(6, 39);
  ctx.lineTo(9 - legSwing, 48);
  ctx.stroke();
  ctx.restore();
}

function drawGame(ctx: CanvasRenderingContext2D, game: GameState) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#10263e");
  sky.addColorStop(0.62, "#1a3850");
  sky.addColorStop(1, "#b0e8f4");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const aurora = ctx.createLinearGradient(0, 35, WIDTH, 220);
  aurora.addColorStop(0, "rgba(54, 255, 211, 0)");
  aurora.addColorStop(0.38, "rgba(68, 238, 203, 0.2)");
  aurora.addColorStop(0.72, "rgba(104, 151, 255, 0.16)");
  aurora.addColorStop(1, "rgba(54, 255, 211, 0)");
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, WIDTH, 245);

  for (let index = 0; index < 55; index += 1) {
    const x = (index * 173 + 31) % WIDTH;
    const y = (index * 83 + 17) % 210;
    const drift = (game.distance * (index % 3 + 0.2) * 0.07) % WIDTH;
    ctx.globalAlpha = 0.25 + (index % 4) * 0.12;
    ctx.fillStyle = "#e3fbff";
    ctx.fillRect((x - drift + WIDTH) % WIDTH, y, index % 8 === 0 ? 2 : 1, index % 8 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 1;

  const farOffset = game.distance * 10;
  drawMountain(ctx, farOffset, 245, 42, "#345b70");
  drawMountain(ctx, farOffset * 1.7, 282, 35, "#24485e");
  drawMountain(ctx, farOffset * 2.6, 315, 24, "#d5f2f5");

  ctx.fillStyle = "#d8f6fa";
  ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
  ctx.fillStyle = "#f4feff";
  ctx.fillRect(0, GROUND, WIDTH, 6);
  ctx.fillStyle = "rgba(41, 136, 166, 0.18)";
  const groundOffset = (game.distance * 24) % 54;
  for (let x = -54; x < WIDTH; x += 54) {
    ctx.fillRect(x - groundOffset, GROUND + 25, 30, 2);
    ctx.fillRect(x - groundOffset + 18, GROUND + 54, 18, 2);
  }

  for (const hazard of game.hazards) {
    ctx.save();
    if (hazard.kind === "spike") {
      ctx.shadowColor = "#2acde5";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#42c5de";
      ctx.strokeStyle = "#bafaff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hazard.x, GROUND);
      ctx.lineTo(hazard.x + hazard.width * 0.5, GROUND - hazard.height);
      ctx.lineTo(hazard.x + hazard.width, GROUND);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.shadowColor = "#80f7ff";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#7de9f1";
      ctx.strokeStyle = "#e4ffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hazard.x, GROUND - hazard.height, hazard.width, 16, [8, 8, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(hazard.x, GROUND - hazard.height + 10, 7, hazard.height - 10);
      ctx.fillRect(hazard.x + hazard.width - 7, GROUND - hazard.height + 10, 7, hazard.height - 10);
    }
    ctx.restore();
  }

  for (const shard of game.shards) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.phase);
    ctx.shadowColor = "#ffe58a";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#fff0a8";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const particle of game.particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2);
    ctx.fillStyle = "#c9fbff";
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, game);
}

const FrostRunner = () => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const gameRef = React.useRef<GameState>(createGame());
  const bestRef = React.useRef(0);
  const [hud, setHud] = React.useState<Hud>(() => getHud(gameRef.current, bestRef.current));

  const startGame = React.useCallback(() => {
    gameRef.current = createGame("playing");
    setHud(getHud(gameRef.current, bestRef.current));
  }, []);

  const jump = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase !== "playing" || !game.grounded) return;
    game.velocityY = -610;
    game.grounded = false;
    game.slideTime = 0;
    burst(game, PLAYER_X, GROUND - 5, 5);
  }, []);

  const slide = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase === "playing" && game.grounded) game.slideTime = 0.72;
  }, []);

  const togglePause = React.useCallback(() => {
    const game = gameRef.current;
    if (game.phase === "playing") game.phase = "paused";
    else if (game.phase === "paused") game.phase = "playing";
    else return;
    setHud(getHud(game, bestRef.current));
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) throw new Error("Frost Runner requires a 2D canvas context.");

    let animationFrame = 0;
    const frame = (timestamp: number) => {
      const game = gameRef.current;
      const dt = game.lastFrame === 0 ? 0 : Math.min((timestamp - game.lastFrame) / 1000, 0.04);
      game.lastFrame = timestamp;
      updateGame(game, dt);
      drawGame(ctx, game);

      const currentScore = Math.floor(game.distance) + game.collected * 50;
      if (currentScore > bestRef.current) bestRef.current = currentScore;
      if (timestamp - game.lastHud >= 100) {
        game.lastHud = timestamp;
        setHud(getHud(game, bestRef.current));
      }

      animationFrame = window.requestAnimationFrame(frame);
    };

    animationFrame = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName))
      ) {
        return;
      }

      const game = gameRef.current;
      if (event.key === "Escape") {
        event.preventDefault();
        togglePause();
        return;
      }
      if ((event.key.toLowerCase() === "r" || event.key === "Enter") && game.phase === "over") {
        startGame();
        return;
      }
      if (game.phase !== "playing") return;

      if (event.key === " " || event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
        event.preventDefault();
        if (!event.repeat) jump();
      } else if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!event.repeat) slide();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const clearSlide = () => {
      gameRef.current.slideTime = 0;
    };
    window.addEventListener("blur", clearSlide);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", clearSlide);
    };
  }, [jump, slide, startGame, togglePause]);

  const overlayTitle =
    hud.phase === "ready"
      ? "FROST RUNNER"
      : hud.phase === "paused"
        ? "PAUSED"
        : "WIPEOUT";
  const overlayMessage =
    hud.phase === "ready"
      ? "Leap over ice spikes, slide under frost gates, and scoop up the golden ice."
      : hud.phase === "paused"
        ? "The blizzard can wait."
        : `You ran ${hud.distance} m and collected ${hud.collected} shards.`;

  return (
    <section className="frost-runner-shell" aria-label="Frost Runner endless runner">
      <div className="frost-runner-gamebar">
        <div>
          <p className="courier-eyebrow">KEEP MOVING</p>
          <h2>Frostline Express</h2>
        </div>
        <div className="frost-runner-stats" aria-live="polite">
          <div><strong>{hud.distance}<small>m</small></strong><span>Distance</span></div>
          <div><strong>{hud.collected}</strong><span>Shards</span></div>
          <div><strong>{hud.speed}</strong><span>Speed</span></div>
          <div className="frost-runner-lives" aria-label={`${hud.lives} lives left`}>
            {Array.from({ length: 3 }, (_, index) => (
              <Heart key={index} aria-hidden="true" className={index < hud.lives ? "is-alive" : "is-lost"} />
            ))}
            <span>Lives</span>
          </div>
        </div>
      </div>

      <div className="frost-runner-best" aria-live="polite">
        BEST RUN <strong>{hud.score.toLocaleString()}</strong>
      </div>

      <div className="frost-runner-arena">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="frost-runner-canvas"
          aria-label="Frost Runner playfield"
        />
        {hud.phase !== "playing" && (
          <div className="frost-runner-overlay">
            <div className="frost-runner-overlay-content">
              <span className="frost-runner-mark" aria-hidden="true">❄</span>
              <h3>{overlayTitle}</h3>
              <p>{overlayMessage}</p>
              {hud.phase === "ready" ? (
                <Button size="lg" className="neu-btn" onClick={startGame}>
                  <Play aria-hidden="true" /> Start running
                </Button>
              ) : hud.phase === "paused" ? (
                <Button size="lg" className="neu-btn" onClick={togglePause}>
                  <Play aria-hidden="true" /> Resume
                </Button>
              ) : (
                <Button size="lg" className="neu-btn" onClick={startGame}>
                  <RotateCcw aria-hidden="true" /> Run again
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="frost-runner-controls">
        <p><kbd>Space</kbd> / <kbd>↑</kbd> jump <span>·</span> <kbd>↓</kbd> slide <span>·</span> <kbd>Esc</kbd> pause</p>
        {hud.phase === "playing" && (
          <Button variant="outline" onClick={togglePause}>
            <Pause aria-hidden="true" /> Pause
          </Button>
        )}
        {hud.phase === "over" && (
          <Button variant="outline" onClick={startGame}>
            <RotateCcw aria-hidden="true" /> Restart
          </Button>
        )}
      </div>

      <div className="frost-runner-touch-controls" aria-label="Runner controls">
        <Button type="button" className="frost-runner-slide" variant="outline" disabled={hud.phase !== "playing"} onClick={slide}>
          <ArrowDown aria-hidden="true" /> Slide
        </Button>
        <Button type="button" className="frost-runner-jump" disabled={hud.phase !== "playing"} onClick={jump}>
          <ArrowUp aria-hidden="true" /> Jump
        </Button>
        <Button type="button" className="frost-runner-pause" variant="outline" disabled={hud.phase !== "playing"} onClick={togglePause} aria-label="Pause game">
          <Pause aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
};

export default FrostRunner;
