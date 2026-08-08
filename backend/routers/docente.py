from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
import models, schemas, auth
from database import get_db

router = APIRouter(prefix="/api/docente", tags=["Docente"])

@router.get("/students")
def list_students_progress(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    students = db.query(models.User).filter(models.User.role == models.UserRole.ESTUDIANTE).all()
    
    results = []
    for s in students:
        # Count reservations created by student
        res_count = db.query(models.Reservation).filter(models.Reservation.created_by == s.id).count()
        
        # Count check-ins and check-outs (if we had tracking for who did it, right now it's just in reservation or audit. We can count AuditLogs)
        ai_chats = db.query(models.AuditLog).filter(models.AuditLog.user_id == s.id, models.AuditLog.action == "CHAT_IA").count()
        
        # Invoices issued (we didn't track created_by on invoice directly, but we have reservation created_by)
        inv_count = db.query(models.Invoice).join(models.Reservation).filter(models.Reservation.created_by == s.id).count()
        
        results.append({
            "id": s.id,
            "username": s.username,
            "full_name": s.full_name,
            "email": s.email,
            "reservations_created": res_count,
            "invoices_issued": inv_count,
            "ai_interactions": ai_chats,
            "xp_points": s.xp_points,
            "is_active": s.is_active
        })
        
    return results

@router.get("/students/{student_id}/audit")
def student_audit_log(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    student = db.query(models.User).filter(models.User.id == student_id, models.User.role == models.UserRole.ESTUDIANTE).first()
    if not student:
        raise HTTPException(status_code=404, detail="Estudiante no encontrado")
        
    logs = db.query(models.AuditLog).filter(models.AuditLog.user_id == student_id).order_by(models.AuditLog.created_at.desc()).limit(50).all()
    return logs
