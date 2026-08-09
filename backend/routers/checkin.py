from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from datetime import datetime
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/api/checkin", tags=["Check-in / Check-out"])


@router.post("/{res_id}/checkin", response_model=schemas.ReservationOut)
@router.post("/{res_id}/checkin/", response_model=schemas.ReservationOut, include_in_schema=False)
def do_checkin(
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

    if res.status not in [models.ReservationStatus.CONFIRMED, models.ReservationStatus.PENDING]:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede hacer check-in en una reserva con estado: {res.status.value}"
        )

    res.status = models.ReservationStatus.CHECKED_IN
    res.checked_in_at = datetime.utcnow()
    res.room.status = models.RoomStatus.OCCUPIED

    # Create initial room charge
    room_charge = models.BillingItem(
        reservation_id=res.id,
        description=f"Habitación {res.room.number} - {res.total_nights} noche(s)",
        quantity=res.total_nights,
        unit_price=res.rate_per_night,
        amount=res.subtotal,
        category=models.BillingCategory.ROOM,
        created_by=current_user.id,
    )
    db.add(room_charge)
    current_user.xp_points += 15
    db.commit()
    db.refresh(res)
    return res


@router.post("/{res_id}/checkout", response_model=schemas.ReservationOut)
@router.post("/{res_id}/checkout/", response_model=schemas.ReservationOut, include_in_schema=False)
def do_checkout(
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

    if res.status != models.ReservationStatus.CHECKED_IN:
        raise HTTPException(
            status_code=400,
            detail="Solo se puede hacer check-out de una reserva con estado: checked_in"
        )

    res.status = models.ReservationStatus.CHECKED_OUT
    res.checked_out_at = datetime.utcnow()
    res.room.status = models.RoomStatus.CLEANING  # Room needs cleaning after checkout
    current_user.xp_points += 10
    db.commit()
    db.refresh(res)
    return res


@router.get("/today")
def todays_movements(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    from datetime import date
    today = date.today()

    checkins = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room)
    ).filter(
        models.Reservation.check_in_date <= today,
        models.Reservation.status.in_([
            models.ReservationStatus.CONFIRMED,
            models.ReservationStatus.CHECKED_IN
        ])
    ).all()

    checkouts = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room)
    ).filter(
        models.Reservation.status == models.ReservationStatus.CHECKED_IN
    ).all()

    return {
        "date": today.isoformat(),
        "pending_checkins": [schemas.ReservationOut.model_validate(r) for r in checkins],
        "pending_checkouts": [schemas.ReservationOut.model_validate(r) for r in checkouts],
    }
