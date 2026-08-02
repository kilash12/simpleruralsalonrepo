"""
RuralSalon Backend - FastAPI + MongoDB
Full salon management system:
- JWT auth (customer / salon_owner / admin)
- Salons, Categories, Services, Bookings, Reviews, Notifications
- Stripe Checkout payments + webhook
- Dashboard stats
- Data seeding
"""
import os
import uuid
import logging
from datetime import datetime, timedelta, timezone
from enum import Enum
from pathlib import Path
from typing import Optional, List

import bcrypt
import jwt
import stripe
from bson import ObjectId
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header, Request, status
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from starlette.middleware.cors import CORSMiddleware

# ---------- Config ----------
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_MINUTES = int(os.getenv("JWT_MINUTES", "10080"))
FRONTEND_URL = os.environ["FRONTEND_URL"]
stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ruralsalon")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="RuralSalon API")
api = APIRouter(prefix="/api")


# ---------- Models ----------
class Role(str, Enum):
    customer = "customer"
    salon_owner = "salon_owner"
    admin = "admin"


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: str
    phone: Optional[str] = None
    role: Role = Role.customer


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class SalonIn(BaseModel):
    name: str
    description: str
    address: str
    city: str
    cover_image: Optional[str] = None
    phone: Optional[str] = None


class CategoryIn(BaseModel):
    name: str
    image: Optional[str] = None


class ServiceIn(BaseModel):
    name: str
    description: Optional[str] = ""
    price: float  # in currency units (INR/USD)
    duration_minutes: int = 30
    category_id: Optional[str] = None
    image: Optional[str] = None


class BookingIn(BaseModel):
    salon_id: str
    service_id: str
    scheduled_at: str  # ISO string
    notes: Optional[str] = ""


class BookingStatusIn(BaseModel):
    status: str  # confirmed | completed | cancelled


class ReviewIn(BaseModel):
    salon_id: str
    booking_id: Optional[str] = None
    rating: int = Field(ge=1, le=5)
    comment: str = ""


class CheckoutIn(BaseModel):
    booking_id: str


# ---------- Helpers ----------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "iat": now_utc(),
        "exp": now_utc() + timedelta(minutes=JWT_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc = dict(doc)
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc


async def current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    uid = payload.get("sub")
    user = await db.users.find_one({"id": uid})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return clean(user)


def require_roles(*roles: Role):
    async def dep(user=Depends(current_user)):
        if user["role"] not in [r.value for r in roles]:
            raise HTTPException(status_code=403, detail="Insufficient role")
        return user
    return dep


# ---------- Auth ----------
@api.post("/auth/register", response_model=TokenOut)
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    # public registration cannot self-create admin
    role = body.role if body.role != Role.admin else Role.customer
    user_id = new_id()
    doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_pw(body.password),
        "full_name": body.full_name,
        "phone": body.phone,
        "role": role.value,
        "created_at": now_utc().isoformat(),
        "avatar": None,
    }
    await db.users.insert_one(doc)

    # If salon_owner, create an empty salon shell for convenience
    if role == Role.salon_owner:
        salon_id = new_id()
        await db.salons.insert_one({
            "id": salon_id,
            "owner_id": user_id,
            "name": f"{body.full_name}'s Salon",
            "description": "Welcome to our salon.",
            "address": "",
            "city": "",
            "cover_image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800",
            "phone": body.phone or "",
            "rating": 0.0,
            "reviews_count": 0,
            "created_at": now_utc().isoformat(),
        })

    token = make_token(user_id, role.value)
    return {"access_token": token, "user": clean(doc)}


@api.post("/auth/login", response_model=TokenOut)
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    token = make_token(user["id"], user["role"])
    return {"access_token": token, "user": clean(user)}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user


# ---------- Salons ----------
@api.get("/salons")
async def list_salons(q: Optional[str] = None, city: Optional[str] = None):
    query = {}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    docs = await db.salons.find(query, {"_id": 0}).to_list(200)
    return docs


