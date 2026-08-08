from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date, datetime
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/api/reservations", tags=["Reservaciones"])


def _calc_nights(check_in: date, check_out: date) -> int:
    delta = (check_out - check_in).days
    if delta <= 0:
        raise HTTPException(status_code=400, detail="La fecha de salida debe ser posterior a la de entrada")
    return delta


def _check_room_availability(db: Session, room_id: int, check_in: date, check_out: date, exclude_id: int = None):
    """Check if room has conflicting reservations."""
    query = db.query(models.Reservation).filter(
        models.Reservation.room_id == room_id,
        models.Reservation.status.in_([
            models.ReservationStatus.PENDING,
            models.ReservationStatus.CONFIRMED,
            models.ReservationStatus.CHECKED_IN,
        ]),
        models.Reservation.check_in_date < check_out,
        models.Reservation.check_out_date > check_in,
    )
    if exclude_id:
        query = query.filter(models.Reservation.id != exclude_id)
    return query.first()


@router.get("", response_model=List[schemas.ReservationOut])
@router.get("/", response_model=List[schemas.ReservationOut], include_in_schema=False)
def list_reservations(
    status: Optional[models.ReservationStatus] = None,
    check_in_from: Optional[date] = None,
    check_in_to: Optional[date] = None,
    room_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room)
    )
    if status:
        query = query.filter(models.Reservation.status == status)
    if check_in_from:
        query = query.filter(models.Reservation.check_in_date >= check_in_from)
    if check_in_to:
        query = query.filter(models.Reservation.check_in_date <= check_in_to)
    if room_id:
        query = query.filter(models.Reservation.room_id == room_id)

    return query.order_by(models.Reservation.check_in_date.desc()).offset(skip).limit(limit).all()


@router.post("", response_model=schemas.ReservationOut, status_code=201)
@router.post("/", response_model=schemas.ReservationOut, status_code=201, include_in_schema=False)
def create_reservation(
    res_in: schemas.ReservationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Validate room
    room = db.query(models.Room).filter(models.Room.id == res_in.room_id, models.Room.is_active == True).first()
    if not room:
        raise HTTPException(status_code=404, detail="Habitación no encontrada")

    nights = _calc_nights(res_in.check_in_date, res_in.check_out_date)

    # Check availability
    conflict = _check_room_availability(db, res_in.room_id, res_in.check_in_date, res_in.check_out_date)
    if conflict:
        raise HTTPException(status_code=409, detail=f"La habitación {room.number} no está disponible en esas fechas")

    # Get or create guest
    if res_in.guest_id:
        guest = db.query(models.Guest).filter(models.Guest.id == res_in.guest_id).first()
        if not guest:
            raise HTTPException(status_code=404, detail="Huésped no encontrado")
    elif res_in.guest:
        guest = models.Guest(**res_in.guest.model_dump())
        db.add(guest)
        db.flush()
    else:
        raise HTTPException(status_code=400, detail="Debe proporcionar guest_id o datos del huésped")

    subtotal = room.price_per_night * nights
    reservation = models.Reservation(
        guest_id=guest.id,
        room_id=room.id,
        check_in_date=res_in.check_in_date,
        check_out_date=res_in.check_out_date,
        adults=res_in.adults,
        children=res_in.children,
        notes=res_in.notes,
        status=models.ReservationStatus.CONFIRMED,
        rate_per_night=room.price_per_night,
        total_nights=nights,
        subtotal=subtotal,
        created_by=current_user.id,
        confirmed_at=datetime.utcnow(),
    )
    room.status = models.RoomStatus.RESERVED
    current_user.xp_points += 10
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return reservation


@router.get("/{res_id}", response_model=schemas.ReservationOut)
def get_reservation(
    res_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room)
    ).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
    return res


@router.put("/{res_id}", response_model=schemas.ReservationOut)
def update_reservation(
    res_id: int,
    res_in: schemas.ReservationUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room)
    ).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")

    if res.status in [models.ReservationStatus.CHECKED_OUT, models.ReservationStatus.CANCELLED]:
        raise HTTPException(status_code=400, detail="No se puede modificar una reserva cerrada o cancelada")

    update_data = res_in.model_dump(exclude_unset=True)

    # Recalculate if dates changed
    new_check_in = update_data.get("check_in_date", res.check_in_date)
    new_check_out = update_data.get("check_out_date", res.check_out_date)
    if "check_in_date" in update_data or "check_out_date" in update_data:
        nights = _calc_nights(new_check_in, new_check_out)
        conflict = _check_room_availability(db, res.room_id, new_check_in, new_check_out, exclude_id=res_id)
        if conflict:
            raise HTTPException(status_code=409, detail="La habitación no está disponible en esas fechas")
        update_data["total_nights"] = nights
        update_data["subtotal"] = res.rate_per_night * nights

    for key, value in update_data.items():
        setattr(res, key, value)

    db.commit()
    db.refresh(res)
    return res


@router.delete("/{res_id}", status_code=204)
def cancel_reservation(
    res_id: int,
    reason: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
    if res.status in [models.ReservationStatus.CHECKED_IN, models.ReservationStatus.CHECKED_OUT]:
        raise HTTPException(status_code=400, detail="No se puede cancelar una reserva activa o completada")

    res.status = models.ReservationStatus.CANCELLED
    res.cancellation_reason = reason
    # Free the room
    if res.room.status == models.RoomStatus.RESERVED:
        res.room.status = models.RoomStatus.AVAILABLE

    db.commit()
