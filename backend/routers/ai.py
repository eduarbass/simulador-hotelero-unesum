import os
from fastapi import APIRouter, Depends, HTTPException
import google.generativeai as genai
from pydantic import BaseModel
from typing import List, Optional
import auth, models
from database import get_db
from sqlalchemy.orm import Session

router = APIRouter(prefix="/api/ai", tags=["IA"])

# Initialize Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    scenario: str
    history: List[ChatMessage] = []

class ChatResponse(BaseModel):
    reply: str

def get_system_prompt(scenario: str) -> str:
    prompts = {
        "queja_ac": "Eres un huésped del Hotel UNESUM. Estás muy molesto porque el aire acondicionado de tu habitación (103) no funciona y hace mucho calor. Estás hablando con el recepcionista. Responde de forma cortés pero frustrada, con quejas cortas (1-2 oraciones máximo). Evalúa si el estudiante te ofrece una buena solución (cambio de cuarto o mantenimiento inmediato). Habla en español ecuatoriano.",
        "overbooking": "Eres un turista internacional que acaba de llegar al Hotel UNESUM. Tienes una reserva confirmada desde hace un mes, pero resulta que hay overbooking y no hay habitaciones disponibles. Estás cansado por el viaje y quieres una solución inmediata. Habla de forma exigente (1-2 oraciones).",
        "walk_in": "Eres un viajero que acaba de llegar de improviso al Hotel UNESUM buscando una habitación para 2 noches. No tienes reserva. Quieres saber precios y opciones. Eres amable y haces preguntas sobre los servicios del hotel.",
        "english_checkin": "You are an American tourist arriving at Hotel UNESUM. You DO NOT speak Spanish. You have a reservation and you are checking in. Ask the receptionist (the student) about the wifi password and breakfast hours. You must evaluate if their English response is correct. Speak only in English.",
        "english_complaint": "You are a British guest at Hotel UNESUM. You DO NOT speak Spanish. You are very upset because your room has not been cleaned. You must evaluate if the student understands and replies correctly in English. Speak only in English."
    }
    return prompts.get(scenario, "Eres un huésped del Hotel UNESUM conversando con la recepción.")

@router.post("/chat", response_model=ChatResponse)
async def ai_chat(
    req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if not api_key:
        raise HTTPException(status_code=500, detail="Gemini API Key no configurada")

    try:
        model = genai.GenerativeModel('gemini-3.6-flash')
        
        # Build chat history for Gemini
        messages = [
            {'role': 'user', 'parts': [f"INSTRUCCIÓN DEL SISTEMA: {get_system_prompt(req.scenario)}"]}
        ]
        
        for msg in req.history:
            role = 'model' if msg.role == 'ai' else 'user'
            messages.append({'role': role, 'parts': [msg.content]})
            
        messages.append({'role': 'user', 'parts': [req.message]})

        response = model.generate_content(messages)
        reply_text = response.text.strip()
        
        # Guardar en AuditLog
        audit = models.AuditLog(
            user_id=current_user.id,
            action="CHAT_IA",
            entity_type="SCENARIO",
            details=f"Escenario: {req.scenario} | Mensaje: {req.message} | Respuesta: {reply_text[:100]}..."
        )
        db.add(audit)
        current_user.xp_points += 5
        db.commit()
        
        return ChatResponse(reply=reply_text)

    except Exception as e:
        print(f"Error AI: {str(e)}")
        raise HTTPException(status_code=500, detail="Error de conexión con la IA")
