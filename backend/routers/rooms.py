from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/api/rooms", tags=["Habitaciones"])


@router.get("", response_model=List[schemas.RoomOut])
@router.get("/", response_model=List[schemas.RoomOut], include_in_schema=False)
def list_rooms(
    status: Optional[models.RoomStatus] = None,
    floor: Optional[int] = None,
    type: Optional[models.RoomType] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Room).filter(models.Room.is_active == True)
    if status:
        query = query.filter(models.Room.status == status)
    if floor:
        query = query.filter(models.Room.floor == floor)
    if type:
        query = query.filter(models.Room.type == type)
    return query.order_by(models.Room.number).all()


@router.get("/stats")
def room_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    rooms = db.query(models.Room).filter(models.Room.is_active == True).all()
    stats = {
        "total": len(rooms),
        "available": sum(1 for r in rooms if r.status == models.RoomStatus.AVAILABLE),
        "occupied": sum(1 for r in rooms if r.status == models.RoomStatus.OCCUPIED),
        "reserved": sum(1 for r in rooms if r.status == models.RoomStatus.RESERVED),
        "maintenance": sum(1 for r in rooms if r.status == models.RoomStatus.MAINTENANCE),
        "cleaning": sum(1 for r in rooms if r.status == models.RoomStatus.CLEANING),
    }
    stats["occupancy_rate"] = round(
        (stats["occupied"] + stats["reserved"]) / max(stats["total"], 1) * 100, 1
    )
    return stats


@router.get("/{room_id}", response_model=schemas.RoomOut)
def get_room(
    room_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Habitación no encontrada")
    return room


@router.post("", response_model=schemas.RoomOut, status_code=201)
@router.post("/", response_model=schemas.RoomOut, status_code=201, include_in_schema=False)
def create_room(
    room_in: schemas.RoomCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    if db.query(models.Room).filter(models.Room.number == room_in.number).first():
        raise HTTPException(status_code=400, detail=f"La habitación {room_in.number} ya existe")

    room = models.Room(**room_in.model_dump())
    db.add(room)
    db.commit()
    db.refresh(room)
    return room


@router.put("/{room_id}", response_model=schemas.RoomOut)
def update_room(
    room_id: int,
    room_in: schemas.RoomUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Habitación no encontrada")

    for key, value in room_in.model_dump(exclude_unset=True).items():
        setattr(room, key, value)

    db.commit()
    db.refresh(room)
    return room


@router.patch("/{room_id}/status")
def change_room_status(
    room_id: int,
    status: models.RoomStatus,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Habitación no encontrada")
    room.status = status
    db.commit()
    return {"message": f"Estado de habitación {room.number} cambiado a {status.value}"}


@router.delete("/{room_id}", status_code=204)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Habitación no encontrada")
    room.is_active = False  # Soft delete
    db.commit()
