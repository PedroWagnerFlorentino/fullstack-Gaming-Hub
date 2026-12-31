import os
import sqlite3

# Caminho absoluto: o banco é sempre o mesmo, independente da pasta de onde o servidor é iniciado.
# GAMING_HUB_DB troca o arquivo (testes, ou a pasta de dados do usuário no app desktop).
DB_PATH = os.environ.get("GAMING_HUB_DB") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "gaming_hub.db")

def get_db():
    """Função para criar o database e a conecção"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row #Para que o cursor retorne dicionários ao invés de tuplas
    return conn

def init_db_games(conn):
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS gaming_hub_games (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title VARCHAR(150),
            platform VARCHAR(150),
            rom_path VARCHAR(2000) UNIQUE,
            cover_url VARCHAR(500),
            genre VARCHAR(500),
            summary TEXT,
            trailer_video_id TEXT,
            banner_url VARCHAR(500),
            is_favorite INTEGER NOT NULL DEFAULT 0,
            is_ignored INTEGER NOT NULL DEFAULT 0
        );
        """
    )

    # migração: bancos criados antes destas colunas existirem
    columns = {row["name"] for row in cur.execute("PRAGMA table_info(gaming_hub_games)")}
    if "banner_url" not in columns:
        cur.execute("ALTER TABLE gaming_hub_games ADD COLUMN banner_url VARCHAR(500)")
    if "is_favorite" not in columns:
        cur.execute("ALTER TABLE gaming_hub_games ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0")
    if "is_ignored" not in columns:
        cur.execute("ALTER TABLE gaming_hub_games ADD COLUMN is_ignored INTEGER NOT NULL DEFAULT 0")

    conn.commit()
    
def init_db_emulators(conn):
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS gaming_hub_emulators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            platform VARCHAR(150) UNIQUE,
            emulator_path VARCHAR(2000)
        );
        """
    )

    conn.commit()


def init_db_play_sessions(conn):
    cur = conn.cursor()

    # uma linha por vez que o jogo foi aberto; totais e "último jogado" são calculados daqui
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS play_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id INTEGER NOT NULL REFERENCES gaming_hub_games(id),
            started_at TEXT NOT NULL,
            ended_at TEXT NOT NULL,
            duration_seconds INTEGER NOT NULL DEFAULT 0
        );
        """
    )
    cur.execute("CREATE INDEX IF NOT EXISTS idx_play_sessions_game ON play_sessions (game_id)")

    conn.commit()


def init_db_profile_settings(conn):
    cur = conn.cursor()

    # KEY = TWITCH_CLIENT_ID  VALUE = TWITCH_CLIENT_SECRET

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS gaming_hub_settings (
            key TEXT PRIMARY KEY,
            value TEXT
        );
        """
    )

    conn.commit()