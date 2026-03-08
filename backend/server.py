import logging
import os
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Literal, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

SECRET_KEY = os.environ["JWT_SECRET"]
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)

app = FastAPI(title="HouseHunt API")
api_router = APIRouter(prefix="/api")


def now_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user_id: str, role: str) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    payload = {"sub": user_id, "role": role, "exp": expires_at}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: Literal["tenant", "owner"]


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserPublic(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    email: EmailStr
    role: Literal["tenant", "owner", "admin"]
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class PropertyCreate(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=20, max_length=2000)
    location: str = Field(min_length=2, max_length=120)
    price: float = Field(gt=0)
    property_type: Literal["Flat", "Independent House", "PG", "Villa", "Studio", "Builder Floor"]
    bedrooms: int = Field(ge=0, le=20)
    bathrooms: int = Field(ge=0, le=20)
    amenities: List[str] = []
    image_url: str = Field(min_length=8, max_length=500)


class PropertyUpdate(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str = Field(min_length=20, max_length=2000)
    location: str = Field(min_length=2, max_length=120)
    price: float = Field(gt=0)
    property_type: Literal["Flat", "Independent House", "PG", "Villa", "Studio", "Builder Floor"]
    bedrooms: int = Field(ge=0, le=20)
    bathrooms: int = Field(ge=0, le=20)
    amenities: List[str] = []
    image_url: str = Field(min_length=8, max_length=500)


class PropertyStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"]


class PropertyResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    title: str
    description: str
    location: str
    price: float
    property_type: str
    bedrooms: int
    bathrooms: int
    amenities: List[str]
    image_url: str
    owner_id: str
    owner_name: str
    status: Literal["pending", "approved", "rejected"]
    created_at: str
    updated_at: str


class BookingCreate(BaseModel):
    property_id: str
    message: str = Field(min_length=5, max_length=500)
    preferred_move_in: Optional[str] = None


class BookingStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"]


class BookingResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    property_id: str
    property_title: str
    tenant_id: str
    tenant_name: str
    owner_id: str
    message: str
    preferred_move_in: Optional[str]
    status: Literal["pending", "approved", "rejected"]
    created_at: str


class DashboardMetrics(BaseModel):
    primary_count: int
    secondary_count: int
    tertiary_count: int


async def get_user_from_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc

    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")

    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    return await get_user_from_token(credentials.credentials)


async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Optional[dict]:
    if not credentials:
        return None
    try:
        return await get_user_from_token(credentials.credentials)
    except HTTPException:
        return None


def require_roles(*roles: str):
    async def role_checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        return current_user

    return role_checker


@app.on_event("startup")
async def startup_tasks() -> None:
    await db.users.create_index("email", unique=True)
    await db.properties.create_index([("status", 1), ("created_at", -1)])
    await db.properties.create_index([("owner_id", 1), ("status", 1)])
    await db.bookings.create_index([("owner_id", 1), ("status", 1)])
    await db.bookings.create_index([("tenant_id", 1), ("status", 1)])

    existing_admin = await db.users.find_one({"role": "admin"}, {"_id": 0, "id": 1})
    if not existing_admin:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "name": "HouseHunt Admin",
            "email": os.environ["ADMIN_EMAIL"].lower(),
            "password_hash": hash_password(os.environ["ADMIN_PASSWORD"]),
            "role": "admin",
            "created_at": now_utc_iso(),
        }
        await db.users.insert_one(admin_doc)


@api_router.get("/")
async def root() -> dict:
    return {"message": "HouseHunt API is running"}


@api_router.post("/auth/register", response_model=AuthResponse)
async def register(payload: UserRegister) -> AuthResponse:
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0, "id": 1})
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    created_at = now_utc_iso()
    user_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "created_at": created_at,
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(user_doc["id"], user_doc["role"])
    user_public = UserPublic(**{k: v for k, v in user_doc.items() if k != "password_hash"})
    return AuthResponse(access_token=token, user=user_public)


@api_router.post("/auth/login", response_model=AuthResponse)
async def login(payload: UserLogin) -> AuthResponse:
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = create_access_token(user["id"], user["role"])
    user_public = UserPublic(**{k: v for k, v in user.items() if k != "password_hash"})
    return AuthResponse(access_token=token, user=user_public)


