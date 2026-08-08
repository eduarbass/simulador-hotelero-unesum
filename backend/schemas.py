from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime, date
from models import UserRole, RoomType, RoomStatus, ReservationStatus, DocumentType, BillingCategory, InvoiceStatus


# ─────────────────────────────────────────
#  AUTH SCHEMAS
# ─────────────────────────────────────────
class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserOut"


class TokenData(BaseModel):
    username: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


# ─────────────────────────────────────────
#  USER SCHEMAS
# ─────────────────────────────────────────
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    role: UserRole = UserRole.ESTUDIANTE


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: UserRole
    xp_points: int
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ─────────────────────────────────────────
#  ROOM SCHEMAS
# ─────────────────────────────────────────
class RoomBase(BaseModel):
    number: str = Field(..., max_length=10)
    type: RoomType
    floor: int = 1
    capacity: int = 2
    price_per_night: float = Field(..., gt=0)
    description: Optional[str] = None
    amenities: Optional[str] = None


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    type: Optional[RoomType] = None
    floor: Optional[int] = None
    capacity: Optional[int] = None
    price_per_night: Optional[float] = None
    status: Optional[RoomStatus] = None
    description: Optional[str] = None
    amenities: Optional[str] = None
    is_active: Optional[bool] = None


class RoomOut(BaseModel):
    id: int
    number: str
    type: RoomType
    floor: int
    capacity: int
    price_per_night: float
    status: RoomStatus
    description: Optional[str]
    amenities: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True


# ─────────────────────────────────────────
#  GUEST SCHEMAS
# ─────────────────────────────────────────
class GuestBase(BaseModel):
    first_name: str = Field(..., max_length=80)
    last_name: str = Field(..., max_length=80)
    document_type: DocumentType = DocumentType.CEDULA
    document_number: str = Field(..., max_length=20)
    nationality: str = "Ecuatoriana"
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class GuestCreate(GuestBase):
    pass


class GuestOut(BaseModel):
    id: int
    first_name: str
    last_name: str
    document_type: DocumentType
    document_number: str
    nationality: str
    email: Optional[str]
    phone: Optional[str]
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


# ─────────────────────────────────────────
#  RESERVATION SCHEMAS
# ─────────────────────────────────────────
class ReservationCreate(BaseModel):
    guest_id: Optional[int] = None
    guest: Optional[GuestCreate] = None  # create guest inline
    room_id: int
    check_in_date: date
    check_out_date: date
    adults: int = Field(1, ge=1)
    children: int = Field(0, ge=0)
    notes: Optional[str] = None


class ReservationUpdate(BaseModel):
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    adults: Optional[int] = None
    children: Optional[int] = None
    notes: Optional[str] = None
    status: Optional[ReservationStatus] = None
    cancellation_reason: Optional[str] = None


class ReservationOut(BaseModel):
    id: int
    guest: GuestOut
    room: RoomOut
    check_in_date: date
    check_out_date: date
    adults: int
    children: int
    status: ReservationStatus
    notes: Optional[str]
    rate_per_night: float
    total_nights: int
    subtotal: float
    created_at: Optional[datetime]
    confirmed_at: Optional[datetime]
    checked_in_at: Optional[datetime]
    checked_out_at: Optional[datetime]
    cancellation_reason: Optional[str]

    class Config:
        from_attributes = True


# ─────────────────────────────────────────
#  BILLING SCHEMAS
# ─────────────────────────────────────────
class BillingItemCreate(BaseModel):
    description: str = Field(..., max_length=200)
    quantity: int = Field(1, ge=1)
    unit_price: float = Field(..., gt=0)
    category: BillingCategory = BillingCategory.OTHER


class BillingItemOut(BaseModel):
    id: int
    description: str
    quantity: int
    unit_price: float
    amount: float
    category: BillingCategory
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class InvoiceOut(BaseModel):
    id: int
    invoice_number: str
    subtotal: float
    tax_rate: float
    tax_amount: float
    total: float
    status: InvoiceStatus
    notes: Optional[str]
    issued_at: Optional[datetime]
    created_at: Optional[datetime]
    billing_items: List[BillingItemOut] = []

    class Config:
        from_attributes = True


# ─────────────────────────────────────────
#  DASHBOARD SCHEMAS
# ─────────────────────────────────────────
class DashboardStats(BaseModel):
    total_rooms: int
    available_rooms: int
    occupied_rooms: int
    reserved_rooms: int
    maintenance_rooms: int
    todays_checkins: int
    todays_checkouts: int
    active_reservations: int
    total_guests_today: int
    occupancy_rate: float


# Forward reference update
Token.model_rebuild()
