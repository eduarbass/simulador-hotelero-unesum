from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

from config import PROJECT_NAME
from database import engine, Base, SessionLocal
import models
import auth as auth_utils

from routers import auth, users, rooms, reservations, checkin, billing, dashboard, ai, docente

# ─────────────────────────────────────────
#  CREATE TABLES
# ─────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ─────────────────────────────────────────
#  SEED INITIAL DATA
# ─────────────────────────────────────────
def seed_data():
    db = SessionLocal()
    try:
        # Create admin user if not exists
        if not db.query(models.User).filter(models.User.username == "admin").first():
            admin = models.User(
                username="admin",
                email="admin@hotel.unesum.ec",
                full_name="Administrador del Sistema",
                role=models.UserRole.ADMIN,
                hashed_password=auth_utils.get_password_hash("Admin2026!"),
                is_active=True,
            )
            db.add(admin)

        # Create docente user
        if not db.query(models.User).filter(models.User.username == "docente").first():
            docente = models.User(
                username="docente",
                email="docente@hotel.unesum.ec",
                full_name="Docente de Turismo",
                role=models.UserRole.DOCENTE,
                hashed_password=auth_utils.get_password_hash("Docente2026!"),
                is_active=True,
            )
            db.add(docente)

        # Create estudiante user
        if not db.query(models.User).filter(models.User.username == "estudiante01").first():
            est = models.User(
                username="estudiante01",
                email="est01@hotel.unesum.ec",
                full_name="Estudiante de Prueba",
                role=models.UserRole.ESTUDIANTE,
                hashed_password=auth_utils.get_password_hash("Est2026!"),
                is_active=True,
            )
            db.add(est)

        # Create rooms if none exist
        if db.query(models.Room).count() == 0:
            rooms_data = [
                # Piso 1
                {"number": "101", "type": models.RoomType.SINGLE, "floor": 1, "capacity": 1, "price_per_night": 45.00, "amenities": "WiFi,TV,Baño privado"},
                {"number": "102", "type": models.RoomType.SINGLE, "floor": 1, "capacity": 1, "price_per_night": 45.00, "amenities": "WiFi,TV,Baño privado"},
                {"number": "103", "type": models.RoomType.DOUBLE, "floor": 1, "capacity": 2, "price_per_night": 75.00, "amenities": "WiFi,TV,Baño privado,AC"},
                {"number": "104", "type": models.RoomType.DOUBLE, "floor": 1, "capacity": 2, "price_per_night": 75.00, "amenities": "WiFi,TV,Baño privado,AC"},
                {"number": "105", "type": models.RoomType.MATRIMONIAL, "floor": 1, "capacity": 2, "price_per_night": 85.00, "amenities": "WiFi,TV,Baño privado,AC,Cama matrimonial"},
                # Piso 2
                {"number": "201", "type": models.RoomType.DOUBLE, "floor": 2, "capacity": 2, "price_per_night": 80.00, "amenities": "WiFi,TV,Baño privado,AC,Vista al mar"},
                {"number": "202", "type": models.RoomType.DOUBLE, "floor": 2, "capacity": 2, "price_per_night": 80.00, "amenities": "WiFi,TV,Baño privado,AC,Vista al mar"},
                {"number": "203", "type": models.RoomType.MATRIMONIAL, "floor": 2, "capacity": 2, "price_per_night": 95.00, "amenities": "WiFi,TV,Baño privado,AC,Jacuzzi"},
                {"number": "204", "type": models.RoomType.FAMILIAR, "floor": 2, "capacity": 4, "price_per_night": 120.00, "amenities": "WiFi,TV,2 Baños,AC,Sala"},
                # Piso 3 - Suites
                {"number": "301", "type": models.RoomType.SUITE, "floor": 3, "capacity": 2, "price_per_night": 180.00, "amenities": "WiFi,TV,Smart,Baño privado,AC,Jacuzzi,Vista panorámica,Sala"},
                {"number": "302", "type": models.RoomType.SUITE, "floor": 3, "capacity": 4, "price_per_night": 250.00, "amenities": "WiFi,TV,Smart,2 Baños,AC,Jacuzzi,Vista panorámica,Sala,Cocina"},
            ]
            for r in rooms_data:
                room = models.Room(**r)
                db.add(room)

        db.commit()
        print("✓ Datos iniciales cargados correctamente")
    except Exception as e:
        print(f"✗ Error al cargar datos iniciales: {e}")
        db.rollback()
    finally:
        db.close()


seed_data()

# ─────────────────────────────────────────
#  FASTAPI APP
# ─────────────────────────────────────────
app = FastAPI(
    title=PROJECT_NAME,
    description="API REST para el Simulador Hotelero - UNESUM, Jipijapa",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

# CORS - allow same origin + local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://hotel.mawil.us",
        "http://hotel.mawil.us",
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────
#  ROUTERS
# ─────────────────────────────────────────
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(rooms.router)
app.include_router(reservations.router)
app.include_router(checkin.router)
app.include_router(billing.router)
app.include_router(dashboard.router)
app.include_router(ai.router)
app.include_router(docente.router)


# ─────────────────────────────────────────
#  HEALTH CHECK
# ─────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "ok", "project": PROJECT_NAME, "version": "1.0.0"}


# ─────────────────────────────────────────
#  SERVE REACT FRONTEND (production)
# ─────────────────────────────────────────
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC_DIR, "assets")), name="assets")

    # Catch-all route removed because Apache .htaccess handles SPA routing.
