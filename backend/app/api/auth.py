from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
import jwt
import bcrypt
from datetime import datetime, timedelta
from backend.app.core.database import get_db
from backend.app.core.config import settings

router = APIRouter()

# JWT settings
SECRET_KEY = getattr(settings, "SECRET_KEY", "super-secret-key-for-dev")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day

class UserLogin(BaseModel):
    username: str
    password: str

def verify_password(plain_password, hashed_password):
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_password_hash(password):
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

@router.post("/login")
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    result = db.execute(text("SELECT id, username, hashed_password, role FROM users WHERE username = :username"), {"username": user_data.username})
    user = result.fetchone()
    
    if not user or not verify_password(user_data.password, user[2]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user[1], "role": user[3], "id": user[0]}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "role": user[3]}

@router.post("/register")
async def register(user_data: UserLogin, db: Session = Depends(get_db)):
    # Check if user exists
    result = db.execute(text("SELECT id FROM users WHERE username = :username"), {"username": user_data.username})
    if result.fetchone():
        raise HTTPException(status_code=400, detail="Username already registered")
        
    hashed_password = get_password_hash(user_data.password)
    db.execute(
        text("INSERT INTO users (username, hashed_password, role) VALUES (:username, :hashed_password, 'admin')"),
        {"username": user_data.username, "hashed_password": hashed_password}
    )
    db.commit()
    return {"message": "User created successfully"}
