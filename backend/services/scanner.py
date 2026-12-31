"""Procura jogos em uma pasta e em todas as subpastas. Só lê os arquivos: não usa internet nem banco."""
import os
import re
from typing import Iterator, NamedTuple

from services.platforms import PROOF_EXTENSIONS, ROM_EXTENSIONS, SHARED_EXTENSIONS
from services.rom_identity import platform_from_content, platform_from_folder


class FoundRom(NamedTuple):
    path: str
    platforms: list[str]  # uma = certeza; várias = a pessoa precisa escolher


def path_key(path: str) -> str:
    """No Windows, D:\\Jogos e d:/jogos/ são a mesma pasta: compara os caminhos sem essas diferenças."""
    return os.path.normcase(os.path.normpath(path))


def find_roms(folder: str, known: set[str]) -> Iterator[FoundRom]:
    """`known`: caminhos já cadastrados ou ignorados (path_key). Eles são pulados sem abrir o arquivo."""
    for current, subfolders, files in os.walk(folder):
        # mudar a lista aqui faz o os.walk não entrar nessas pastas (lixeira, ocultas e do sistema)
        subfolders[:] = [name for name in subfolders
                         if not name.startswith((".", "$")) and name.lower() != "system volume information"]

        tracks_of = {name: _sheet_tracks(current, name, files) for name in files
                     if name.lower().endswith((".cue", ".gdi"))}
        all_tracks = {track for tracks in tracks_of.values() for track in tracks}

        for name in files:
            if name in all_tracks:
                continue  # faixa de um disco: quem representa o jogo é o .cue ou o .gdi

            path = os.path.join(current, name)
            tracks = [os.path.join(current, track) for track in tracks_of.get(name, [])]
            if any(path_key(p) in known for p in (path, *tracks)):
                continue

            rom = _identify_cue(path, tracks) if name.lower().endswith(".cue") else identify(path)
            if rom:
                known.add(path_key(rom.path))
                yield rom


def identify(path: str) -> FoundRom | None:
    """None = não é um jogo. A ordem é: extensão, conteúdo, nome da pasta e, por último, perguntar."""
    name, ext = os.path.splitext(os.path.basename(path))
    ext = ext.lower()  # aceita .ISO, .Nsp etc.

    if ext in ROM_EXTENSIONS:
        platform = ROM_EXTENSIONS[ext]
        if platform == "Nintendo Switch" and _is_switch_extra(name):
            return None
        return FoundRom(path, [platform])

    if ext not in PROOF_EXTENSIONS and ext not in SHARED_EXTENSIONS:
        return None

    platform = platform_from_content(path, ext)
    if platform:
        return FoundRom(path, [platform])

    folder_platform = platform_from_folder(path)
    if ext == ".bin" and folder_platform == "Atari 2600":
        return FoundRom(path, [folder_platform])  # os cartuchos do Atari não têm assinatura
    if ext in PROOF_EXTENSIONS:
        return None

    options = SHARED_EXTENSIONS[ext]
    return FoundRom(path, [folder_platform] if folder_platform in options else options)


def _sheet_tracks(folder: str, sheet: str, files: list[str]) -> list[str]:
    """Um .cue ou .gdi é um texto com a lista de arquivos que formam o disco."""
    try:
        with open(os.path.join(folder, sheet), encoding="utf-8", errors="ignore") as file:
            text = file.read(100_000).lower()
    except OSError:
        return []
    mentioned = set(re.findall(r'"([^"]+)"', text)) | set(text.split())
    return [name for name in files if name != sheet and name.lower() in mentioned]


def _identify_cue(path: str, tracks: list[str]) -> FoundRom | None:
    for track in tracks:
        platform = platform_from_content(track, os.path.splitext(track)[1].lower())
        if platform:
            # o emulador de PS2 abre o .bin; os outros precisam do .cue para achar as faixas de música
            return FoundRom(track if platform == "PlayStation2" else path, [platform])
    return None


def _is_switch_extra(name: str) -> bool:
    """Updates e DLCs usam a mesma extensão do jogo. O id de um jogo termina em 000,
    e só updates têm número de versão grande (v65536, v131072...)."""
    title_id = re.search(r"\[(01[0-9a-f]{14})\]", name, re.IGNORECASE)
    if title_id and not title_id[1].endswith("000"):
        return True
    return re.search(r"v\d{5,}", name, re.IGNORECASE) is not None
