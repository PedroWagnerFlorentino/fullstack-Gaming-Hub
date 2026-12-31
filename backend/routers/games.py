from time import sleep

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.igdb import IGDB_ERRORS, GameData, InvalidCredentialsError, get_game_data, is_igdb_configured
from services.covers import CoverFinder
from services.database import get_db
from services.platforms import IGDB_PLATFORMS, SHARED_EXTENSIONS
from services.playtime import playing_ids
from services.scanner import find_roms, path_key
from services.titles import clean_title, rom_name
import os

class ScanRequest(BaseModel):
    folders: list[str]


class PendingRom(BaseModel):
    rom_path: str
    options: list[str]  # consoles que usam essa extensão


class ScanResponse(BaseModel):
    added: int
    pending: list[PendingRom]


class RomChoice(BaseModel):
    rom_path: str
    platform: str


class AddRequest(BaseModel):
    games: list[RomChoice]


class PlatformRequest(BaseModel):
    platform: str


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


class IgnoredRequest(BaseModel):
    is_ignored: bool


class IgnoredGameResponse(BaseModel):
    id: int
    title: str
    platform: str
    cover: str | None = None
    rom_path: str


class SessionResponse(BaseModel):
    id: int
    started_at: str
    ended_at: str
    duration_seconds: int


MAX_CONSECUTIVE_FAILURES = 3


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
               WHERE g.is_ignored = 0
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


def _refuse_if_playing(game_id: int):
    if game_id in playing_ids():
        raise HTTPException(status_code=409, detail="Feche o jogo antes de removê-lo da biblioteca.")


@games_router.get("/ignored", response_model=list[IgnoredGameResponse])
def get_ignored_games():
    conn = get_db()
    try:
        rows = conn.execute(
            """SELECT id, title, platform, cover_url AS cover, rom_path FROM gaming_hub_games
               WHERE is_ignored = 1 ORDER BY title COLLATE NOCASE"""
        ).fetchall()
    finally:
        conn.close()
    return [dict(row) for row in rows]


@games_router.patch("/{game_id}/ignored")
def set_ignored(game_id: int, body: IgnoredRequest):
    """Esconde o jogo sem apagar a linha: o scan vê que ele já existe e não cadastra de novo."""
    if body.is_ignored:
        _refuse_if_playing(game_id)

    conn = get_db()
    try:
        cur = conn.execute("UPDATE gaming_hub_games SET is_ignored = ? WHERE id = ?", (body.is_ignored, game_id))
        conn.commit()
    finally:
        conn.close()

    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Jogo não encontrado")
    return {"id": game_id, "is_ignored": body.is_ignored}


@games_router.delete("/{game_id}")
def delete_game(game_id: int):
    """Apaga o cadastro e as horas do jogo. O arquivo da ROM não é tocado, então um novo scan traz o jogo de volta."""
    _refuse_if_playing(game_id)

    conn = get_db()
    try:
        # as duas exclusões na mesma transação: ou vão juntas, ou nenhuma vai
        conn.execute("DELETE FROM play_sessions WHERE game_id = ?", (game_id,))
        cur = conn.execute("DELETE FROM gaming_hub_games WHERE id = ?", (game_id,))
        conn.commit()
    finally:
        conn.close()

    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Jogo não encontrado")
    return {"id": game_id}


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


def _known_paths(conn) -> set[str]:
    """Inclui os ignorados: por isso eles não voltam no scan."""
    return {path_key(row["rom_path"]) for row in conn.execute("SELECT rom_path FROM gaming_hub_games")}


@games_router.post("/scan", response_model=ScanResponse)
def scan_folder(folders: ScanRequest):
    """Procura nas pastas e subpastas. Cadastra o que tem certeza e devolve em `pending` o que precisa de escolha."""
    paths = [os.path.normpath(folder.strip()) for folder in folders.folders if folder.strip()]
    if not paths:
        raise HTTPException(status_code=400, detail="Informe ao menos uma pasta.")

    for folder in paths:
        if not os.path.isdir(folder):
            raise HTTPException(status_code=404, detail=f"A pasta '{folder}' não existe ou não é um diretório.")

    conn = get_db()
    try:
        known = _known_paths(conn)
        found = [rom for folder in paths for rom in find_roms(folder, known)]
        added = _register(conn, [(rom.path, rom.platforms[0]) for rom in found if len(rom.platforms) == 1])
    finally:
        conn.close()

    pending = [PendingRom(rom_path=rom.path, options=rom.platforms) for rom in found if len(rom.platforms) > 1]
    return ScanResponse(added=added, pending=pending)


