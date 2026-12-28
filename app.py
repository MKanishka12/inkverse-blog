import os

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from werkzeug.exceptions import HTTPException

import auth
import comments
import posts

load_dotenv()

app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.environ["SECRET_KEY"],
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=bool(os.getenv("RENDER")),
    MAX_CONTENT_LENGTH=100_000,
)
for module in (auth, posts, comments):
    app.register_blueprint(module.bp)


@app.get("/")
def home():
    return render_template("index.html")


@app.errorhandler(Exception)
def handle_error(exc):
    if isinstance(exc, HTTPException):
        code, message = exc.code, exc.description
    else:
        app.logger.exception(exc)
        code, message = 500, "Server error. Please try again."
    if request.path.startswith("/api/"):
        return jsonify(error=message), code
    return message, code


if __name__ == "__main__":
    app.run(debug=True)
