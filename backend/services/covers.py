"""Capas do libretro-thumbnails (sem conta e sem chave).

O servidor tem uma pasta por console com um .png por jogo. A lista da pasta é baixada
uma vez por scan e comparada com o nome do arquivo da ROM.
"""
import os
import re
from html.parser import HTMLParser
from urllib.parse import quote, unquote

import requests

from services.titles import title_key

BASE_URL = "https://thumbnails.libretro.com"

# plataforma do app -> pasta no servidor (não existe pasta para Nintendo Switch)
LIBRETRO_FOLDERS = {
    "PlayStation2": "Sony - PlayStation 2",
    "Nintendo 3DS": "Nintendo - Nintendo 3DS",
    "Nintendo DS": "Nintendo - Nintendo DS",
}

# mesmo jogo com capas de várias regiões: usa a primeira que aparecer aqui
PREFERRED_REGIONS = ("USA", "World", "Europe", "Brazil")


class _LinkParser(HTMLParser):
    """Junta os nomes dos .png da página de listagem."""
    def __init__(self):
        super().__init__()
        self.names: list[str] = []

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href") or ""
        if tag == "a" and href.endswith(".png"):
            self.names.append(unquote(href)[:-len(".png")])


def _preference(name: str) -> tuple[bool, int]:
    """Menor é melhor: jogo completo antes de demo, depois a região."""
    is_demo = re.search(r"\((Demo|Beta|Proto|Kiosk|Taikenban)", name) is not None
    region = next((i for i, region in enumerate(PREFERRED_REGIONS) if region in name), len(PREFERRED_REGIONS))
    return is_demo, region


class CoverFinder:
    """Crie um por scan: as listas ficam na memória só enquanto ele existir."""

    def __init__(self):
        self._session = requests.Session()
        self._indexes: dict[str, dict[str, list[str]]] = {}  # plataforma -> título -> nomes das capas

    def find(self, platform: str, rom_path: str) -> str | None:
        """URL da capa, ou None quando não há capa ou o servidor não respondeu."""
        folder = LIBRETRO_FOLDERS.get(platform)
        if folder is None:
            return None

        if platform not in self._indexes:
            self._indexes[platform] = self._load_index(folder)

        rom_name = os.path.splitext(os.path.basename(rom_path))[0]
        match = self._best_match(self._indexes[platform], rom_name)
        if match is None:
            return None
        return self._working_url(f"{BASE_URL}/{quote(folder)}/Named_Boxarts/{quote(match)}.png")

    def _load_index(self, folder: str) -> dict[str, list[str]]:
        parser = _LinkParser()
        try:
            response = self._session.get(f"{BASE_URL}/{quote(folder)}/Named_Boxarts/", timeout=(5, 30))
            response.raise_for_status()
            parser.feed(response.text)
        except requests.RequestException:
            pass  # sem internet: o índice fica vazio e o scan segue sem capas

        index: dict[str, list[str]] = {}
        for name in parser.names:
            index.setdefault(title_key(name), []).append(name)
        return index

    @staticmethod
    def _best_match(index: dict[str, list[str]], rom_name: str) -> str | None:
        names = index.get(title_key(rom_name))
        if not names:
            return None
        if rom_name in names:
            return rom_name  # mesma região e versão da ROM
        return min(names, key=_preference)

    def _working_url(self, url: str) -> str | None:
        # o cache do servidor às vezes guarda um 404 antigo; "?v=1" pula esse cache
        for candidate in (url, f"{url}?v=1"):
            try:
                if self._session.head(candidate, timeout=(5, 10)).ok:
                    return candidate
            except requests.RequestException:
                return None
        return None
