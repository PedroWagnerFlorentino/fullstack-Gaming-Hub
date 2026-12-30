from time import sleep

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.igdb import IGDB_ERRORS, GameData, InvalidCredentialsError, get_game_data, is_igdb_configured
from services.covers import CoverFinder
from services.database import get_db
from services.playtime import playing_ids
from services.titles import clean_title
import os

class ScanRequest(BaseModel):
    folders: list[str]


class GamesResponse(BaseModel):
    id: int
    title: str
    platform: str
    cover: str | None = None
    genres: str | None = None
    summary: str | None = None
    trailer_video_id: str | None = None
    banner: str | None = None
    rom_path: str
    is_favorite: bool = False
    is_playing: bool = False
    playtime_seconds: int = 0
    last_played: str | None = None


class FavoriteRequest(BaseModel):
    is_favorite: bool


class SessionResponse(BaseModel):
    id: int
    started_at: str
    ended_at: str
    duration_seconds: int


MAX_CONSECUTIVE_FAILURES = 3


ROM_EXTENSIONS = {
    ".iso": "PlayStation2",
    ".bin": "PlayStation2",
    ".nsp": "Nintendo Switch",
    ".xci": "Nintendo Switch",
    ".3ds": "Nintendo 3DS",
    ".nds": "Nintendo DS"
}

games_router = APIRouter()

@games_router.get("/", response_model=list[GamesResponse])
def get_games():
    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute(
            """SELECT g.*,
                      COALESCE(SUM(s.duration_seconds), 0) AS playtime_seconds,
                      MAX(s.started_at) AS last_played
               FROM gaming_hub_games g LEFT JOIN play_sessions s ON s.game_id = g.id
               GROUP BY g.id
               ORDER BY g.title COLLATE NOCASE"""
        )
        rows = cur.fetchall()
    finally:
        conn.close()

    playing = playing_ids()

    return [
        GamesResponse(
            id=game["id"],
            title=game["title"],
            platform=game["platform"],
            cover=game["cover_url"] or None,
            genres=game["genre"] or None,
            summary=game["summary"] or None,
            trailer_video_id=game["trailer_video_id"] or None,
            banner=game["banner_url"] or None,
            rom_path=game["rom_path"],
            is_favorite=bool(game["is_favorite"]),
            is_playing=game["id"] in playing,
            playtime_seconds=game["playtime_seconds"],
            last_played=game["last_played"],
        )
        for game in rows
    ]


@games_router.patch("/{game_id}/favorite")
def set_favorite(game_id: int, body: FavoriteRequest):
    conn = get_db()
    try:
        cur = conn.execute("UPDATE gaming_hub_games SET is_favorite = ? WHERE id = ?", (body.is_favorite, game_id))
        conn.commit()
    finally:
        conn.close()

    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Jogo não encontrado")
    return {"id": game_id, "is_favorite": body.is_favorite}


@games_router.get("/{game_id}/sessions", response_model=list[SessionResponse])
def get_sessions(game_id: int, limit: int = 20):
    """Últimas vezes que o jogo foi aberto, da mais recente para a mais antiga."""
    conn = get_db()
    try:
        rows = conn.execute(
            """SELECT id, started_at, ended_at, duration_seconds FROM play_sessions
               WHERE game_id = ? ORDER BY id DESC LIMIT ?""",
            (game_id, limit),
        ).fetchall()
    finally:
        conn.close()
    return [dict(row) for row in rows]


@games_router.get("/{game_id}/trailer")
def get_trailer_id(game_id: int):
    conn = get_db()
    try:
        cur = conn.cursor()

        cur.execute("SELECT * FROM gaming_hub_games WHERE id=?",(game_id,))
        game = cur.fetchone()

        if not game:
            raise HTTPException(status_code=404, detail="Jogo não encontrado")

        cached = game["trailer_video_id"]
        if cached is not None:  # "" significa: já buscado, não existe trailer
            return {"video_id": cached or None}

        if not is_igdb_configured():
            return {"video_id": None}

        try:
            video_id = get_game_data(clean_title(game["title"]), game["platform"]).trailer
        except IGDB_ERRORS:
            raise HTTPException(status_code=502, detail="Não foi possível consultar o IGDB agora.")

        cur.execute(
            "UPDATE gaming_hub_games SET trailer_video_id = ? WHERE id = ?",
            (video_id or "", game_id),
        )
        conn.commit()
        return {"video_id": video_id}
    finally:
        conn.close()