@api_router.get("/auth/me", response_model=UserPublic)
async def me(current_user: dict = Depends(get_current_user)) -> UserPublic:
    return UserPublic(**{k: v for k, v in current_user.items() if k != "password_hash"})


@api_router.get("/properties", response_model=List[PropertyResponse])
async def list_properties(
    location: Optional[str] = None,
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    property_type: Optional[str] = None,
    search: Optional[str] = None,
) -> List[PropertyResponse]:
    query: dict = {"status": "approved"}
    if location:
        query["location"] = {"$regex": location.strip(), "$options": "i"}
    if property_type:
        query["property_type"] = property_type
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    if search:
        term = search.strip()
        query["$or"] = [
            {"title": {"$regex": term, "$options": "i"}},
            {"description": {"$regex": term, "$options": "i"}},
            {"location": {"$regex": term, "$options": "i"}},
        ]

    return await db.properties.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.get("/properties/{property_id}", response_model=PropertyResponse)
async def get_property(property_id: str, optional_user: Optional[dict] = Depends(get_optional_user)) -> PropertyResponse:
    property_doc = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not property_doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")

    if property_doc["status"] != "approved":
        can_view = bool(
            optional_user
            and (
                optional_user["role"] == "admin"
                or optional_user["id"] == property_doc["owner_id"]
            )
        )
        if not can_view:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Property not publicly visible")
    return PropertyResponse(**property_doc)


@api_router.post("/properties", response_model=PropertyResponse)
async def create_property(
    payload: PropertyCreate,
    current_user: dict = Depends(require_roles("owner", "admin")),
) -> PropertyResponse:
    timestamp = now_utc_iso()
    property_doc = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "owner_id": current_user["id"],
        "owner_name": current_user["name"],
        "status": "approved" if current_user["role"] == "admin" else "pending",
        "created_at": timestamp,
        "updated_at": timestamp,
    }
    await db.properties.insert_one(property_doc)
    return PropertyResponse(**property_doc)


@api_router.get("/owner/properties", response_model=List[PropertyResponse])
async def owner_properties(
    status_filter: Optional[Literal["pending", "approved", "rejected"]] = Query(None),
    current_user: dict = Depends(require_roles("owner", "admin")),
) -> List[PropertyResponse]:
    query = {"owner_id": current_user["id"]} if current_user["role"] == "owner" else {}
    if status_filter:
        query["status"] = status_filter
    return await db.properties.find(query, {"_id": 0}).sort("created_at", -1).to_list(300)


@api_router.put("/properties/{property_id}", response_model=PropertyResponse)
async def update_property(
    property_id: str,
    payload: PropertyUpdate,
    current_user: dict = Depends(require_roles("owner", "admin")),
) -> PropertyResponse:
    existing = await db.properties.find_one({"id": property_id}, {"_id": 0, "owner_id": 1})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if current_user["role"] == "owner" and existing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can update only your own properties")

    update_doc = {
        **payload.model_dump(),
        "updated_at": now_utc_iso(),
    }
    if current_user["role"] == "owner":
        update_doc["status"] = "pending"

    await db.properties.update_one({"id": property_id}, {"$set": update_doc})
    updated = await db.properties.find_one({"id": property_id}, {"_id": 0})
    return PropertyResponse(**updated)


@api_router.delete("/properties/{property_id}")
async def delete_property(
    property_id: str,
    current_user: dict = Depends(require_roles("owner", "admin")),
) -> dict:
    existing = await db.properties.find_one({"id": property_id}, {"_id": 0, "owner_id": 1})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if current_user["role"] == "owner" and existing["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can delete only your own properties")

    await db.properties.delete_one({"id": property_id})
    await db.bookings.delete_many({"property_id": property_id})
    return {"message": "Property deleted"}


@api_router.get("/admin/properties/pending", response_model=List[PropertyResponse])
async def pending_properties(current_user: dict = Depends(require_roles("admin"))) -> List[PropertyResponse]:
    _ = current_user
    return await db.properties.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1).to_list(300)


