"""Nomes de jogos: limpar o nome do arquivo e comparar títulos de fontes diferentes."""
import os
import re
import unicodedata

# alguns formatos usam sempre o mesmo nome de arquivo; o nome do jogo está na pasta
GENERIC_FILE_NAMES = ("eboot", "disc", "game")


def rom_name(rom_path: str) -> str:
    """Nome do arquivo sem a extensão, ou o da pasta quando o arquivo é um EBOOT.PBP ou disc.gdi."""
    folder, file = os.path.split(rom_path)
    name = os.path.splitext(file)[0]
    return os.path.basename(folder) if name.lower() in GENERIC_FILE_NAMES else name


def clean_title(filename: str) -> str:
    """Function for clean the game title"""
    #remove tudo entre parenteses e colchetes
    cleaned = re.sub(r'\[.*?\]', '', filename)
    cleaned = re.sub(r'\(.*?\)', '', cleaned)

    #remove todos os hifens e underscores
    cleaned = re.sub(r'[-_]+', ' ', cleaned)

    #remove remove espaços duplos
    cleaned = re.sub(r'\s+', ' ', cleaned)
    return cleaned.strip()


def normalize(name: str) -> str:
    """'Legend of Zelda, The - Ocarina (USA)' e 'The Legend of Zelda: Ocarina' viram o mesmo texto."""
    name = re.sub(r"\(.*?\)|\[.*?\]", " ", name)
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    words = re.findall(r"[a-z0-9]+", name.replace("'", ""))
    return " ".join(word for word in words if word not in ("the", "and"))


def title_key(name: str) -> str:
    """Sem espaços e sem "version": 'Pokemon Heart Gold' == 'Pokémon HeartGold Version'."""
    return "".join(word for word in normalize(name).split() if word != "version")


def _numbers(name: str) -> set[str]:
    """Números do título, também em romano: servem para não confundir um jogo com a continuação."""
    return {word for word in normalize(name).split() if re.fullmatch(r"\d+|[ivx]+", word)}


def same_title(a: str, b: str) -> bool:
    return title_key(a) == title_key(b)


def is_short_for(short: str, full: str) -> bool:
    """'Dragon Quest VIII' é o começo de 'Dragon Quest VIII: Journey of the Cursed King'.
    'Pokemon White' NÃO vale para 'Pokemon White 2', porque os números são diferentes."""
    return title_key(full).startswith(title_key(short)) and _numbers(short) == _numbers(full)
