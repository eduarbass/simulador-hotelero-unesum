from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=schemas.DashboardStats)
def get_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    today = date.today()
    rooms = db.query(models.Room).filter(models.Room.is_active == True).all()

    total = len(rooms)
    available = sum(1 for r in rooms if r.status == models.RoomStatus.AVAILABLE)
    occupied = sum(1 for r in rooms if r.status == models.RoomStatus.OCCUPIED)
    reserved = sum(1 for r in rooms if r.status == models.RoomStatus.RESERVED)
    maintenance = sum(1 for r in rooms if r.status in [models.RoomStatus.MAINTENANCE, models.RoomStatus.CLEANING])

    todays_checkins = db.query(models.Reservation).filter(
        models.Reservation.check_in_date == today,
        models.Reservation.status.in_([
            models.ReservationStatus.CONFIRMED,
            models.ReservationStatus.CHECKED_IN
        ])
    ).count()

    todays_checkouts = db.query(models.Reservation).filter(
        models.Reservation.check_out_date == today,
        models.Reservation.status == models.ReservationStatus.CHECKED_IN
    ).count()

    active_reservations = db.query(models.Reservation).filter(
        models.Reservation.status.in_([
            models.ReservationStatus.CONFIRMED,
            models.ReservationStatus.CHECKED_IN
        ])
    ).count()

    occupancy_rate = round((occupied + reserved) / max(total, 1) * 100, 1)

    return schemas.DashboardStats(
        total_rooms=total,
        available_rooms=available,
        occupied_rooms=occupied,
        reserved_rooms=reserved,
        maintenance_rooms=maintenance,
        todays_checkins=todays_checkins,
        todays_checkouts=todays_checkouts,
        active_reservations=active_reservations,
        total_guests_today=todays_checkins,
        occupancy_rate=occupancy_rate,
    )


@router.get("/recent-activity")
def recent_activity(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    from sqlalchemy.orm import joinedload
    recent = db.query(models.Reservation).options(
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room),
    ).order_by(models.Reservation.created_at.desc()).limit(10).all()

    return [
        {
            "id": r.id,
            "guest_name": f"{r.guest.first_name} {r.guest.last_name}",
            "room": r.room.number,
            "status": r.status.value,
            "check_in": r.check_in_date.isoformat(),
            "check_out": r.check_out_date.isoformat(),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in recent
    ]
