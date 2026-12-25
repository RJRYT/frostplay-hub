export interface Game {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  featured: boolean;
  difficulty: string;
  playTime: string;
  thumbnail?: string;
}

export const games: Game[] = [
  {
    slug: "icebound-courier",
    title: "Icebound Courier",
    description:
      "Push supply crates onto their marked depots, then find the exit. Seven bite-sized puzzles, playable with keys or touch.",
    tags: ["Puzzle", "Strategy", "Keyboard + Touch"],
    featured: true,
    difficulty: "Easy / Medium",
    playTime: "5-15 min",
  },
  {
    slug: "aurora-lines",
    title: "Aurora Lines",
    description:
      "Trace a safe route from the aurora source to each beacon. Five hand-built mazes with hints, undo, and keyboard or touch controls.",
    tags: ["Puzzle", "Route Building", "Keyboard + Touch"],
    featured: false,
    difficulty: "Easy to Hard",
    playTime: "5-10 min",
  },
  {
    slug: "comet-keeper",
    title: "Comet Keeper",
    description:
      "Pilot through three waves of incoming space debris. Dodge asteroids while your ship auto-targets threats, and collect glowing crystals for bonus points.",
    tags: ["Arcade", "Survival", "Keyboard + Touch"],
    featured: false,
    difficulty: "Easy to Hard",
    playTime: "1-3 min",
  },
  {
    slug: "frost-runner",
    title: "Frost Runner",
    description:
      "Dash across the frozen trail, leap over ice spikes, slide under frost gates, and collect golden ice shards. A quick endless run with keyboard and touch controls.",
    tags: ["Arcade", "Endless Runner", "Keyboard + Touch"],
    featured: false,
    difficulty: "Easy to Hard",
    playTime: "1-5 min",
  },
  {
    slug: "neon-puzzle",
    title: "Neon Puzzle",
    description:
      "Link up matching neon blocks, clear connected groups, and let the grid fall into place. Beat five signal levels by clearing blocks down to each target.",
    tags: ["Puzzle", "Match Groups", "Touch Friendly"],
    featured: false,
    difficulty: "Easy to Hard",
    playTime: "3-8 min",
  },
  {
    slug: "cyber-defense",
    title: "Cyber Defense",
    description:
      "Protect a fictional network core through three simulated threat waves. Place firewall, monitor, and sentinel nodes, then expand your defense grid with earned credits.",
    tags: ["Strategy", "Tower Defense", "Touch Friendly"],
    featured: false,
    difficulty: "Easy to Hard",
    playTime: "5-10 min",
  },
];

export const getGame = (slug: string): Game | undefined =>
  games.find((game) => game.slug === slug);

export const getAllTags = (): string[] =>
  Array.from(new Set(games.flatMap((game) => game.tags))).sort();

export const searchGames = (query: string): Game[] => {
  const lowercaseQuery = query.trim().toLowerCase();
  if (!lowercaseQuery) return games;

  return games.filter(
    (game) =>
      game.title.toLowerCase().includes(lowercaseQuery) ||
      game.description.toLowerCase().includes(lowercaseQuery) ||
      game.tags.some((tag) => tag.toLowerCase().includes(lowercaseQuery)),
  );
};
