import os
from pathlib import Path

import pymysql

from db import connect

NEW_COLUMNS = (
    "category VARCHAR(20) NOT NULL DEFAULT 'Stories'",
    "cover_url VARCHAR(500) NOT NULL DEFAULT ''",
)

name = os.getenv("DB_NAME", "thiranex_blog")
conn = connect(use_db=False)
with conn.cursor() as cur:
    cur.execute(f"CREATE DATABASE IF NOT EXISTS `{name}`")
    cur.execute(f"USE `{name}`")
    for statement in Path("schema.sql").read_text().split(";"):
        if statement.strip():
            cur.execute(statement)
    for column in NEW_COLUMNS:
        try:
            cur.execute(f"ALTER TABLE posts ADD COLUMN {column}")
        except pymysql.err.MySQLError as exc:
            if exc.args[0] != 1060:  # 1060 means the column already exists
                raise
conn.close()
print("Database and tables are ready.")
