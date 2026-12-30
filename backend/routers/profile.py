from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.igdb import InvalidCredentialsError, request_token, clear_token_cache
from services.settings import delete_settings, set_settings, get_config, get_settings
import requests

class ConfigRequest(BaseModel):
    client_id: str
    client_secret: str

class ConfigResponse(BaseModel):
    configured: bool
    client_id: str | None = None
    source: str | None = None

profile_routers = APIRouter()

ID_KEY = "igdb_client_id"
SECRET_KEY = "igdb_client_secret"
ID_ENV = "TWITCH_CLIENT_ID"
SECRET_ENV = "TWITCH_CLIENT_SECRET"


def current_status() -> ConfigResponse:
    client_id, source = get_config(ID_KEY, ID_ENV)
    secret, _ = get_config(SECRET_KEY, SECRET_ENV)
    configured = bool(client_id and secret)
    return ConfigResponse(
        configured=configured,
        client_id=client_id if configured else None,
        source=source if configured else None,
    )


@profile_routers.get("/get_config", response_model=ConfigResponse)
def get_configs():
    # Só é considerado configurado quando existem o ID **e** o secret
    return current_status()

@profile_routers.post("/set_config", response_model=ConfigResponse)
def set_config(config: ConfigRequest):
    client_id = config.client_id.strip()
    client_secret = config.client_secret.strip()

    if not client_id or not client_secret:
        raise HTTPException(status_code=400, detail="Client ID e Client Secret não podem ficar vazios.")

    try:
        request_token(client_id, client_secret)  # Verifica se as credenciais são válidas
    except InvalidCredentialsError:
        raise HTTPException(status_code=400, detail="Credenciais inválidas.")
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Erro ao conectar com a Twitch.")

    set_settings(ID_KEY, client_id)
    set_settings(SECRET_KEY, client_secret)
    clear_token_cache()

    return current_status()


@profile_routers.delete("/delete_config", response_model=ConfigResponse)
def delete_config():
    delete_settings(ID_KEY)
    delete_settings(SECRET_KEY)
    clear_token_cache()
    return current_status()


# ── Dados do usuário (nome, bio e tema do app) ──
USER_DEFAULTS = {"username": "Player", "bio": "", "avatar_color": "blue", "theme_mode": "dark"}
# a cor do avatar também é a cor do tema (frontend/src/index.css)
AVATAR_COLORS = {"blue", "cyan", "violet", "pink", "amber", "emerald"}
THEME_MODES = {"dark", "light"}


class UserProfile(BaseModel):
    username: str = USER_DEFAULTS["username"]
    bio: str = USER_DEFAULTS["bio"]
    avatar_color: str = USER_DEFAULTS["avatar_color"]
    theme_mode: str = USER_DEFAULTS["theme_mode"]


def _get_user() -> UserProfile:
    return UserProfile(**{
        field: get_settings(f"profile_{field}") or default
        for field, default in USER_DEFAULTS.items()
    })


@profile_routers.get("/user", response_model=UserProfile)
def get_user():
    return _get_user()


@profile_routers.put("/user", response_model=UserProfile)
def update_user(user: UserProfile):
    username = user.username.strip()
    if not username:
        raise HTTPException(status_code=400, detail="O nome de usuário não pode ficar vazio.")
    if len(username) > 24:
        raise HTTPException(status_code=400, detail="O nome de usuário deve ter no máximo 24 caracteres.")
    if len(user.bio) > 160:
        raise HTTPException(status_code=400, detail="A bio deve ter no máximo 160 caracteres.")
    if user.avatar_color not in AVATAR_COLORS:
        raise HTTPException(status_code=400, detail="Cor de avatar inválida.")
    if user.theme_mode not in THEME_MODES:
        raise HTTPException(status_code=400, detail="Modo de tema inválido.")

    set_settings("profile_username", username)
    set_settings("profile_bio", user.bio.strip())
    set_settings("profile_avatar_color", user.avatar_color)
    set_settings("profile_theme_mode", user.theme_mode)
    return _get_user()
