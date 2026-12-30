from time import sleep

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.igdb import IGDB_ERRORS, InvalidCredentialsError, get_game_data, get_trailer_from_igdb, is_igdb_configured
from services.database import get_db
import os, re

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

MAX_CONSECUTIVE_FAILURES = 3


def clean_title(filename: str) -> str:
    """Function for clean the game title"""
    #remove tudo entre parenteses e colchetes
    cleaned = re.sub(r'\[.*?\]', '', filename)
    cleaned = re.sub(r'\(.*?\)', '', cleaned)

    #remove todos os hifens e underscores
    cleaned = re.sub(r'[-_]+', ' ', cleaned)

    #remove remove espaços duplos
    cleaned = re.sub(r'\s+', ' ', cleaned)
    return cleaned.strip()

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
        cur.execute("SELECT * FROM gaming_hub_games ORDER BY title COLLATE NOCASE")
        rows = cur.fetchall()
    finally:
        conn.close()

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
        )
        for game in rows
    ]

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
            video_id = get_trailer_from_igdb(clean_title(game["title"]))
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

    use_igdb = is_igdb_configured()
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
                cover = genre = summary = banner = None

                if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                    use_igdb = False  # IGDB fora do ar: segue o scan sem metadados

                if use_igdb:
                    try:
                        cover, genre, summary, banner = get_game_data(clean_name_game)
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
                    "cover": cover or None,
                    "genre": genre or None,
                    "summary": summary or None,
                    # "" = já buscado no IGDB e sem banner; None = ainda não buscado
                    "banner": banner if use_igdb and banner is not None else None,
                }

                cur.execute(
                    """
                    INSERT INTO gaming_hub_games
                    (title, platform, rom_path, cover_url, genre, summary, banner_url)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (game["title"], game["platform"], game["rom_path"], game["cover"], game["genre"], game["summary"], game["banner"])
                )
                added.append(game)

        conn.commit()
    finally:
        conn.close()
    return added


@games_router.post("/enrich")
def enrich_games():
    if not is_igdb_configured():
        raise HTTPException(status_code=400, detail="Configure o IGDB no Perfil primeiro")

    conn = get_db()
    updated = not_found = failed = 0
    consecutive_failures = 0
    stopped_early = False
    games = []

    try:
        cur = conn.cursor()
        cur.execute("""SELECT * FROM gaming_hub_games
                       WHERE cover_url IS NULL OR cover_url = ''
                          OR genre IS NULL OR genre = ''
                          OR summary IS NULL OR summary = ''
                          OR banner_url IS NULL""")
        games = cur.fetchall()

        for game in games:
            if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                stopped_early = True
                break

            try:
                cover, genres, summary, banner = get_game_data(clean_title(game["title"]))
            except InvalidCredentialsError:
                raise HTTPException(status_code=400, detail="Credenciais do IGDB inválidas")
            except IGDB_ERRORS:
                failed += 1
                consecutive_failures += 1
                continue

            consecutive_failures = 0
            sleep(0.3)  # IGDB rate limit

            if not (cover or genres or summary or banner):
                # marca como "já buscado" para não consultar o banner de novo toda vez
                cur.execute("UPDATE gaming_hub_games SET banner_url = COALESCE(banner_url, '') WHERE id = ?", (game["id"],))
                conn.commit()
                not_found += 1
                continue

            # COALESCE mantém o valor antigo quando o IGDB não devolve aquele campo
            cur.execute("""UPDATE gaming_hub_games
                           SET cover_url = COALESCE(?, cover_url),
                               genre = COALESCE(?, genre),
                               summary = COALESCE(?, summary),
                               banner_url = ?
                           WHERE id = ?""",
                        (cover or None, genres or None, summary or None, banner or "", game["id"]))

            conn.commit()
            updated += 1
    finally:
        conn.close()

    attempted = updated + not_found + failed
    return {"total": len(games), "updated": updated, "not_found": not_found, "failed": failed,
            "stopped_early": stopped_early, "pending": len(games) - attempted}
