from app import app
from extensions import db
from models.user import User

with app.app_context():
    users = User.query.order_by(User.email).all()
    if not users:
        print('No users found')
    for u in users:
        print(f"id={u.id} email={u.email!r} role={u.role} is_active={u.is_active} is_verified={u.is_verified} last_login={u.last_login}")
