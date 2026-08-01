const BASE = process.env.NEXT_PUBLIC_API_URL || "https://marvelrecs-backend.onrender.com/api";

// ─── Token helpers ─────────────────────────────────────────────────────────
export function getAccess(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access");
}
export function getRefresh(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refresh");
}
export function saveTokens(access: string, refresh: string) {
  localStorage.setItem("access", access);
  localStorage.setItem("refresh", refresh);
}
export function clearTokens() {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
}

// ─── Core fetch wrapper ────────────────────────────────────────────────────
async function req<T>(
  path: string,
  options: RequestInit = {},
  auth = false
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (auth) {
    const token = getAccess();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      msg = err.error || err.detail || JSON.stringify(err);
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ─── Types ─────────────────────────────────────────────────────────────────
export interface User {
  id: number;
  email: string;
  username: string;
  is_google_user: boolean;
  profile_picture: string | null;
}
export interface AuthResponse {
  user: User;
  tokens: { access: string; refresh: string };
}
export interface Movie {
  id: number;
  title: string;
  year: number | null;
  type: string | null;
  genre: string | null;
  universe: string | null;
  mcu_phase: string | null;
  imdb_rating: number | null;
  tmdb_rating: number | null;
  rt_score: number | null;
  poster_url: string | null;
  is_mcu_canon: boolean;
  is_tv_series: boolean;
  popularity: number | null;
}
export interface CastMember {
  id: number;
  actor_name: string;
  character: string | null;
  cast_order: number | null;
  popularity: number | null;
  profile_path: string | null;
}
export interface MovieDetail extends Movie {
  imdb_id: string | null;
  tmdb_id: number | null;
  rated: string | null;
  runtime_min: number | null;
  director: string | null;
  writer: string | null;
  actors: string | null;
  plot: string | null;
  tagline: string | null;
  language: string | null;
  country: string | null;
  awards: string | null;
  box_office_usd: number | null;
  budget_usd: number | null;
  revenue_usd: number | null;
  mcu_phase: string | null;
  collection_name: string | null;
  tmdb_keywords: string | null;
  tmdb_votes: number | null;
  imdb_votes: string | null;
  metacritic_score: number | null;
  episode_count: number | null;
  season_count: number | null;
  network: string | null;
  status: string | null;
  cast_members: CastMember[];
}
export interface MovieListResponse {
  count: number;
  results: Movie[];
}
export interface RecommendResult {
  movie: Movie;
  score: number;
}
export interface WatchEntry {
  id: number;
  movie: number;
  movie_detail: Movie;
  watched_at: string;
  completed: boolean;
}
export interface RatingEntry {
  id: number;
  movie: number;
  movie_detail: Movie;
  score: number;
  review: string | null;
  rated_at: string;
}
export interface FavoriteEntry {
  id: number;
  movie: number;
  movie_detail: Movie;
  added_at: string;
}

// ─── Auth ──────────────────────────────────────────────────────────────────
export const authApi = {
  register: (email: string, username: string, password: string) =>
    req<AuthResponse>("/auth/register/", {
      method: "POST",
      body: JSON.stringify({ email, username, password }),
    }),

  login: (email: string, password: string) =>
    req<AuthResponse>("/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => req<User>("/auth/me/", {}, true),

  refresh: (refresh: string) =>
    req<{ access: string }>("/auth/token/refresh/", {
      method: "POST",
      body: JSON.stringify({ refresh }),
    }),

  googleLogin: (idToken: string) =>
    req<AuthResponse>("/auth/google/", {
      method: "POST",
      body: JSON.stringify({ id_token: idToken }),
    }),
};

// ─── Movies ────────────────────────────────────────────────────────────────
export interface MovieFilters {
  search?: string;
  universe?: string;
  phase?: string;
  genre?: string;
  type?: string;
  canon?: string;
  year_from?: string;
  year_to?: string;
}

export const moviesApi = {
  list: (filters: MovieFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    return req<MovieListResponse>(`/movies/?${params}`);
  },

  detail: (id: number) => req<MovieDetail>(`/movies/${id}/`),

  universes: () => req<string[]>("/movies/universes/"),

  phases: () => req<string[]>("/movies/phases/"),
};

// ─── Recommendations ───────────────────────────────────────────────────────
export const recommendApi = {
  similar: (movieId: number, topN = 8) =>
    req<RecommendResult[]>(`/recommendations/similar/${movieId}/?top_n=${topN}`),

  query: (query: string, topN = 10) =>
    req<RecommendResult[]>("/recommendations/query/", {
      method: "POST",
      body: JSON.stringify({ query, top_n: topN }),
    }),

  genre: (genre: string, topN = 10) =>
    req<RecommendResult[]>(`/recommendations/genre/?genre=${encodeURIComponent(genre)}&top_n=${topN}`),

  forMe: (topN = 10) =>
    req<RecommendResult[] | { message: string }>("/recommendations/for-me/?top_n=" + topN, {}, true),
};

// ─── User interactions ─────────────────────────────────────────────────────
export const userApi = {
  // Watch history
  getHistory: () => req<WatchEntry[]>("/recommendations/history/", {}, true),
  addWatch: (movieId: number) =>
    req<WatchEntry>("/recommendations/history/", {
      method: "POST",
      body: JSON.stringify({ movie: movieId, completed: true }),
    }, true),
  removeWatch: (movieId: number) =>
    req<void>("/recommendations/history/", {
      method: "DELETE",
      body: JSON.stringify({ movie: movieId }),
    }, true),

  // Ratings
  getRatings: () => req<RatingEntry[]>("/recommendations/ratings/", {}, true),
  rateMovie: (movieId: number, score: number, review = "") =>
    req<RatingEntry>("/recommendations/ratings/", {
      method: "POST",
      body: JSON.stringify({ movie: movieId, score, review }),
    }, true),
  deleteRating: (movieId: number) =>
    req<void>("/recommendations/ratings/", {
      method: "DELETE",
      body: JSON.stringify({ movie: movieId }),
    }, true),

  // Favorites
  getFavorites: () => req<FavoriteEntry[]>("/recommendations/favorites/", {}, true),
  addFavorite: (movieId: number) =>
    req<FavoriteEntry>("/recommendations/favorites/", {
      method: "POST",
      body: JSON.stringify({ movie: movieId }),
    }, true),
  removeFavorite: (movieId: number) =>
    req<void>("/recommendations/favorites/", {
      method: "DELETE",
      body: JSON.stringify({ movie: movieId }),
    }, true),
};