@api_router.patch("/admin/properties/{property_id}/status", response_model=PropertyResponse)
async def update_property_status(
    property_id: str,
    payload: PropertyStatusUpdate,
    current_user: dict = Depends(require_roles("admin")),
) -> PropertyResponse:
    _ = current_user
    result = await db.properties.update_one(
        {"id": property_id},
        {"$set": {"status": payload.status, "updated_at": now_utc_iso()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")

    updated = await db.properties.find_one({"id": property_id}, {"_id": 0})
    return PropertyResponse(**updated)


@api_router.post("/bookings", response_model=BookingResponse)
async def create_booking(
    payload: BookingCreate,
    current_user: dict = Depends(require_roles("tenant")),
) -> BookingResponse:
    property_doc = await db.properties.find_one({"id": payload.property_id}, {"_id": 0})
    if not property_doc or property_doc["status"] != "approved":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property unavailable for booking")
    if property_doc["owner_id"] == current_user["id"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot book your own property")

    booking_doc = {
        "id": str(uuid.uuid4()),
        "property_id": property_doc["id"],
        "property_title": property_doc["title"],
        "tenant_id": current_user["id"],
        "tenant_name": current_user["name"],
        "owner_id": property_doc["owner_id"],
        "message": payload.message.strip(),
        "preferred_move_in": payload.preferred_move_in,
        "status": "pending",
        "created_at": now_utc_iso(),
    }
    await db.bookings.insert_one(booking_doc)
    return BookingResponse(**booking_doc)


@api_router.get("/bookings/tenant", response_model=List[BookingResponse])
async def tenant_bookings(current_user: dict = Depends(require_roles("tenant"))) -> List[BookingResponse]:
    return await db.bookings.find({"tenant_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(300)


@api_router.get("/bookings/owner", response_model=List[BookingResponse])
async def owner_bookings(current_user: dict = Depends(require_roles("owner", "admin"))) -> List[BookingResponse]:
    query = {"owner_id": current_user["id"]} if current_user["role"] == "owner" else {}
    return await db.bookings.find(query, {"_id": 0}).sort("created_at", -1).to_list(400)


@api_router.patch("/bookings/{booking_id}/status", response_model=BookingResponse)
async def update_booking_status(
    booking_id: str,
    payload: BookingStatusUpdate,
    current_user: dict = Depends(require_roles("owner", "admin")),
) -> BookingResponse:
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0, "owner_id": 1})
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if current_user["role"] == "owner" and booking["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can update only your own booking requests")

    await db.bookings.update_one({"id": booking_id}, {"$set": {"status": payload.status}})
    updated = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    return BookingResponse(**updated)


@api_router.get("/dashboard/tenant", response_model=DashboardMetrics)
async def tenant_dashboard(current_user: dict = Depends(require_roles("tenant"))) -> DashboardMetrics:
    total = await db.bookings.count_documents({"tenant_id": current_user["id"]})
    pending = await db.bookings.count_documents({"tenant_id": current_user["id"], "status": "pending"})
    approved = await db.bookings.count_documents({"tenant_id": current_user["id"], "status": "approved"})
    return DashboardMetrics(primary_count=total, secondary_count=pending, tertiary_count=approved)


@api_router.get("/dashboard/owner", response_model=DashboardMetrics)
async def owner_dashboard(current_user: dict = Depends(require_roles("owner", "admin"))) -> DashboardMetrics:
    query = {"owner_id": current_user["id"]} if current_user["role"] == "owner" else {}
    properties_count = await db.properties.count_documents(query)
    pending_approvals = await db.properties.count_documents({**query, "status": "pending"})
    booking_requests = await db.bookings.count_documents(query)
    return DashboardMetrics(
        primary_count=properties_count,
        secondary_count=pending_approvals,
        tertiary_count=booking_requests,
    )


@api_router.get("/dashboard/admin", response_model=DashboardMetrics)
async def admin_dashboard(current_user: dict = Depends(require_roles("admin"))) -> DashboardMetrics:
    _ = current_user
    pending_properties = await db.properties.count_documents({"status": "pending"})
    approved_properties = await db.properties.count_documents({"status": "approved"})
    total_bookings = await db.bookings.count_documents({})
    return DashboardMetrics(
        primary_count=pending_properties,
        secondary_count=approved_properties,
        tertiary_count=total_bookings,
    )


app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)


@app.on_event("shutdown")
async def shutdown_db_client() -> None:
    client.close()