from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from datetime import datetime
from typing import List
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/api/billing", tags=["Facturación"])


def _get_reservation_or_404(db: Session, res_id: int):
    res = db.query(models.Reservation).options(
        joinedload(models.Reservation.billing_items),
        joinedload(models.Reservation.invoice),
        joinedload(models.Reservation.guest),
        joinedload(models.Reservation.room),
    ).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
    return res


@router.get("/{res_id}/items", response_model=List[schemas.BillingItemOut])
def get_billing_items(
    res_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = _get_reservation_or_404(db, res_id)
    return res.billing_items


@router.post("/{res_id}/items", response_model=schemas.BillingItemOut, status_code=201)
def add_billing_item(
    res_id: int,
    item_in: schemas.BillingItemCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")

    if res.status not in [models.ReservationStatus.CHECKED_IN, models.ReservationStatus.CONFIRMED]:
        raise HTTPException(status_code=400, detail="Solo se pueden agregar cargos a reservas activas")

    item = models.BillingItem(
        reservation_id=res_id,
        description=item_in.description,
        quantity=item_in.quantity,
        unit_price=item_in.unit_price,
        amount=item_in.quantity * item_in.unit_price,
        category=item_in.category,
        created_by=current_user.id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{res_id}/items/{item_id}", status_code=204)
def delete_billing_item(
    res_id: int,
    item_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_docente)
):
    item = db.query(models.BillingItem).filter(
        models.BillingItem.id == item_id,
        models.BillingItem.reservation_id == res_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cargo no encontrado")
    db.delete(item)
    db.commit()


@router.post("/{res_id}/invoice", response_model=schemas.InvoiceOut)
def generate_invoice(
    res_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = _get_reservation_or_404(db, res_id)

    if res.status not in [models.ReservationStatus.CHECKED_IN, models.ReservationStatus.CHECKED_OUT]:
        raise HTTPException(status_code=400, detail="La reserva debe estar en check-in o check-out para generar factura")

    if res.invoice:
        # Return existing invoice
        res.invoice.billing_items = res.billing_items
        return res.invoice

    subtotal = sum(item.amount for item in res.billing_items)
    tax_rate = 0.12
    tax_amount = round(subtotal * tax_rate, 2)
    total = round(subtotal + tax_amount, 2)

    # Generate invoice number
    count = db.query(models.Invoice).count() + 1
    invoice_number = f"SIM-{datetime.now().year}-{count:05d}"

    invoice = models.Invoice(
        reservation_id=res_id,
        invoice_number=invoice_number,
        subtotal=round(subtotal, 2),
        tax_rate=tax_rate,
        tax_amount=tax_amount,
        total=total,
        status=models.InvoiceStatus.ISSUED,
        issued_at=datetime.utcnow(),
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # Add billing items to response
    invoice_dict = schemas.InvoiceOut.model_validate(invoice).model_dump()
    invoice_dict["billing_items"] = [schemas.BillingItemOut.model_validate(i) for i in res.billing_items]
    return invoice_dict


@router.get("/{res_id}/invoice", response_model=schemas.InvoiceOut)
def get_invoice(
    res_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    res = _get_reservation_or_404(db, res_id)
    if not res.invoice:
        raise HTTPException(status_code=404, detail="No se ha generado factura para esta reserva")

    invoice_dict = schemas.InvoiceOut.model_validate(res.invoice).model_dump()
    invoice_dict["billing_items"] = [schemas.BillingItemOut.model_validate(i) for i in res.billing_items]
    return invoice_dict
