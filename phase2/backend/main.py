from pathlib import Path
from sqlite3 import IntegrityError

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import history
from anton import ask, respond, index
from reasoning import RULES, catalog
from time import perf_counter


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

@app.get("/stats")
def stats():
    return {"docs": len({row[0] for row in index.rows}), "chunks": len(index.rows), "rules": len(RULES), "catalog": catalog()}




class Question(BaseModel):
    question: str = Field(min_length=1, max_length=300, pattern=r"\S")
    chat: int | None = Field(default=None, gt=0, le=2**63-1)


@app.post("/ask")
def answer(body: Question):
    return ask(body.question)


@app.get("/chats")
def conversations():
    return history.recent()


@app.get("/chats/{chat}")
def messages(chat: int):
    turns = history.read(chat)
    if not turns:
        raise HTTPException(404, "Conversation unavailable")
    return turns


@app.delete("/chats/{chat}")
def delete(chat: int):
    if not history.remove(chat):
        raise HTTPException(404, "Conversation unavailable")
    return {"deleted": True}


@app.post("/chat")
def chat(body: Question):
    question = body.question.strip()
    previous = messages(body.chat) if body.chat else []
    start = perf_counter()
    result = respond(question, previous)
    result["processing_ms"] = round((perf_counter() - start) * 1000, 4)
    try:
        key = history.save(body.chat, question, result)
    except IntegrityError:
        raise HTTPException(404, "Conversation removed")
    return {"chat": key, "turns": history.read(key), "recent": history.recent()}


dist = Path(__file__).resolve().parents[1] / "frontend/dist"
app.mount("/", StaticFiles(directory=dist, html=True))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8021)
