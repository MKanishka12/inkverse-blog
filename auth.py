import re
from functools import wraps

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

import db

bp = Blueprint("auth", __name__, url_prefix="/api")


def error(message, code=400):
    return jsonify(error=message), code


def body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def text(data, key):
    value = data.get(key)
    return value.strip() if isinstance(value, str) else ""


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return error("Please log in first.", 401)
        return view(*args, **kwargs)
    return wrapped


def start_session(user_id, username):
    session.clear()
    session.update(user_id=user_id, username=username)
    return jsonify(user={"id": user_id, "username": username})


@bp.post("/register")
def register():
    data = body()
    username, email = text(data, "username"), text(data, "email").lower()
    password = data.get("password")
    if not re.fullmatch(r"\w{3,30}", username):
        return error("Username: 3-30 letters, numbers or _.")
    if len(email) > 120 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return error("Enter a valid email.")
    if not isinstance(password, str) or len(password) < 8:
        return error("Password needs at least 8 characters.")
    try:
        _, new_id = db.query(
            "INSERT INTO users (username, email, password) VALUES (%s, %s, %s)",
            (username, email, generate_password_hash(password)))
    except db.Duplicate:
        return error("Username or email is already taken.", 409)
    return start_session(new_id, username), 201


@bp.post("/login")
def login():
    data = body()
    rows, _ = db.query("SELECT * FROM users WHERE email = %s",
                       (text(data, "email").lower(),))
    password = data.get("password")
    if not rows or not isinstance(password, str) \
            or not check_password_hash(rows[0]["password"], password):
        return error("Wrong email or password.", 401)
    return start_session(rows[0]["id"], rows[0]["username"])


@bp.post("/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@bp.get("/me")
def me():
    if "user_id" not in session:
        return jsonify(user=None)
    return jsonify(user={"id": session["user_id"], "username": session["username"]})