@api.get("/salons/{salon_id}")
async def get_salon(salon_id: str):
    salon = await db.salons.find_one({"id": salon_id}, {"_id": 0})
    if not salon:
        raise HTTPException(404, "Salon not found")
    return salon


@api.get("/salons/mine/current")
async def my_salon(user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]}, {"_id": 0})
    if not salon:
        raise HTTPException(404, "Salon not found")
    return salon


@api.put("/salons/mine/current")
async def update_my_salon(body: SalonIn, user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    update = body.model_dump()
    await db.salons.update_one({"id": salon["id"]}, {"$set": update})
    updated = await db.salons.find_one({"id": salon["id"]}, {"_id": 0})
    return updated


# ---------- Categories ----------
@api.get("/salons/{salon_id}/categories")
async def list_categories(salon_id: str):
    return await db.categories.find({"salon_id": salon_id}, {"_id": 0}).to_list(200)


@api.post("/salons/mine/categories")
async def create_category(body: CategoryIn, user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    doc = {"id": new_id(), "salon_id": salon["id"], "name": body.name,
           "image": body.image, "created_at": now_utc().isoformat()}
    await db.categories.insert_one(doc)
    return clean(doc)


@api.delete("/salons/mine/categories/{category_id}")
async def delete_category(category_id: str, user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    await db.categories.delete_one({"id": category_id, "salon_id": salon["id"]})
    return {"ok": True}


# ---------- Services ----------
@api.get("/salons/{salon_id}/services")
async def list_services(salon_id: str):
    return await db.services.find({"salon_id": salon_id}, {"_id": 0}).to_list(500)


@api.get("/services/{service_id}")
async def get_service(service_id: str):
    s = await db.services.find_one({"id": service_id}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Service not found")
    return s


@api.post("/salons/mine/services")
async def create_service(body: ServiceIn, user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    doc = {
        "id": new_id(), "salon_id": salon["id"],
        "name": body.name, "description": body.description or "",
        "price": float(body.price),
        "duration_minutes": int(body.duration_minutes),
        "category_id": body.category_id, "image": body.image,
        "created_at": now_utc().isoformat(),
    }
    await db.services.insert_one(doc)
    return clean(doc)


@api.put("/salons/mine/services/{service_id}")
async def update_service(service_id: str, body: ServiceIn,
                         user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    update = body.model_dump()
    r = await db.services.update_one({"id": service_id, "salon_id": salon["id"]},
                                     {"$set": update})
    if r.matched_count == 0:
        raise HTTPException(404, "Service not found")
    return await db.services.find_one({"id": service_id}, {"_id": 0})


@api.delete("/salons/mine/services/{service_id}")
async def delete_service(service_id: str, user=Depends(require_roles(Role.salon_owner))):
    salon = await db.salons.find_one({"owner_id": user["id"]})
    if not salon:
        raise HTTPException(404, "Salon not found")
    await db.services.delete_one({"id": service_id, "salon_id": salon["id"]})
    return {"ok": True}


# ---------- Bookings ----------
async def _create_notification(user_id: str, title: str, body: str, meta: dict = None):
    await db.notifications.insert_one({
        "id": new_id(), "user_id": user_id, "title": title, "body": body,
        "meta": meta or {}, "read": False, "created_at": now_utc().isoformat(),
    })


@api.post("/bookings")
async def create_booking(body: BookingIn, user=Depends(require_roles(Role.customer))):
    salon = await db.salons.find_one({"id": body.salon_id})
    if not salon:
        raise HTTPException(404, "Salon not found")
    service = await db.services.find_one({"id": body.service_id, "salon_id": body.salon_id})
    if not service:
        raise HTTPException(404, "Service not found")
    doc = {
        "id": new_id(),
        "customer_id": user["id"],
        "customer_name": user["full_name"],
        "salon_id": body.salon_id,
        "salon_name": salon["name"],
        "owner_id": salon["owner_id"],
        "service_id": body.service_id,
        "service_name": service["name"],
        "price": float(service["price"]),
        "duration_minutes": int(service["duration_minutes"]),
        "scheduled_at": body.scheduled_at,
        "notes": body.notes or "",
        "status": "pending",       # pending -> confirmed -> completed / cancelled
        "payment_status": "unpaid",  # unpaid -> paid / failed
        "payment_intent_id": None,
        "checkout_session_id": None,
        "created_at": now_utc().isoformat(),
    }
    await db.bookings.insert_one(doc)
    await _create_notification(salon["owner_id"], "New booking received",
                               f"{user['full_name']} booked {service['name']}",
                               {"booking_id": doc["id"]})
    await _create_notification(user["id"], "Booking created",
                               f"Your booking for {service['name']} is pending payment",
                               {"booking_id": doc["id"]})
    return clean(doc)


@api.get("/bookings/customer")
async def customer_bookings(user=Depends(require_roles(Role.customer))):
    return await db.bookings.find(
        {"customer_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(200)


@api.get("/bookings/owner")
async def owner_bookings(user=Depends(require_roles(Role.salon_owner))):
    return await db.bookings.find(
        {"owner_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(500)


@api.get("/bookings/{booking_id}")
async def get_booking(booking_id: str, user=Depends(current_user)):
    b = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not b:
        raise HTTPException(404, "Booking not found")
    if user["role"] == "customer" and b["customer_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] == "salon_owner" and b["owner_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    return b


@api.put("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, body: BookingStatusIn,
                                user=Depends(require_roles(Role.salon_owner))):
    if body.status not in ("confirmed", "completed", "cancelled"):
        raise HTTPException(400, "Invalid status")
    b = await db.bookings.find_one({"id": booking_id, "owner_id": user["id"]})
    if not b:
        raise HTTPException(404, "Booking not found")
    await db.bookings.update_one({"id": booking_id}, {"$set": {"status": body.status}})
    await _create_notification(
        b["customer_id"], f"Booking {body.status}",
        f"Your booking for {b['service_name']} was {body.status}.",
        {"booking_id": booking_id},
    )
    return await db.bookings.find_one({"id": booking_id}, {"_id": 0})


# ---------- Reviews ----------
@api.post("/reviews")
async def create_review(body: ReviewIn, user=Depends(require_roles(Role.customer))):
    salon = await db.salons.find_one({"id": body.salon_id})
    if not salon:
        raise HTTPException(404, "Salon not found")
    doc = {
        "id": new_id(), "salon_id": body.salon_id, "customer_id": user["id"],
        "customer_name": user["full_name"], "booking_id": body.booking_id,
        "rating": body.rating, "comment": body.comment,
        "created_at": now_utc().isoformat(),
    }
    await db.reviews.insert_one(doc)
    # recompute salon rating
    all_reviews = await db.reviews.find({"salon_id": body.salon_id}).to_list(1000)
    avg = round(sum(r["rating"] for r in all_reviews) / max(len(all_reviews), 1), 1)
    await db.salons.update_one({"id": body.salon_id},
                               {"$set": {"rating": avg, "reviews_count": len(all_reviews)}})
    await _create_notification(salon["owner_id"], "New review",
                               f"{user['full_name']} left {body.rating}⭐ review")
    return clean(doc)


@api.get("/salons/{salon_id}/reviews")
async def list_reviews(salon_id: str):
    return await db.reviews.find({"salon_id": salon_id}, {"_id": 0}) \
        .sort("created_at", -1).to_list(200)


# ---------- Notifications ----------
@api.get("/notifications")
async def list_notifications(user=Depends(current_user)):
    return await db.notifications.find({"user_id": user["id"]}, {"_id": 0}) \
        .sort("created_at", -1).to_list(200)


@api.put("/notifications/{notif_id}/read")
async def read_notification(notif_id: str, user=Depends(current_user)):
    await db.notifications.update_one(
        {"id": notif_id, "user_id": user["id"]}, {"$set": {"read": True}}
    )
    return {"ok": True}


# ---------- Payments (Stripe Checkout) ----------
@api.post("/payments/checkout")
async def create_checkout(body: CheckoutIn, user=Depends(require_roles(Role.customer))):
    booking = await db.bookings.find_one({"id": body.booking_id, "customer_id": user["id"]})
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking["payment_status"] == "paid":
        raise HTTPException(400, "Already paid")
    amount_cents = int(round(float(booking["price"]) * 100))
    # Dev-mode fallback when a real Stripe key isn't configured
    if not stripe.api_key or stripe.api_key in ("sk_test_emergent", "sk_test_placeholder"):
        fake_session = f"cs_dev_{new_id()}"
        await db.bookings.update_one({"id": booking["id"]},
                                     {"$set": {"checkout_session_id": fake_session}})
        return {
            "url": None,
            "session_id": fake_session,
            "dev_mode": True,
            "amount": amount_cents / 100,
            "message": "Stripe not configured. Use /payments/dev-confirm to simulate payment.",
        }
    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            payment_method_types=["card"],
            line_items=[{
                "price_data": {
                    "currency": "usd",
                    "product_data": {"name": booking["service_name"],
                                     "description": f"Salon: {booking['salon_name']}"},
                    "unit_amount": amount_cents,
                },
                "quantity": 1,
            }],
            success_url=f"{FRONTEND_URL}/?payment=success&booking={booking['id']}",
            cancel_url=f"{FRONTEND_URL}/?payment=cancel&booking={booking['id']}",
            metadata={"booking_id": booking["id"], "user_id": user["id"]},
        )
    except Exception as e:
        logger.exception("Stripe checkout create failed")
        raise HTTPException(500, f"Payment gateway error: {e}")
    await db.bookings.update_one({"id": booking["id"]},
                                 {"$set": {"checkout_session_id": session.id}})
    return {"url": session.url, "session_id": session.id}


@api.post("/payments/verify/{booking_id}")
async def verify_payment(booking_id: str, user=Depends(require_roles(Role.customer))):
    """Client-side polling after returning from Checkout hosted page.
    Also acts as a fallback for environments where webhooks aren't wired."""
    b = await db.bookings.find_one({"id": booking_id, "customer_id": user["id"]})
    if not b:
        raise HTTPException(404, "Booking not found")
    if b["payment_status"] == "paid":
        return {"status": "paid", "booking": clean(b)}
    sid = b.get("checkout_session_id")
    if not sid:
        return {"status": b["payment_status"], "booking": clean(b)}
    try:
        session = stripe.checkout.Session.retrieve(sid)
        if session.payment_status == "paid":
            await db.bookings.update_one(
                {"id": booking_id},
                {"$set": {
                    "payment_status": "paid",
                    "status": "confirmed",
                    "payment_intent_id": session.payment_intent,
                    "paid_at": now_utc().isoformat(),
                }},
            )
            await db.transactions.insert_one({
                "id": new_id(), "booking_id": booking_id,
                "owner_id": b["owner_id"], "customer_id": b["customer_id"],
                "amount": float(b["price"]), "currency": "usd",
                "stripe_session_id": sid, "created_at": now_utc().isoformat(),
            })
            await _create_notification(b["owner_id"], "Payment received",
                                       f"Payment for {b['service_name']} received",
                                       {"booking_id": booking_id})
            await _create_notification(b["customer_id"], "Payment successful",
                                       f"Your payment for {b['service_name']} is complete",
                                       {"booking_id": booking_id})
            updated = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
            return {"status": "paid", "booking": updated}
    except Exception as e:
        logger.exception("verify_payment error")
        raise HTTPException(500, f"Stripe verify error: {e}")
    return {"status": b["payment_status"], "booking": clean(b)}


@api.post("/payments/dev-confirm/{booking_id}")
async def dev_confirm_payment(booking_id: str, user=Depends(require_roles(Role.customer))):
    """Dev-only: mark a booking as paid without a real Stripe transaction.
    Enabled only when a real Stripe key isn't configured."""
    if stripe.api_key and stripe.api_key not in ("sk_test_emergent", "sk_test_placeholder"):
        raise HTTPException(400, "Real Stripe key configured. Use /payments/checkout flow.")
    b = await db.bookings.find_one({"id": booking_id, "customer_id": user["id"]})
    if not b:
        raise HTTPException(404, "Booking not found")
    if b["payment_status"] == "paid":
        return {"status": "paid", "booking": clean(b)}
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {
            "payment_status": "paid", "status": "confirmed",
            "payment_intent_id": f"pi_dev_{new_id()}",
            "paid_at": now_utc().isoformat(),
        }},
    )
    await db.transactions.insert_one({
        "id": new_id(), "booking_id": booking_id,
        "owner_id": b["owner_id"], "customer_id": b["customer_id"],
        "amount": float(b["price"]), "currency": "usd",
        "stripe_session_id": b.get("checkout_session_id"),
        "dev_mode": True,
        "created_at": now_utc().isoformat(),
    })
    await _create_notification(b["owner_id"], "Payment received",
                               f"Payment for {b['service_name']} received",
                               {"booking_id": booking_id})
    await _create_notification(b["customer_id"], "Payment successful",
                               f"Your payment for {b['service_name']} is complete",
                               {"booking_id": booking_id})
    updated = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    return {"status": "paid", "booking": updated}


@api.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature")
    try:
        if STRIPE_WEBHOOK_SECRET and STRIPE_WEBHOOK_SECRET != "whsec_placeholder":
            event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
        else:
            # Dev mode - do not verify signature
            import json
            event = json.loads(payload)
    except Exception as e:
        raise HTTPException(400, f"Invalid webhook: {e}")
    if event["type"] == "checkout.session.completed":
        obj = event["data"]["object"]
        booking_id = obj.get("metadata", {}).get("booking_id")
        if booking_id:
            b = await db.bookings.find_one({"id": booking_id})
            if b and b["payment_status"] != "paid":
                await db.bookings.update_one(
                    {"id": booking_id},
                    {"$set": {
                        "payment_status": "paid",
                        "status": "confirmed",
                        "payment_intent_id": obj.get("payment_intent"),
                        "paid_at": now_utc().isoformat(),
                    }},
                )
    return {"received": True}


# ---------- Dashboard (Owner) ----------
@api.get("/dashboard/owner")
async def dashboard_owner(user=Depends(require_roles(Role.salon_owner))):
    bookings = await db.bookings.find({"owner_id": user["id"]}).to_list(2000)
    total_bookings = len(bookings)
    paid = [b for b in bookings if b.get("payment_status") == "paid"]
    revenue = round(sum(float(b["price"]) for b in paid), 2)
    today = now_utc().date().isoformat()
    todays = [b for b in bookings if b.get("scheduled_at", "").startswith(today)]
    upcoming = sorted(
        [b for b in bookings if b.get("status") in ("pending", "confirmed")],
        key=lambda b: b.get("scheduled_at", ""),
    )[:5]
    for b in upcoming:
        b.pop("_id", None)
    return {
        "total_bookings": total_bookings,
        "todays_bookings": len(todays),
        "revenue": revenue,
        "paid_count": len(paid),
        "upcoming": upcoming,
    }


@api.get("/transactions/owner")
async def owner_transactions(user=Depends(require_roles(Role.salon_owner))):
    return await db.transactions.find({"owner_id": user["id"]}, {"_id": 0}) \
        .sort("created_at", -1).to_list(500)


# ---------- Seed ----------
@api.post("/seed")
async def seed():
    """Idempotent seed with demo salons, services, and demo accounts."""
    if await db.users.find_one({"email": "owner@demo.com"}):
        return {"ok": True, "message": "Already seeded"}

    # Demo users
    customer_id = new_id()
    owner_id = new_id()
    owner2_id = new_id()
    await db.users.insert_many([
        {"id": customer_id, "email": "customer@demo.com",
         "password_hash": hash_pw("password123"), "full_name": "Ravi Kumar",
         "phone": "9999999991", "role": "customer",
         "created_at": now_utc().isoformat(), "avatar": None},
        {"id": owner_id, "email": "owner@demo.com",
         "password_hash": hash_pw("password123"), "full_name": "Priya Sharma",
         "phone": "9999999992", "role": "salon_owner",
         "created_at": now_utc().isoformat(), "avatar": None},
        {"id": owner2_id, "email": "owner2@demo.com",
         "password_hash": hash_pw("password123"), "full_name": "Amit Verma",
         "phone": "9999999993", "role": "salon_owner",
         "created_at": now_utc().isoformat(), "avatar": None},
    ])

    salons = [
        {"id": new_id(), "owner_id": owner_id, "name": "Pablo Salon & Spa",
         "description": "Premium unisex salon offering hair, skin and spa services in the heart of Mumbai.",
         "address": "Adani House, Bandra West", "city": "Mumbai",
         "cover_image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800",
         "phone": "022-1234567", "rating": 4.6, "reviews_count": 0,
         "created_at": now_utc().isoformat()},
        {"id": new_id(), "owner_id": owner2_id, "name": "Green Leaf Beauty Studio",
         "description": "Village-friendly salon with organic products and expert stylists.",
         "address": "Main Road, Sector 4", "city": "Pune",
         "cover_image": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800",
         "phone": "020-9876543", "rating": 4.4, "reviews_count": 0,
         "created_at": now_utc().isoformat()},
        {"id": new_id(), "owner_id": owner2_id, "name": "The Rural Grooming Co.",
         "description": "Traditional grooming with modern comfort, for men & women.",
         "address": "Market Square", "city": "Nashik",
         "cover_image": "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=800",
         "phone": "0253-111222", "rating": 4.8, "reviews_count": 0,
         "created_at": now_utc().isoformat()},
    ]
    await db.salons.insert_many(salons)

    categories_defs = ["Hair", "Skin", "Nails", "Spa", "Grooming"]
    services_defs = [
        ("Hair Cut", "Hair", 300, 30, "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=500"),
        ("Hair Styling", "Hair", 500, 45, "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=500"),
        ("Hair Coloring", "Hair", 1500, 90, "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=500"),
        ("Facial", "Skin", 800, 60, "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=500"),
        ("Makeup", "Skin", 1200, 60, "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=500"),
        ("Spa Massage", "Spa", 1500, 90, "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=500"),
        ("Manicure", "Nails", 400, 30, "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=500"),
        ("Pedicure", "Nails", 500, 40, "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?w=500"),
        ("Beard Styling", "Grooming", 250, 25, "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=500"),
        ("Bridal Makeup", "Skin", 5000, 180, "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500"),
    ]
    for salon in salons:
        cat_ids = {}
        for cname in categories_defs:
            cid = new_id()
            cat_ids[cname] = cid
            await db.categories.insert_one({
                "id": cid, "salon_id": salon["id"], "name": cname,
                "image": None, "created_at": now_utc().isoformat(),
            })
        for name, cat, price, dur, img in services_defs:
            await db.services.insert_one({
                "id": new_id(), "salon_id": salon["id"], "name": name,
                "description": f"Professional {name.lower()} by expert stylists.",
                "price": float(price), "duration_minutes": dur,
                "category_id": cat_ids[cat], "image": img,
                "created_at": now_utc().isoformat(),
            })

    return {"ok": True, "salons": len(salons), "users": 3}


@api.get("/")
async def root():
    return {"service": "RuralSalon API", "status": "ok"}


# ---------- Startup ----------
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.salons.create_index("owner_id")
    await db.services.create_index("salon_id")
    await db.categories.create_index("salon_id")
    await db.bookings.create_index("customer_id")
    await db.bookings.create_index("owner_id")
    logger.info("RuralSalon started")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