@games_router.post("/scan")
def scan_folder(folders: ScanRequest):
    paths = [folder.strip() for folder in folders.folders if folder.strip()]
    if not paths:
        raise HTTPException(status_code=400, detail="Informe ao menos uma pasta.")

    for folder in paths:
        if not os.path.isdir(folder):
            raise HTTPException(status_code=404, detail=f"A pasta '{folder}' não existe ou não é um diretório.")

    covers = CoverFinder()
    use_igdb = is_igdb_configured()  # opcional: gêneros, sinopse, banner e trailer
    added = []
    consecutive_failures = 0

    conn = get_db()
    try:
        cur = conn.cursor()

        for folder in paths:
            for file in os.listdir(folder):
                name, ext = os.path.splitext(file)
                ext = ext.lower()  # aceita .ISO, .Nsp etc.

                if ext not in ROM_EXTENSIONS:
                    continue

                rom_path = os.path.join(folder, file)
                if not os.path.isfile(rom_path):
                    continue

                cur.execute("SELECT 1 FROM gaming_hub_games WHERE rom_path=?", (rom_path,))
                if cur.fetchone():
                    continue  # jogo já cadastrado

                clean_name_game = clean_title(name)
                cover = covers.find(ROM_EXTENSIONS[ext], rom_path)
                data = None  # None = ainda não buscado no IGDB

                if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                    use_igdb = False  # IGDB fora do ar: segue o scan sem metadados

                if use_igdb:
                    try:
                        data = get_game_data(clean_name_game, ROM_EXTENSIONS[ext])
                        consecutive_failures = 0
                    except InvalidCredentialsError:
                        use_igdb = False
                    except IGDB_ERRORS:
                        consecutive_failures += 1
                    sleep(0.3)  # evita o rate limit do IGDB (4 req/s)

                game = {
                    "title": clean_name_game,
                    "platform": ROM_EXTENSIONS[ext],
                    "rom_path": rom_path,
                    "cover": cover or (data.cover if data else None) or None,
                    "genre": data.genres if data else None,
                    "summary": data.summary if data else None,
                    "banner": data.banner if data else None,
                    "trailer": data.trailer if data else None,
                }

                cur.execute(
                    """
                    INSERT INTO gaming_hub_games
                    (title, platform, rom_path, cover_url, genre, summary, banner_url, trailer_video_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (game["title"], game["platform"], game["rom_path"], game["cover"], game["genre"], game["summary"], game["banner"], game["trailer"])
                )
                # salva a cada jogo: não trava o banco durante o scan (ex.: jogo aberto salvando o tempo)
                conn.commit()
                added.append(game)
    finally:
        conn.close()
    return added


@games_router.post("/enrich")
def enrich_games():
    """Com IGDB: busca de novo os dados de todos os jogos. Sem IGDB: só as capas que faltam."""
    use_igdb = is_igdb_configured()
    covers = CoverFinder()
    updated = not_found = failed = 0
    consecutive_failures = 0

    conn = get_db()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM gaming_hub_games WHERE ? OR cover_url IS NULL OR cover_url = ''", (use_igdb,))
        games = cur.fetchall()

        for game in games:
            if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                break  # IGDB fora do ar

            cover = covers.find(game["platform"], game["rom_path"])

            if not use_igdb:
                if cover:
                    cur.execute("UPDATE gaming_hub_games SET cover_url = ? WHERE id = ?", (cover, game["id"]))
                    conn.commit()
                    updated += 1
                else:
                    not_found += 1
                continue

            try:
                data = get_game_data(clean_title(game["title"]), game["platform"])
            except InvalidCredentialsError:
                raise HTTPException(status_code=400, detail="Credenciais do IGDB inválidas")
            except IGDB_ERRORS:
                failed += 1
                consecutive_failures += 1
                continue

            consecutive_failures = 0
            sleep(0.3)  # IGDB rate limit

            # troca tudo, mesmo por vazio: o que estava salvo pode ser de outro jogo
            cur.execute("""UPDATE gaming_hub_games
                           SET cover_url = ?, genre = ?, summary = ?, banner_url = ?, trailer_video_id = ?
                           WHERE id = ?""",
                        (cover or data.cover or game["cover_url"], data.genres, data.summary,
                         data.banner, data.trailer, game["id"]))
            conn.commit()
            if data == GameData():
                not_found += 1
            else:
                updated += 1
    finally:
        conn.close()

    pending = len(games) - (updated + not_found + failed)
    return {"total": len(games), "updated": updated, "not_found": not_found, "failed": failed,
            "stopped_early": pending > 0, "pending": pending}
