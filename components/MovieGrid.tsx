import { Movie, RecommendResult } from "@/lib/api";
import MovieCard from "./MovieCard";

interface Props {
  movies?: Movie[];
  results?: RecommendResult[];
  showScore?: boolean;
}

export default function MovieGrid({ movies, results, showScore }: Props) {
  const items: { movie: Movie; score?: number }[] = results
    ? results.map(r => ({ movie: r.movie, score: r.score }))
    : (movies ?? []).map(m => ({ movie: m }));

  if (items.length === 0) {
    return (
      <div style={{ padding: "60px 0", textAlign: "center", color: "var(--muted)", fontSize: ".9rem" }}>
        No movies found.
      </div>
    );
  }

  return (
    <div className="movie-grid stagger">
      {items.map(({ movie, score }) => (
        <MovieCard key={movie.id} movie={movie} score={score} showScore={showScore} />
      ))}
    </div>
  );
}
