import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import IceboundCourier from "@/components/games/IceboundCourier";
import AuroraLines from "@/components/games/AuroraLines";
import CometKeeper from "@/components/games/CometKeeper";
import FrostRunner from "@/components/games/FrostRunner";
import NeonPuzzle from "@/components/games/NeonPuzzle";
import CyberDefense from "@/components/games/CyberDefense";
import { getGame } from "@/lib/games";

export default function GamePage() {
  const { slug } = useParams<{ slug: string }>();
  const game = slug ? getGame(slug) : undefined;

  if (!game) return <Navigate to="/404" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-surface to-surface-elevated">
      <header className="courier-header">
        <div className="container mx-auto flex h-16 items-center gap-4 px-4">
          <Button variant="ghost" size="icon" asChild aria-label="Back to games">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <Link to="/" className="flex items-center gap-2 font-bold gradient-text">
            <Gamepad2 aria-hidden="true" />
            FrostPlay
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="font-medium">{game.title}</span>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
        <div className="mb-6">
          <p className="courier-eyebrow">PLAY IN YOUR BROWSER</p>
          <h1 className="text-fluid-2xl font-bold gradient-text">{game.title}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{game.description}</p>
        </div>
        {game.slug === "icebound-courier" ? (
          <IceboundCourier />
        ) : game.slug === "aurora-lines" ? (
          <AuroraLines />
        ) : game.slug === "comet-keeper" ? (
          <CometKeeper />
        ) : game.slug === "frost-runner" ? (
          <FrostRunner />
        ) : game.slug === "neon-puzzle" ? (
          <NeonPuzzle />
        ) : game.slug === "cyber-defense" ? (
          <CyberDefense />
        ) : (
          <Navigate to="/404" replace />
        )}
      </main>
    </div>
  );
}
