import requests
import time
from typing import NamedTuple
from services.settings import get_config
from services.titles import is_short_for, same_title

# plataforma do app -> id do console no IGDB
IGDB_PLATFORMS = {"PlayStation2": 8, "Nintendo Switch": 130, "Nintendo 3DS": 37, "Nintendo DS": 20}

# DLC, expansão, mod, temporada, fork, pacote e atualização: não são o jogo em si
IGNORED_GAME_TYPES = (1, 2, 5, 7, 12, 13, 14)

# tipos de arte que servem de banner, do melhor para o pior:
# arte principal com logo, sem logo, arte comum
BANNER_ARTWORK_TYPES = [3, 2, 1]

class InvalidCredentialsError(Exception):
    pass
class IgdbNotConfiguredError(Exception):
    pass

# Erros que podem ocorrer ao consultar o IGDB e que não devem derrubar um scan inteiro
IGDB_ERRORS = (requests.RequestException, InvalidCredentialsError, IgdbNotConfiguredError, ValueError)

_token_cache = {"token": None, "expires_at": 0.0, "client_id": None, "client_secret": None}

def request_token(client_id: str, client_secret: str) -> dict:
    response = requests.post(
        "https://id.twitch.tv/oauth2/token",
        params={
            "client_id": client_id,
            "client_secret": client_secret,
            "grant_type": "client_credentials",
        },
        timeout=(5, 10),
    )
    if response.status_code in (400, 403):  # invalid id / invalid secret
        raise InvalidCredentialsError()
    response.raise_for_status()
    return response.json()  # contains "access_token" and "expires_in"


def get_credentials() -> tuple[str, str] | None:
    # Mesmas variáveis de ambiente usadas no router de perfil (.env)
    client_id = get_config("igdb_client_id", "TWITCH_CLIENT_ID")[0]
    client_secret = get_config("igdb_client_secret", "TWITCH_CLIENT_SECRET")[0]

    if not client_id or not client_secret:
        return None

    return client_id, client_secret


def clear_token_cache():
    _token_cache.update(token=None, expires_at=0.0, client_id=None, client_secret=None)


def get_token(client_id: str, client_secret: str) -> str:
    cache = _token_cache
    is_same_credentials = (
        cache["client_id"] == client_id
        and cache["client_secret"] == client_secret
    )
    if cache["token"] and cache["expires_at"] > time.time() and is_same_credentials:
        return cache["token"]

    data = request_token(client_id, client_secret)
    cache.update(
        token= data["access_token"],
        expires_at= time.time() + data["expires_in"] - 60,  # refresh 1 minute early
        client_id= client_id,
        client_secret= client_secret
    )
    return cache["token"]


def _igdb_headers() -> dict:
    credentials = get_credentials()
    if credentials is None:
        raise IgdbNotConfiguredError()
    client_id, client_secret = credentials
    token = get_token(client_id, client_secret)
    return {"Client-ID": client_id, "Authorization": f"Bearer {token}"}


def is_igdb_configured() -> bool:
    return get_credentials() is not None


def _escape(text: str) -> str:
    """Escapa aspas para não quebrar a query Apicalypse do IGDB."""
    return text.replace("\\", " ").replace('"', '\\"')


def _query_igdb(body: str) -> list:
    response = requests.post(
        "https://api.igdb.com/v4/games",
        headers=_igdb_headers(),
        data=body,
        timeout=(5, 10),
    )
    if response.status_code == 401:
        # token expirado/revogado: descarta o cache para a próxima tentativa
        clear_token_cache()
        raise InvalidCredentialsError()
    response.raise_for_status()
    return response.json()


def _image_url(image: dict | None, size: str) -> str:
    url = (image or {}).get("url", "")
    if not url:
        return ""
    return "https:" + url.replace("t_thumb", size)


class GameData(NamedTuple):
    """Dados de um jogo. Campo vazio = o IGDB não tem."""
    cover: str = ""
    genres: str = ""
    summary: str = ""
    banner: str = ""
    trailer: str = ""


def get_game_data(title: str, platform: str) -> GameData:
    game = _find_game(title, platform)
    if game is None:
        return GameData()

    return GameData(
        cover=_image_url(game.get("cover"), "t_cover_big"),
        genres=", ".join(g["name"] for g in game.get("genres", []) if "name" in g),
        summary=game.get("summary", ""),
        banner=_pick_banner(game),
        trailer=_pick_trailer(game),
    )


def _find_game(title: str, platform: str) -> dict | None:
    """Procura o jogo pelo nome E pelo console. Sem certeza, devolve None: melhor sem dados que com dados errados."""
    # a 2ª busca acha nomes que o IGDB escreve junto: "Pokemon Heart Gold" -> "Pokémon HeartGold"
    for search in (title, title.split(" ")[0]):
        game = _best_match(title, _search_games(search, platform))
        if game:
            return game
    return None


def _search_games(search: str, platform: str) -> list:
    filters = f"game_type != ({','.join(map(str, IGNORED_GAME_TYPES))})"
    if platform in IGDB_PLATFORMS:
        filters += f" & platforms = ({IGDB_PLATFORMS[platform]})"

    return _query_igdb(
        f'search "{_escape(search)}"; where {filters}; limit 100; '
        "fields name,alternative_names.name,cover.url,genres.name,summary,videos.name,videos.video_id,"
        "artworks.url,artworks.width,artworks.height,artworks.artwork_type,"
        "screenshots.url,screenshots.width,screenshots.height;"
    )


def _best_match(title: str, results: list) -> dict | None:
    for game in results:
        if same_title(title, game["name"]):
            return game
    for game in results:
        if any(same_title(title, alt["name"]) for alt in game.get("alternative_names", [])):
            return game

    # nome incompleto: só vale quando um único jogo combina
    matches = [game for game in results if is_short_for(title, game["name"])]
    return matches[0] if len(matches) == 1 else None


def _pick_banner(game: dict) -> str:
    """Melhor imagem deitada. Logotipos, ícones e imagens pequenas ficam de fora."""
    artworks = [a for a in game.get("artworks", []) if a.get("artwork_type") in BANNER_ARTWORK_TYPES]
    artworks.sort(key=lambda a: BANNER_ARTWORK_TYPES.index(a["artwork_type"]))
    screenshots = game.get("screenshots", [])

    # 1º arte grande, 2º print grande, 3º arte média (print médio fica feio ampliado)
    for images, min_width in ((artworks, 1000), (screenshots, 1000), (artworks, 600)):
        for image in images:
            width, height = image.get("width", 0), image.get("height", 0)
            if width >= min_width and height and 1.3 <= width / height <= 2.2:
                return _image_url(image, "t_720p")
    return ""


def _pick_trailer(game: dict) -> str:
    videos = game.get("videos", [])
    trailer = next((v for v in videos if "trailer" in v.get("name", "").lower()), None)
    return (trailer or {}).get("video_id", "")
