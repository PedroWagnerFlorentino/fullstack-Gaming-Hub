import requests
import time
from services.settings import get_config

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


def get_game_data(game_title: str) -> tuple[str, str, str, str]:
    """Retorna (capa, gêneros, sinopse, banner). Strings vazias quando não encontrado."""
    data = _query_igdb(
        f'search "{_escape(game_title)}"; '
        'fields name,cover.url,genres.name,summary,artworks.url,screenshots.url; limit 1;'
    )

    if not data:
        return "", "", "", ""

    game = data[0]
    cover = _image_url(game.get("cover"), "t_cover_big")

    # banner: prefere artwork oficial; se não houver, usa um screenshot
    images = game.get("artworks") or game.get("screenshots") or []
    banner = _image_url(images[0] if images else None, "t_1080p")

    genres = ", ".join(g["name"] for g in game.get("genres", []) if "name" in g)
    summary = game.get("summary", "")

    return cover, genres, summary, banner


def get_trailer_from_igdb(game_title: str) -> str | None:
    data = _query_igdb(f'search "{_escape(game_title)}"; fields name,videos.name,videos.video_id; limit 1;')

    if not data:
        return None

    videos = data[0].get("videos", [])
    if not videos:
        return None

    best = next((v for v in videos if "trailer" in v.get("name", "").lower()), videos[0])
    return best.get("video_id")
