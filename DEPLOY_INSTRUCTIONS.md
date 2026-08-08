# 🚀 Instrucciones de Despliegue
## Simulador Hotelero UNESUM — hotel.mawil.us

---

## PASO 1 — Sube los archivos al servidor

Desde tu PC con Windows, abre PowerShell y ejecuta:

```powershell
# Comprimir el proyecto
Compress-Archive -Path "d:\Mawil\Hotel\hotel-simulator\*" -DestinationPath "d:\Mawil\Hotel\hotel-simulator.zip"
```

Luego sube el ZIP al servidor via SCP o FileZilla:
- **Host**: 199.192.25.80
- **Usuario**: root
- **Contraseña**: JeeK24yg4BE95gyY9C
- **Puerto**: 22
- **Destino en servidor**: `/root/hotel-simulator.zip`

---

## PASO 2 — En el servidor (SSH como root)

```bash
# Conectarse
ssh root@199.192.25.80

# Descomprimir
cd /root
unzip -o hotel-simulator.zip -d hotel-simulator-src
cp -r hotel-simulator-src/backend/* /home/mawilusec/hotel_simulator/ 2>/dev/null || true
mkdir -p /home/mawilusec/hotel_simulator
cp -r hotel-simulator-src/backend /home/mawilusec/hotel_simulator/
```

---

## PASO 3 — Ejecutar el script de deploy

```bash
cd /home/mawilusec/hotel_simulator
bash /root/hotel-simulator-src/deploy/deploy.sh
```

El script hace todo automáticamente:
- ✅ Crea el entorno virtual Python
- ✅ Instala todas las dependencias
- ✅ Crea la base de datos MySQL `mawilusec_hoteldb`
- ✅ Genera el archivo `.env` con clave segura
- ✅ Crea el servicio systemd
- ✅ Configura Apache ProxyPass
- ✅ Inicia el servidor FastAPI en puerto 8765

---

## PASO 4 — Build y subida del frontend

En tu PC Windows, ejecuta:

```powershell
cd "d:\Mawil\Hotel\hotel-simulator\frontend"
npm install
npm run build
# El build queda en: d:\Mawil\Hotel\hotel-simulator\backend\static\
```

Luego sube el contenido de `backend/static/` al servidor en:
```
/home/mawilusec/hotel_simulator/static/
```

---

## PASO 5 — Verificar que funciona

```bash
# Verificar que el servicio corre
systemctl status hotel-simulator

# Probar la API
curl http://127.0.0.1:8765/api/health

# Ver logs
tail -f /home/mawilusec/hotel_simulator/logs/app.log
```

Acceder a: **https://hotel.mawil.us**

---

## 🔑 Credenciales del sistema

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `Admin2026!` |
| Docente | `docente` | `Docente2026!` |
| Estudiante | `estudiante01` | `Est2026!` |

**API Docs**: https://hotel.mawil.us/api/docs

---

## ⚠️ Si el subdomain aún no existe en cPanel

1. Entra a WHM → cPanel de mawilusec
2. Ve a "Subdominios"
3. Crea: `hotel` → mawil.us
4. El directorio public_html se crea automáticamente

---

## 🛠️ Comandos útiles

```bash
# Reiniciar el simulador
systemctl restart hotel-simulator

# Ver logs en tiempo real
tail -f /home/mawilusec/hotel_simulator/logs/error.log

# Verificar la base de datos
mysql -u root -p"JeeK24yg4BE95gyY9C" mawilusec_hoteldb -e "SHOW TABLES;"

# Estado del servicio
systemctl status hotel-simulator
```
