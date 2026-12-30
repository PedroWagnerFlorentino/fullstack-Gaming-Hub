"""
Diálogos nativos do sistema (escolher pasta / arquivo).

O navegador não expõe o caminho real dos arquivos, então quem abre a janela
é o backend (que roda na mesma máquina). Quando o app virar Electron/Tauri,
o frontend pode usar o diálogo nativo deles e este router deixa de ser necessário.
"""
import threading
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

system_router = APIRouter()

# só um diálogo aberto por vez
_dialog_lock = threading.Lock()


class PickResponse(BaseModel):
    path: str | None  # None = usuário cancelou


def _run_dialog(kind: str, title: str, filetypes: list[tuple[str, str]] | None = None) -> str | None:
    import tkinter as tk
    from tkinter import filedialog

    if not _dialog_lock.acquire(blocking=False):
        raise HTTPException(status_code=409, detail="Já existe uma janela de seleção aberta.")
    try:
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)  # garante que a janela aparece na frente do app
        try:
            if kind == "folder":
                path = filedialog.askdirectory(parent=root, title=title, mustexist=True)
            else:
                path = filedialog.askopenfilename(parent=root, title=title, filetypes=filetypes or [])
        finally:
            root.destroy()
        # tkinter devolve "/" como separador; normaliza para o padrão do Windows
        return path.replace("/", "\\") if path else None
    except tk.TclError as e:
        raise HTTPException(status_code=500, detail=f"Não foi possível abrir o seletor: {e}")
    finally:
        _dialog_lock.release()


@system_router.post("/pick-folder", response_model=PickResponse)
def pick_folder():
    return PickResponse(path=_run_dialog("folder", "Escolha a pasta dos jogos"))


@system_router.post("/pick-executable", response_model=PickResponse)
def pick_executable():
    return PickResponse(path=_run_dialog(
        "file",
        "Escolha o executável do emulador",
        [("Executáveis", "*.exe"), ("Todos os arquivos", "*.*")],
    ))
