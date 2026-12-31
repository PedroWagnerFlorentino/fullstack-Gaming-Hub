from fastapi import APIRouter
from pydantic import BaseModel
from services.database import get_db
from services.playtime import playing_ids


class MostPlayed(BaseModel):
    id: int
    title: str
    platform: str
    cover: str | None = None
    playtime_seconds: int


class StatsResponse(BaseModel):
    total_seconds: int
    sessions: int
    games_played: int
    most_played: list[MostPlayed]


stats_router = APIRouter()


@stats_router.get("/", response_model=StatsResponse)
def get_stats():
    conn = get_db()
    try:
        totals = conn.execute(
            """SELECT COALESCE(SUM(s.duration_seconds), 0) AS total_seconds,
                      COUNT(*) AS sessions,
                      COUNT(DISTINCT s.game_id) AS games_played
               FROM play_sessions s JOIN gaming_hub_games g ON g.id = s.game_id
               WHERE g.is_ignored = 0"""
        ).fetchone()
        most_played = conn.execute(
            """SELECT g.id, g.title, g.platform, g.cover_url AS cover, SUM(s.duration_seconds) AS playtime_seconds
               FROM play_sessions s JOIN gaming_hub_games g ON g.id = s.game_id
               WHERE g.is_ignored = 0
               GROUP BY g.id
               HAVING playtime_seconds > 0
               ORDER BY playtime_seconds DESC
               LIMIT 5"""
        ).fetchall()
    finally:
        conn.close()

    return StatsResponse(**dict(totals), most_played=[MostPlayed(**dict(row)) for row in most_played])


@stats_router.get("/playing", response_model=list[int])
def get_playing():
    """Ids dos jogos abertos agora. Não toca no banco."""
    return playing_ids()
