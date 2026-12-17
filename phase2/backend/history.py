"""One SQLite row per exchange. Keep the original evidence with each reply."""
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB = Path(os.getenv("QUANTWISE_DB", Path(__file__).with_name("history.db")))


@contextmanager
def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    try:
        db.execute("PRAGMA foreign_keys=ON")
        with db:
            yield db
    finally:
        db.close()


with connect() as db:
    db.executescript("""
        CREATE TABLE IF NOT EXISTS chats(
            id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS turns(
            id INTEGER PRIMARY KEY, chat INTEGER REFERENCES chats(id) ON DELETE CASCADE,
            question TEXT NOT NULL, reply TEXT NOT NULL,
            created TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );
        CREATE INDEX IF NOT EXISTS timeline ON turns(chat,id);
    """)


def recent():
    with connect() as db:
        return [dict(row) for row in db.execute("""
            SELECT c.id,c.title,max(t.created) AS updated
            FROM chats c JOIN turns t ON c.id=t.chat
            GROUP BY c.id ORDER BY max(t.id) DESC
        """)]


def read(chat):
    with connect() as db:
        return [dict(row, reply=json.loads(row["reply"])) for row in db.execute(
            "SELECT id,question,reply,created FROM turns WHERE chat=? ORDER BY id", (chat,))]


def save(chat, question, reply):
    with connect() as db:
        if chat is None:
            chat = db.execute("INSERT INTO chats(title) VALUES(?)", (question[:70],)).lastrowid
        db.execute("INSERT INTO turns(chat,question,reply) VALUES(?,?,?)",
                   (chat, question, json.dumps(reply)))
    return chat


def remove(chat):
    with connect() as db:
        return db.execute("DELETE FROM chats WHERE id=?", (chat,)).rowcount
