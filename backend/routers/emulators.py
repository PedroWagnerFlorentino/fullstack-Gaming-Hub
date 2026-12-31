import sqlite3
import os
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from services.database import get_db
from services import playtime
import subprocess

emulators_router = APIRouter()

class EmulatorRegister(BaseModel):
    platform: str
    emulator_path: str

class EmulatorsResponse(BaseModel):
    id: int
    platform: str
    emulator_path: str

class LaunchPath(BaseModel):
    emulator_path: str
    rom_path: str


def launch_error(code: str, message: str) -> HTTPException:
    """O `code` diz ao frontend o que fazer (ex.: abrir Configurações); a `message` é para a pessoa."""
    return HTTPException(status_code=404, detail={"code": code, "message": message})


def launch_game(paths: LaunchPath) -> subprocess.Popen:
    if not os.path.isfile(paths.emulator_path) or not os.path.splitext(paths.emulator_path)[1].lower() == ".exe":
        raise launch_error("emulator_not_found", "O executável do emulador não está mais no caminho cadastrado. Escolha ele de novo.")
    if not os.path.isfile(paths.rom_path):
        raise launch_error("rom_not_found", f"O arquivo do jogo não foi encontrado. Ele foi movido ou apagado?\n{paths.rom_path}")
    
    # cwd = pasta do emulador: muitos emuladores procuram BIOS/configs relativos ao executável
    cwd, rom = os.path.dirname(paths.emulator_path) or None, paths.rom_path
    if not os.path.dirname(rom).isascii():
        # o melonDS não encontra a ROM quando alguma pasta tem acento (ex.: "Pokédex");
        # abrindo de dentro da pasta, só o nome do arquivo precisa ser passado
        cwd, rom = os.path.split(rom)

    try:
        return subprocess.Popen([paths.emulator_path, rom], cwd=cwd)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Emulador ou ROM não encontrado. Revise os caminhos.")
    except OSError as e:
        raise HTTPException(status_code=500, detail=f"Ocorreu um erro ao executar: {e}")

@emulators_router.post("/register-emulators")
def register_emulator(paths: EmulatorRegister):
    emulator_path = paths.emulator_path.strip().strip('"')
    if not paths.platform.strip():
        raise HTTPException(status_code=400, detail="Informe a plataforma do emulador.")
    if not os.path.isfile(emulator_path):
        raise HTTPException(status_code=404, detail="Executável do emulador não encontrado.")
    paths.emulator_path = emulator_path

    conn = get_db()
    cur = conn.cursor()

    cur.execute(
        """
        INSERT OR REPLACE INTO gaming_hub_emulators
        (platform, emulator_path)
        VALUES (?, ?)
        """, (paths.platform, paths.emulator_path)
    )

    conn.commit()
    conn.close()
    return {"message": f"emulador cadastrado com sucesso para a plataforma: {paths.platform}"}

@emulators_router.get("/")
def get_emulators():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("SELECT * FROM gaming_hub_emulators")

    emulators = [dict(row) for row in cur.fetchall()]
    formated_emulators = []
    for emulator in emulators:
        formated_emulators.append(EmulatorsResponse(
            id=emulator["id"],
            platform=emulator["platform"],
            emulator_path=emulator["emulator_path"]
        ))

    conn.close()
    return formated_emulators

@emulators_router.delete("/del-emulator/{id}")
def emulator_delete(id: int):
    conn = get_db()
    cur = conn.cursor()

    try:
        cur.execute("DELETE FROM gaming_hub_emulators WHERE id = ?", (id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Emulador não encontrado.")
    except sqlite3.Error as e:
        raise HTTPException(status_code=500, detail=f"Erro ao deletar o emulador: {e}")
    finally:
        conn.close()
    return {"message": "Emulador deletado com sucesso!"}

@emulators_router.post("/launch/{game_id}")
def launch_requisition(game_id :int):
    conn = get_db()
    cur = conn.cursor()

    try:
        cur.execute("SELECT platform, rom_path FROM gaming_hub_games WHERE id = ?", (game_id,))
        game = cur.fetchone()

        if game is None:
            raise HTTPException(status_code=404, detail="Jogo não encontrado")
        
        game_platform, game_path = game

        cur.execute("SELECT emulator_path FROM gaming_hub_emulators WHERE platform = ?", (game_platform,))
        emulator_row = cur.fetchone()

        if emulator_row is None:
            raise launch_error("emulator_not_configured", f"Falta cadastrar o emulador de {game_platform}. Escolha o executável dele aqui.")
        
        emulator_path = emulator_row[0]

    except sqlite3.Error as e:
        raise HTTPException(status_code=500, detail=f"Erro no banco de dados: {e}")
    finally:
        conn.close()        
    
    if not playtime.reserve(game_id):
        raise HTTPException(status_code=409, detail="Esse jogo já está aberto.")

    try:
        process = launch_game(LaunchPath(emulator_path=emulator_path, rom_path=game_path))
    except HTTPException:
        playtime.release(game_id)  # não abriu: libera para tentar de novo
        raise

    playtime.track(game_id, process)
    return {"message": "Jogo executado com sucesso, aguarde a execução."}
