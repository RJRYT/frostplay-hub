import * as React from "react";
import { Gamepad2, Search, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/ui/game-card";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InstallPrompt } from "@/components/ui/install-prompt";
import { games, searchGames } from "@/lib/games";

const Index = () => {
  const [searchQuery, setSearchQuery] = React.useState("");

  React.useEffect(() => {
    const searchParam = new URLSearchParams(window.location.search).get("search");
    if (searchParam) setSearchQuery(searchParam);
  }, []);

  const filteredGames = React.useMemo(
    () => searchGames(searchQuery),
    [searchQuery],
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-surface to-surface-elevated">
      <a href="#main" className="skip-link">Skip to main content</a>
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main id="main">
        <section className="section-spacing relative overflow-hidden">
          <div className="container mx-auto px-4 text-center">
            <div className="mx-auto max-w-3xl space-y-7">
              <Badge variant="secondary" className="glass">
                <Sparkles className="mr-1 h-3 w-3" />
                A small library of games that actually play
              </Badge>
              <h1 className="text-fluid-3xl font-bold gradient-text leading-tight">
                Less browsing.
                <br />
                More playing.
              </h1>
              <p className="mx-auto max-w-2xl text-fluid-xl text-muted-foreground">
                Every game here runs right in the hub, with controls that work
                on keyboard and touch. Pick a puzzle and jump in.
              </p>
              <Button
                size="lg"
                className="neu-btn"
                onClick={() => document.getElementById("games")?.scrollIntoView({ behavior: "smooth" })}
              >
                <Gamepad2 className="mr-2 h-5 w-5" />
                Play a game
              </Button>
            </div>
          </div>
          <div className="absolute -left-24 top-1/4 -z-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-secondary/10 blur-3xl" />
        </section>

        <section id="games" className="section-spacing bg-surface/40">
          <div className="container mx-auto px-4">
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="courier-eyebrow">THE PLAYABLE LIBRARY</p>
                <h2 className="text-fluid-2xl font-bold gradient-text">Choose your next run</h2>
                <p className="mt-2 text-muted-foreground">
                  One finished game at a time. No broken embeds or placeholder listings.
                </p>
              </div>
              <div className="text-sm text-muted-foreground">
                {filteredGames.length} {filteredGames.length === 1 ? "game" : "games"} available
              </div>
            </div>

            {filteredGames.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredGames.map((game) => <GameCard key={game.slug} game={game} />)}
              </div>
            ) : (
              <div className="glass-card mx-auto max-w-lg py-12 text-center">
                <Search className="mx-auto mb-4 h-10 w-10 text-muted-foreground" aria-hidden="true" />
                <h3 className="text-fluid-lg font-semibold">No playable games match</h3>
                <p className="mt-2 text-muted-foreground">Try a different title or game type.</p>
                <Button className="mt-5" variant="outline" onClick={() => setSearchQuery("")}>
                  Clear search
                </Button>
              </div>
            )}
          </div>
        </section>

        <section className="container mx-auto px-4 pb-16">
          <div className="glass-card flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="courier-eyebrow">BUILT FOR PLAY</p>
              <h2 className="text-fluid-xl font-bold">No downloads. No external game frames.</h2>
              <p className="mt-2 text-muted-foreground">
                Games launch inside FrostPlay and are designed for desktop and mobile browsers.
              </p>
            </div>
            {games[0] && (
              <Button asChild className="neu-btn shrink-0">
                <Link to={`/games/${games[0].slug}`}>
                  <Gamepad2 className="mr-2 h-4 w-4" />
                  Play now
                </Link>
              </Button>
            )}
          </div>
        </section>
      </main>

      <Footer />
      <InstallPrompt />
    </div>
  );
};

export default Index;
