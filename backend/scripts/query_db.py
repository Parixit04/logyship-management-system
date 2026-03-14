import sqlite3
import os

db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'logyship.db')
print('DB path:', db_path)
conn = sqlite3.connect(db_path)
c = conn.cursor()
try:
    c.execute('SELECT id, email, role, is_active FROM users')
    rows = c.fetchall()
    for r in rows:
        print(r)
except Exception as e:
    print('Error querying users table:', e)
finally:
    conn.close()
