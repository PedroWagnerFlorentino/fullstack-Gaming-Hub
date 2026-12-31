"""Tudo que o app sabe sobre cada console. Para aceitar um formato ou console novo, mexa só aqui
(e em frontend/src/utils/platforms.ts, que tem o nome e a cor que aparecem na tela)."""

# extensões que só um console usa
ROM_EXTENSIONS = {
    ".nsp": "Nintendo Switch",
    ".xci": "Nintendo Switch",
    ".nsz": "Nintendo Switch",
    ".xcz": "Nintendo Switch",
    ".3ds": "Nintendo 3DS",
    ".cia": "Nintendo 3DS",
    ".nds": "Nintendo DS",
    ".z64": "N64",
    ".n64": "N64",
    ".v64": "N64",
    ".sfc": "SNES",
    ".smc": "SNES",
    ".nes": "NES",
    ".fds": "NES",
    ".gba": "GBA",
    ".gbc": "GBC",
    ".gb": "GB",
    ".gcm": "GameCube",
    ".wbfs": "Wii",
    ".wud": "Wii U",
    ".wux": "Wii U",
    ".wua": "Wii U",
    ".gen": "Mega Drive",
    ".smd": "Mega Drive",
    ".sms": "Master System",
    ".gg": "Game Gear",
    ".gdi": "Dreamcast",
    ".cdi": "Dreamcast",
    ".a26": "Atari 2600",
}

# extensões que mais de um console usa: o conteúdo decide, depois a pasta, e por último a pessoa escolhe
SHARED_EXTENSIONS = {
    ".iso": ["PlayStation2", "PSP", "GameCube", "Wii", "PlayStation", "PlayStation 3", "Xbox", "Xbox 360"],
    ".chd": ["PlayStation", "PlayStation2", "Sega Saturn", "Dreamcast", "PSP"],
    ".rvz": ["GameCube", "Wii"],
}

# extensões que arquivos comuns também usam (BIOS, saves, README.md, shaders...):
# só entram quando o conteúdo prova que é um jogo
PROOF_EXTENSIONS = {".bin", ".cue", ".cso", ".pbp", ".md", ".wad", ".vpk", ".pkg"}

# nomes de pasta que indicam o console ("ROMs/ps2/jogos", "Jogos de PS2", "Sony - PlayStation 2")
FOLDER_NAMES = {
    "PlayStation": ["ps1", "psx", "psone", "playstation", "playstation 1"],
    "PlayStation2": ["ps2", "playstation 2", "playstation2"],
    "PlayStation 3": ["ps3", "playstation 3", "playstation3"],
    "PSP": ["psp", "playstation portable"],
    "GameCube": ["gamecube", "game cube", "gc", "ngc"],
    "Wii": ["wii"],
    "Wii U": ["wii u", "wiiu"],
    "Xbox": ["xbox"],
    "Xbox 360": ["xbox 360", "xbox360", "x360"],
    "Sega Saturn": ["saturn"],
    "Dreamcast": ["dreamcast"],
    "Atari 2600": ["atari", "atari 2600", "atari2600"],
}

# plataforma do app -> pasta no servidor de capas (não existe pasta para Nintendo Switch)
LIBRETRO_FOLDERS = {
    "PlayStation2": "Sony - PlayStation 2",
    "Nintendo 3DS": "Nintendo - Nintendo 3DS",
    "Nintendo DS": "Nintendo - Nintendo DS",
    "N64": "Nintendo - Nintendo 64",
    "SNES": "Nintendo - Super Nintendo Entertainment System",
    "NES": "Nintendo - Nintendo Entertainment System",
    "GBA": "Nintendo - Game Boy Advance",
    "GBC": "Nintendo - Game Boy Color",
    "GB": "Nintendo - Game Boy",
    "GameCube": "Nintendo - GameCube",
    "Wii": "Nintendo - Wii",
    "Wii U": "Nintendo - Wii U",
    "PSP": "Sony - PlayStation Portable",
    "PS Vita": "Sony - PlayStation Vita",
    "PlayStation": "Sony - PlayStation",
    "PlayStation 3": "Sony - PlayStation 3",
    "Mega Drive": "Sega - Mega Drive - Genesis",
    "Master System": "Sega - Master System - Mark III",
    "Game Gear": "Sega - Game Gear",
    "Sega Saturn": "Sega - Saturn",
    "Dreamcast": "Sega - Dreamcast",
    "Atari 2600": "Atari - 2600",
    "Xbox": "Microsoft - Xbox",
    "Xbox 360": "Microsoft - Xbox 360",
}

# plataforma do app -> id do console no IGDB
IGDB_PLATFORMS = {
    "PlayStation2": 8,
    "Nintendo Switch": 130,
    "Nintendo 3DS": 37,
    "Nintendo DS": 20,
    "N64": 4,
    "SNES": 19,
    "NES": 18,
    "GBA": 24,
    "GBC": 22,
    "GB": 33,
    "GameCube": 21,
    "Wii": 5,
    "Wii U": 41,
    "PSP": 38,
    "PS Vita": 46,
    "PlayStation": 7,
    "PlayStation 3": 9,
    "Mega Drive": 29,
    "Master System": 64,
    "Game Gear": 35,
    "Sega Saturn": 32,
    "Dreamcast": 23,
    "Atari 2600": 59,
    "Xbox": 11,
    "Xbox 360": 12,
}
