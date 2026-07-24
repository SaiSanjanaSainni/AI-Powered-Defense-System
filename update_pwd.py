import sys, os
sys.path.insert(0, os.path.abspath('.'))
from backend.app.api.auth import get_password_hash
from sqlalchemy import text
from backend.app.core.database import SessionLocal

db = SessionLocal()
try:
    pwd = get_password_hash('admin123')
    db.execute(
        text("UPDATE users SET hashed_password = :pwd WHERE username = 'admin'"),
        {"pwd": pwd}
    )
    db.commit()
    print('User admin password updated to admin123')
except Exception as e:
    print(f'Error: {e}')
finally:
    db.close()
