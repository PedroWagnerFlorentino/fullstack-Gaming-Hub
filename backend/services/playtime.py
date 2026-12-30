"""Conta o tempo de jogo esperando o emulador fechar.

Cada jogo aberto tem uma thread parada em process.wait(). Quem acorda a thread é o Windows,
quando o processo termina, então ela não gasta CPU durante o jogo. A cada HEARTBEAT ela só
salva o tempo no banco, para não perder a sessão se o PC desligar.
"""
import subprocess
import time
from datetime import datetime, timezone
from threading import Lock, Thread

from services.database import get_db

HEARTBEAT = 5 * 60  # segundos

_playing: set[int] = set()  # ids dos jogos abertos agora
_lock = Lock()


def reserve(game_id: int) -> bool:
    """Marca o jogo como aberto. False se ele já estava (ex.: clique duplo em Jogar)."""
    with _lock:
        if game_id in _playing:
            return False
        _playing.add(game_id)
        return True


def release(game_id: int):
    with _lock:
        _playing.discard(game_id)


def playing_ids() -> list[int]:
    with _lock:
        return sorted(_playing)


def track(game_id: int, process: subprocess.Popen):
    """Começa a contar o tempo do jogo em segundo plano."""
    Thread(target=_watch, args=(game_id, process), daemon=True).start()


def _watch(game_id: int, process: subprocess.Popen):
    try:
        session_id = _create_session(game_id)
        played = 0.0
        last = time.monotonic()
        running = True

        while running:
            try:
                process.wait(timeout=HEARTBEAT)
                running = False
            except subprocess.TimeoutExpired:
                pass  # ainda jogando

            now = time.monotonic()
            # o min() evita contar as horas em que o PC ficou suspenso
            played += min(now - last, HEARTBEAT)
            last = now
            _save_session(session_id, played)
    finally:
        release(game_id)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _create_session(game_id: int) -> int:
    conn = get_db()
    try:
        now = _now()
        cur = conn.execute(
            "INSERT INTO play_sessions (game_id, started_at, ended_at, duration_seconds) VALUES (?, ?, ?, 0)",
            (game_id, now, now),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def _save_session(session_id: int, played: float):
    conn = get_db()
    try:
        conn.execute(
            "UPDATE play_sessions SET ended_at = ?, duration_seconds = ? WHERE id = ?",
            (_now(), round(played), session_id),
        )
        conn.commit()
    finally:
        conn.close()
