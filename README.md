# Hotel Simulator AI (UNESUM) 🏨✨

Bienvenido al repositorio oficial del **Simulador Hotelero con Inteligencia Artificial** desarrollado para la Universidad Estatal del Sur de Manabí (UNESUM). Este sistema es un entorno de pruebas inmersivo (sandbox) diseñado para que los estudiantes de la carrera de Turismo practiquen la gestión hotelera, el uso de sistemas PMS (Property Management Systems) y el servicio al cliente utilizando IA.

## 🚀 Tecnologías Utilizadas

Este proyecto fue construido utilizando un stack moderno, robusto y escalable. Cabe destacar que **NO se utilizó Docker** para mantener la infraestructura ligera y facilitar el despliegue en servidores VPS tradicionales (usando Systemd y Nginx). Asimismo, para el motor de Inteligencia Artificial, optamos por **Google Gemini** (en lugar de Ollama) debido a su superior velocidad de respuesta y menor consumo de recursos de servidor local.

### 💻 Frontend (Interfaz de Usuario)
- **React 18**: Librería principal para la construcción de interfaces interactivas.
- **Vite**: Empaquetador y servidor de desarrollo ultra rápido.
- **React Router DOM**: Para la navegación y enrutamiento SPA (Single Page Application).
- **Vanilla CSS**: Diseño estético desde cero (`index.css`), 100% responsivo y sin dependencias pesadas como TailwindCSS o Bootstrap.
- **Axios**: Para la comunicación HTTP con el backend.
- **Date-Fns**: Para el formateo amigable de fechas.

### ⚙️ Backend (API y Lógica de Negocio)
- **Python 3.11+**: Lenguaje de programación principal.
- **FastAPI**: Framework web moderno y de alto rendimiento para construir APIs con Python.
- **SQLAlchemy (ORM)**: Para la gestión e interacción orientada a objetos con la base de datos.
- **Pydantic**: Para la validación de datos y serialización (esquemas).
- **Passlib & PyJWT**: Para el manejo seguro de contraseñas (bcrypt) y autenticación mediante JSON Web Tokens (JWT).
- **SQLite**: Base de datos ligera y basada en archivos, ideal para un simulador académico que requiere reinicios rápidos.

### 🤖 Inteligencia Artificial (Módulo 6)
- **Google Gemini API (gemini-2.5-flash)**: Motor principal de la IA.
- **google-generativeai**: SDK oficial de Python.
- *Propósito:* Actuar como "Huésped Virtual" para entrenar a los estudiantes en resolución de conflictos, ventas sugestivas (upselling) y atención al cliente (Roleplay).

### ☁️ Infraestructura y Despliegue
- **Sistema Operativo:** Ubuntu/Debian (VPS).
- **Servidor Web:** Nginx (Proxy inverso y servidor de archivos estáticos).
- **Procesos:** Systemd + Uvicorn (Daemonización del backend).

---

## 🛠️ Instalación y Uso Local

Si deseas clonar este proyecto y correrlo en tu propia computadora, sigue estos pasos:

### 1. Clonar el repositorio
```bash
git clone https://github.com/TU_USUARIO/hotel-simulator.git
cd hotel-simulator
```

### 2. Configurar el Backend (Python)
Abre una terminal en la carpeta raíz y ejecuta:
```bash
cd backend

# Crear entorno virtual (opcional pero recomendado)
python -m venv venv
source venv/bin/activate  # En Windows usa: venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt

# Configurar variable de entorno para Gemini API (Requerido para el Simulador IA)
# En Windows (PowerShell): $env:GEMINI_API_KEY="TU_API_KEY_AQUI"
# En Linux/Mac: export GEMINI_API_KEY="TU_API_KEY_AQUI"

# Ejecutar el servidor de desarrollo
uvicorn main:app --reload --port 8765
```
*Nota: Al arrancar por primera vez, el archivo `main.py` creará automáticamente la base de datos `database.db` y generará los usuarios de prueba y habitaciones.*

### 3. Configurar el Frontend (React)
Abre **otra** terminal en la carpeta raíz y ejecuta:
```bash
cd frontend

# Instalar dependencias de Node.js
npm install

# Ejecutar el entorno de desarrollo
npm run dev
```

El frontend estará disponible en `http://localhost:5173`. Las peticiones a la API serán redirigidas automáticamente al puerto `8765` gracias a la configuración de proxy en `vite.config.js`.

---

## 🔑 Credenciales de Demostración (Por defecto)

Al arrancar el sistema, se crean 3 roles por defecto:

| Rol | Usuario | Contraseña | Descripción |
| :--- | :--- | :--- | :--- |
| **Administrador** | admin | Admin2026! | Acceso total al sistema y configuración. |
| **Docente** | docente | Docente2026! | Acceso al Panel Docente para auditar alumnos. |
| **Estudiante** | estudiante01 | Est2026! | Perfil de pruebas para crear reservas y usar la IA. |

---

## 🏗️ Estructura del Proyecto

- `/backend`: Todo el código fuente de la API REST (FastAPI).
  - `/routers`: Controladores separados por módulo (habitaciones, reservas, auth, etc.).
  - `models.py`: Definición de tablas de base de datos.
  - `schemas.py`: Esquemas de Pydantic para validación.
  - `main.py`: Punto de entrada de la aplicación.
- `/frontend`: Aplicación SPA en React + Vite.
  - `/src/pages`: Las distintas pantallas del sistema.
  - `/src/components`: Componentes reutilizables (Sidebar, ProtectedRoute).
  - `/src/contexts`: Gestión de estado global (Context API para Autenticación).
  - `/src/index.css`: Hoja de estilos global centralizada y responsive.
- `/deploy`: Scripts automatizados en Python para subir actualizaciones por SSH al VPS de producción.

---
*Desarrollado con ❤️ para transformar la educación turística y hotelera mediante simulaciones tecnológicas avanzadas.*