@games_router.post("/add", response_model=ScanResponse)
def add_games(body: AddRequest):
    """Cadastra os jogos em que a pessoa escolheu o console."""
    for rom in body.games:
        ext = os.path.splitext(rom.rom_path)[1].lower()
        if rom.platform not in SHARED_EXTENSIONS.get(ext, []) or not os.path.isfile(rom.rom_path):
            raise HTTPException(status_code=400, detail=f"Não dá para cadastrar este arquivo como {rom.platform}:\n{rom.rom_path}")

    conn = get_db()
    try:
        known = _known_paths(conn)
        choices = {path_key(rom.rom_path): rom for rom in body.games}  # sem repetidos
        added = _register(conn, [(os.path.normpath(rom.rom_path), rom.platform) for key, rom in choices.items()
                                 if key not in known])
    finally:
        conn.close()
    return ScanResponse(added=added, pending=[])


def _register(conn, roms: list[tuple[str, str]]) -> int:
    """Busca capa e dados de cada (caminho, plataforma) e salva no banco. Devolve quantos entraram."""
    covers = CoverFinder()
    use_igdb = is_igdb_configured()  # opcional: gêneros, sinopse, banner e trailer
    consecutive_failures = 0

    for rom_path, platform in roms:
        title = clean_title(rom_name(rom_path))
        cover = covers.find(platform, rom_path)
        data = None  # None = ainda não buscado no IGDB

        if consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
            use_igdb = False  # IGDB fora do ar: segue o scan sem metadados

        if use_igdb:
            try:
                data = get_game_data(title, platform)
                consecutive_failures = 0
            except InvalidCredentialsError:
                use_igdb = False
            except IGDB_ERRORS:
                consecutive_failures += 1
            sleep(0.3)  # evita o rate limit do IGDB (4 req/s)

        conn.execute(
            """
            INSERT INTO gaming_hub_games
            (title, platform, rom_path, cover_url, genre, summary, banner_url, trailer_video_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (title, platform, rom_path, cover or (data.cover if data else None) or None,
             data.genres if data else None, data.summary if data else None,
             data.banner if data else None, data.trailer if data else None),
        )
        # salva a cada jogo: não trava o banco durante o scan (ex.: jogo aberto salvando o tempo)
        conn.commit()
    return len(roms)


@games_router.patch("/{game_id}/platform")
def set_platform(game_id: int, body: PlatformRequest):
    """Corrige o console de um jogo e busca a capa e os dados de novo, porque os antigos eram de outro console."""
    if body.platform not in IGDB_PLATFORMS:
        raise HTTPException(status_code=400, detail="Console desconhecido.")
    if game_id in playing_ids():
        raise HTTPException(status_code=409, detail="Feche o jogo antes de trocar o console.")

    conn = get_db()
    try:
        game = conn.execute("SELECT title, rom_path FROM gaming_hub_games WHERE id = ?", (game_id,)).fetchone()
        if game is None:
            raise HTTPException(status_code=404, detail="Jogo não encontrado")

        cover = CoverFinder().find(body.platform, game["rom_path"])
        data = None
        if is_igdb_configured():
            try:
                data = get_game_data(clean_title(game["title"]), body.platform)
            except IGDB_ERRORS:
                pass  # troca o console mesmo sem os dados; "Atualizar metadados" no perfil busca depois

        conn.execute(
            """UPDATE gaming_hub_games
               SET platform = ?, cover_url = ?, genre = ?, summary = ?, banner_url = ?, trailer_video_id = ?
               WHERE id = ?""",
            (body.platform, cover or (data.cover if data else None) or None,
             data.genres if data else None, data.summary if data else None,
             data.banner if data else None, data.trailer if data else None, game_id),
        )
        conn.commit()
    finally:
        conn.close()
    return {"id": game_id, "platform": body.platform}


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
        cur.execute("SELECT * FROM gaming_hub_games WHERE is_ignored = 0 AND (? OR cover_url IS NULL OR cover_url = '')", (use_igdb,))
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
