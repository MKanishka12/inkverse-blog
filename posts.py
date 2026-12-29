from flask import Blueprint, jsonify, session

import db
from auth import body, error, login_required, text

bp = Blueprint("posts", __name__, url_prefix="/api/posts")

CATEGORIES = ("Stories", "Culture", "Tech", "Travel")
SELECT = ("SELECT p.*, u.username AS author FROM posts p "
          "JOIN users u ON u.id = p.user_id ")


def find(post_id):
    rows, _ = db.query(SELECT + "WHERE p.id = %s", (post_id,))
    return rows[0] if rows else None


def read_post():
    data = body()
    title, content = text(data, "title"), text(data, "content")
    category = text(data, "category") or "Stories"
    cover = text(data, "cover_url")
    if not title or not content:
        return None, error("Title and content are required.")
    if len(title) > 150 or len(content) > 15000:
        return None, error("Title limit is 150, content limit is 15000 characters.")
    if category not in CATEGORIES:
        return None, error("Choose a valid category.")
    if cover and (len(cover) > 500 or not cover.startswith("https://")):
        return None, error("Cover image link must start with https://")
    return (title, content, category, cover), None


def check_owner(post_id):
    post = find(post_id)
    if not post:
        return error("Post not found.", 404)
    if post["user_id"] != session["user_id"]:
        return error("You can only change your own posts.", 403)


@bp.get("")
def list_posts():
    rows, _ = db.query(SELECT + "ORDER BY p.id DESC")
    return jsonify(posts=rows)


@bp.get("/<int:post_id>")
def get_post(post_id):
    post = find(post_id)
    return jsonify(post=post) if post else error("Post not found.", 404)


@bp.post("")
@login_required
def create_post():
    values, problem = read_post()
    if problem:
        return problem
    _, new_id = db.query(
        "INSERT INTO posts (user_id, title, content, category, cover_url) "
        "VALUES (%s, %s, %s, %s, %s)", (session["user_id"], *values))
    return jsonify(id=new_id), 201


@bp.put("/<int:post_id>")
@login_required
def update_post(post_id):
    problem = check_owner(post_id)
    if problem:
        return problem
    values, problem = read_post()
    if problem:
        return problem
    db.query("UPDATE posts SET title = %s, content = %s, category = %s, "
             "cover_url = %s WHERE id = %s", (*values, post_id))
    return jsonify(id=post_id)


@bp.delete("/<int:post_id>")
@login_required
def delete_post(post_id):
    problem = check_owner(post_id)
    if problem:
        return problem
    db.query("DELETE FROM posts WHERE id = %s", (post_id,))
    return jsonify(ok=True)


def like_state(post_id):
    rows, _ = db.query("SELECT user_id FROM likes WHERE post_id = %s", (post_id,))
    return jsonify(count=len(rows),
                   liked=any(r["user_id"] == session.get("user_id") for r in rows))


@bp.get("/<int:post_id>/likes")
def get_likes(post_id):
    return like_state(post_id)


@bp.post("/<int:post_id>/likes")
@login_required
def like(post_id):
    if not find(post_id):
        return error("Post not found.", 404)
    try:
        db.query("INSERT INTO likes (post_id, user_id) VALUES (%s, %s)",
                 (post_id, session["user_id"]))
    except db.Duplicate:
        pass  # already liked: one like per person
    return like_state(post_id)


@bp.delete("/<int:post_id>/likes")
@login_required
def unlike(post_id):
    db.query("DELETE FROM likes WHERE post_id = %s AND user_id = %s",
             (post_id, session["user_id"]))
    return like_state(post_id)
