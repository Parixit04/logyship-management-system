import sys
sys.path.insert(0, r'f:\logyyship\app\backend')
from extensions import socketio
from flask import Flask
app = Flask(__name__)
print('before', socketio.server)
socketio.init_app(app)
print('after', socketio.server)
print(type(socketio.server))
