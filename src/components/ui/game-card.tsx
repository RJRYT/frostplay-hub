import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Gamepad2, Orbit, Play, ShieldCheck, Snowflake, Sparkles, Star, Zap } from "lucide-react";
import { Game } from "@/lib/games";
import { Link } from "react-router-dom";

interface GameCardProps {
  game: Game;
  className?: string;
  style?: React.CSSProperties;
}

export function GameCard({ game, className, style }: GameCardProps) {
  return (
    <Card className={`game-card glass-card hover:glow-primary transition-all duration-300 group ${className}`} style={style}>
      <CardHeader className="relative overflow-hidden">
        <div className="relative aspect-video rounded-lg overflow-hidden bg-gradient-primary">
          {game.thumbnail ? (
            <img
              src={game.thumbnail}
              alt={`${game.title} thumbnail`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className={`flex h-full flex-col items-center justify-center gap-3 ${game.slug === "aurora-lines" ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-400/40 via-slate-900 to-cyan-950" : game.slug === "comet-keeper" ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-400/35 via-slate-950 to-indigo-950" : game.slug === "frost-runner" ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-200/45 via-slate-800 to-blue-950" : game.slug === "neon-puzzle" ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-fuchsia-400/40 via-slate-950 to-violet-950" : game.slug === "cyber-defense" ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-400/35 via-slate-950 to-cyan-950" : "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-400/40 via-slate-900 to-indigo-950"}`}>
              {game.slug === "aurora-lines" ? (
                <Sparkles className="h-14 w-14 text-violet-100 drop-shadow-[0_0_18px_rgba(196,181,253,0.7)]" aria-hidden="true" />
              ) : game.slug === "comet-keeper" ? (
                <Orbit className="h-14 w-14 text-rose-100 drop-shadow-[0_0_18px_rgba(253,164,175,0.7)]" aria-hidden="true" />
              ) : game.slug === "frost-runner" ? (
                <Snowflake className="h-14 w-14 text-cyan-100 drop-shadow-[0_0_18px_rgba(165,243,252,0.7)]" aria-hidden="true" />
              ) : game.slug === "neon-puzzle" ? (
                <Zap className="h-14 w-14 text-fuchsia-100 drop-shadow-[0_0_18px_rgba(240,171,252,0.7)]" aria-hidden="true" />
              ) : game.slug === "cyber-defense" ? (
                <ShieldCheck className="h-14 w-14 text-emerald-100 drop-shadow-[0_0_18px_rgba(167,243,208,0.7)]" aria-hidden="true" />
              ) : (
                <Gamepad2 className="h-14 w-14 text-cyan-100 drop-shadow-[0_0_18px_rgba(103,232,249,0.65)]" aria-hidden="true" />
              )}
              <span className="font-bold tracking-[0.2em] text-white">{game.title.toUpperCase()}</span>
            </div>
          )}
          {game.featured && (
            <div className="absolute top-2 right-2">
              <Badge variant="secondary" className="glass flex items-center gap-1">
                <Star className="h-3 w-3" />
                Featured
              </Badge>
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <CardTitle className="text-fluid-lg gradient-text">{game.title}</CardTitle>
          <CardDescription className="text-fluid-sm text-muted-foreground line-clamp-2">
            {game.description}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-1">
          {game.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="card-content flex flex-col sm:flex-row gap-2 text-xs text-muted-foreground">
          {game.difficulty && (
            <div className="flex items-center gap-1">
              <span className="font-medium">Difficulty:</span>
              <span>{game.difficulty}</span>
            </div>
          )}
          {game.playTime && (
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{game.playTime}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button asChild className="neu-btn flex-1">
            <Link to={`/games/${game.slug}`} className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              Play
            </Link>
          </Button>
          
        </div>
      </CardContent>
    </Card>
  );
}