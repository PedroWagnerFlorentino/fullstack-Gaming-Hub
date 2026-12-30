from fastapi import FastAPI
import uvicorn
from routers.games import games_router
from routers.emulators import emulators_router
from routers.profile import profile_routers
from routers.system import system_router
from routers.stats import stats_router
from fastapi.middleware.cors import CORSMiddleware
from services.database import get_db, init_db_games, init_db_emulators, init_db_play_sessions, init_db_profile_settings
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    #inicía a conecção do banco de dados e cria a tabela quando o servidor inicía
    conn = get_db()
    init_db_games(conn) 
    init_db_emulators(conn) 
    init_db_play_sessions(conn)
    init_db_profile_settings(conn) 
    conn.close() #fecha a conecção: cada requisição abre a sua
    yield


app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    # Vite (dev) + origens usadas pelo app desktop (Electron/Tauri)
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "tauri://localhost",
        "http://tauri.localhost",
        "app://.",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(games_router, prefix="/games", tags=["Games"])
app.include_router(emulators_router, prefix="/emulators", tags=["Emulators"])
app.include_router(profile_routers, prefix="/profile", tags=["Profile"])
app.include_router(system_router, prefix="/system", tags=["System"])
app.include_router(stats_router, prefix="/stats", tags=["Stats"])

@app.get("/")
def read_root():
    return {"status": "online", "message": "API rodando normalmente"}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")