import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://hoteluser:Hotel2026!@localhost/hoteldb")
SECRET_KEY = os.getenv("SECRET_KEY", "CAMBIA-ESTA-CLAVE-EN-PRODUCCION-32CHARS")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
PROJECT_NAME = os.getenv("PROJECT_NAME", "Simulador Hotelero UNESUM")
