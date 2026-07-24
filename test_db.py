import sqlalchemy
from sqlalchemy import create_engine, text
engine = create_engine('sqlite:///./defense_system.db')
with engine.connect() as conn:
    trans = conn.begin()
    try:
        res = conn.execute(text("INSERT INTO incidents (title, description, status) VALUES ('Test', 'test desc', 'open')"))
        print('lastrowid:', res.lastrowid)
        trans.commit()
    except Exception as e:
        print('Error:', e)
