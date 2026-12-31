"""Descobre de qual console é um arquivo lendo poucos bytes dele.

Quase todo disco e cartucho tem uma "assinatura": um texto ou número fixo em uma posição fixa.
Nada aqui lê o arquivo inteiro, então um jogo de 50 GB custa o mesmo que um de 1 MB.
"""
import re
import struct
import zlib
from pathlib import PurePath
from typing import BinaryIO, Callable

from services.platforms import FOLDER_NAMES

SECTOR = 2048  # os discos são divididos em blocos de 2048 bytes

# extensão -> (posição, assinaturas aceitas, plataforma)
SIGNATURES = {
    ".md": (0x100, (b"SEGA", b" SEGA"), "Mega Drive"),
    ".bin": (0x100, (b"SEGA", b" SEGA"), "Mega Drive"),
    ".wad": (4, (b"Is", b"ib"), "Wii"),
    ".vpk": (0, (b"PK",), "PS Vita"),
    ".pkg": (0, (b"\x7fPKG\x80\x00\x00\x01", b"\x7fPKG\x00\x00\x00\x01"), "PlayStation 3"),
}

XBOX_SIGNATURE = b"MICROSOFT*XBOX*MEDIA"
# onde a parte do jogo começa em uma cópia completa do disco
XBOX_PARTITIONS = {0x18300000: "Xbox", 0x0FD90000: "Xbox 360", 0x02080000: "Xbox 360"}


def platform_from_content(path: str, ext: str) -> str | None:
    """None = a assinatura não é de nenhum console conhecido (ou o arquivo não pôde ser lido)."""
    try:
        with open(path, "rb") as file:
            if ext in SIGNATURES:
                offset, signatures, platform = SIGNATURES[ext]
                if _read(file, offset, 16).startswith(signatures):
                    return platform
            if ext == ".rvz":
                return {b"\0\0\0\1": "GameCube", b"\0\0\0\2": "Wii"}.get(_read(file, 0x48, 4))
            if ext == ".pbp":
                return _pbp_platform(file)
            if ext in (".iso", ".bin", ".cso"):
                return _disc_platform(file)
    except (OSError, struct.error, zlib.error):
        pass  # sem permissão, arquivo cortado ou corrompido
    return None


def platform_from_folder(path: str) -> str | None:
    """Procura o nome de um console nas pastas do caminho, da mais próxima do arquivo para a mais distante."""
    for folder in reversed(PurePath(path).parts[1:-1]):
        words = f" {' '.join(re.findall(r'[a-z0-9]+', folder.lower()))} "
        found = [(len(name), platform) for platform, names in FOLDER_NAMES.items()
                 for name in names if f" {name} " in words]
        if found:
            return max(found)[1]  # o nome mais longo: "playstation 2" ganha de "playstation"
    return None


def _read(file: BinaryIO, offset: int, size: int) -> bytes:
    file.seek(offset)
    return file.read(size)


def _pbp_platform(file: BinaryIO) -> str | None:
    """.pbp serve para jogos de PSP e para jogos de PS1 convertidos para rodar no PSP."""
    header = _read(file, 0, 40)
    if not header.startswith(b"\0PBP"):
        return None
    game_offset = struct.unpack_from("<I", header, 0x24)[0]
    is_ps1 = _read(file, game_offset, 8) in (b"PSISOIMG", b"PSTITLEI")
    return "PlayStation" if is_ps1 else "PSP"


def _sector_reader(file: BinaryIO) -> Callable[[int], bytes]:
    """Devolve uma função que lê o bloco N do disco, seja qual for o jeito que ele foi copiado."""
    header = _read(file, 0, 24)

    if header.startswith(b"CISO"):  # .cso: cada bloco é comprimido separado, com um índice no começo
        block_size, _, shift = struct.unpack_from("<IBB", header, 16)
        if block_size != SECTOR:
            return lambda n: b""

        def read_compressed(n: int) -> bytes:
            start, end = struct.unpack("<II", _read(file, 24 + n * 4, 8))
            is_plain = start & 0x80000000  # o 1º bit avisa que este bloco não foi comprimido
            start, end = (start & 0x7FFFFFFF) << shift, (end & 0x7FFFFFFF) << shift
            data = _read(file, start, end - start)
            return data[:SECTOR] if is_plain else zlib.decompressobj(-15).decompress(data, SECTOR)
        return read_compressed

    if header.startswith(b"\x00" + b"\xff" * 10 + b"\x00"):  # cópia crua de CD: 2352 bytes por bloco
        skip = 24 if header[15] == 2 else 16
        return lambda n: _read(file, n * 2352 + skip, SECTOR)

    return lambda n: _read(file, n * SECTOR, SECTOR)


def _disc_platform(file: BinaryIO) -> str | None:
    sector = _sector_reader(file)

    first = sector(0)
    if first[0x1C:0x20] == b"\xc2\x33\x9f\x3d":
        return "GameCube"
    if first[0x18:0x1C] == b"\x5d\x1c\x9e\xa3":
        return "Wii"
    if first.startswith(b"SEGA SEGASATURN"):
        return "Sega Saturn"
    if first.startswith(b"SEGA SEGAKATANA"):  # Katana era o nome do Dreamcast em desenvolvimento
        return "Dreamcast"
    if sector(1).startswith(b"PlayStation3"):
        return "PlayStation 3"

    for start, platform in XBOX_PARTITIONS.items():
        if _read(file, start + 0x10000, len(XBOX_SIGNATURE)) == XBOX_SIGNATURE:
            return platform

    # bloco 16: ficha do disco no padrão ISO 9660, com o nome do sistema
    volume = sector(16)
    if volume[1:6] != b"CD001":
        return None
    system = volume[8:40]
    if system.startswith(b"PSP GAME"):
        return "PSP"
    if system.startswith(b"PLAYSTATION"):
        # PS1 e PS2 têm o mesmo nome aqui; a diferença está no arquivo SYSTEM.CNF do disco
        return "PlayStation2" if b"BOOT2" in _system_cnf(sector, volume) else "PlayStation"
    return None


def _system_cnf(sector: Callable[[int], bytes], volume: bytes) -> bytes:
    """Conteúdo do SYSTEM.CNF, que fica na pasta principal do disco."""
    root = struct.unpack_from("<I", volume, 158)[0]
    listing = b"".join(sector(root + i) for i in range(4))
    name_at = listing.find(b"SYSTEM.CNF")
    if name_at < 33:
        return b""
    # cada item da lista tem 33 bytes antes do nome; o endereço do arquivo está no 3º
    return sector(struct.unpack_from("<I", listing, name_at - 31)[0])
