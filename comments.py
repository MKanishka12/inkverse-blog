from flask import Blueprint, jsonify, session

import db
from auth import body, error, login_required, text
from posts import find

bp = Blueprint("comments", __name__, url_prefix="/api")


@bp.get("/posts/<int:post_id>/comments")
def list_comments(post_id):
    rows, _ = db.query(
        "SELECT c.*, u.username AS author FROM comments c "
        "JOIN users u ON u.id = c.user_id WHERE c.post_id = %s ORDER BY c.id",
        (post_id,))
    return jsonify(comments=rows)


@bp.post("/posts/<int:post_id>/comments")
@login_required
def add_comment(post_id):
    content = text(body(), "content")
    if not content or len(content) > 1000:
        return error("Comment must be 1-1000 characters.")
    if not find(post_id):
        return error("Post not found.", 404)
    _, new_id = db.query(
        "INSERT INTO comments (post_id, user_id, content) VALUES (%s, %s, %s)",
        (post_id, session["user_id"], content))
    return jsonify(id=new_id), 201


@bp.delete("/comments/<int:comment_id>")
@login_required
def delete_comment(comment_id):
    rows, _ = db.query("SELECT user_id FROM comments WHERE id = %s", (comment_id,))
    if not rows:
        return error("Comment not found.", 404)
    if rows[0]["user_id"] != session["user_id"]:
        return error("You can only delete your own comments.", 403)
    db.query("DELETE FROM comments WHERE id = %s", (comment_id,))
    return jsonify(ok=True)
