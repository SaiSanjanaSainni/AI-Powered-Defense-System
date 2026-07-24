import sys, os
sys.path.insert(0, os.path.abspath('.'))
from sqlalchemy import text
from backend.app.core.database import SessionLocal

db = SessionLocal()
try:
    res = db.execute(text("SELECT id, username, hashed_password FROM users")).fetchall()
    print("Users in DB:", res)
except Exception as e:
    print(f'Error: {e}')
finally:
    db.close()
