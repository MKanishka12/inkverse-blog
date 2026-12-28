import os

import certifi
import pymysql
from dotenv import load_dotenv

load_dotenv()

Duplicate = pymysql.err.IntegrityError


def connect(use_db=True):
    options = dict(
        host=os.environ["DB_HOST"],
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        charset="utf8mb4",
        autocommit=True,
        cursorclass=pymysql.cursors.DictCursor,
    )
    if use_db:
        options["database"] = os.getenv("DB_NAME", "thiranex_blog")
    if os.getenv("DB_SSL", "false").lower() == "true":
        options.update(ssl_ca=certifi.where(), ssl_verify_cert=True,
                       ssl_verify_identity=True)
    return pymysql.connect(**options)


def query(sql, params=()):
    """Run one statement. Returns (rows, new_id)."""
    conn = connect()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return list(cur.fetchall()), cur.lastrowid
    finally:
        conn.close()
