"""Exercise the real HTTP routes across two server processes with a temporary DB."""
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

url = "http://127.0.0.1:18419"


def request(path, body=None, method=None):
    data = json.dumps(body).encode() if body else None
    req = Request(url + path, data, {"Content-Type": "application/json"}, method=method)
    return json.load(urlopen(req, timeout=3))


def send(q, chat=None):
    return request("/chat", {"chat": chat, "question": q})


with tempfile.TemporaryDirectory() as folder:
    for phase in range(2):
        server = subprocess.Popen([sys.executable, "-B", "-m", "uvicorn", "main:app",
            "--port", "18419", "--log-level", "warning"], cwd=Path(__file__).parent,
            env=dict(os.environ, QUANTWISE_DB=str(Path(folder)/"test.db")))
        try:
            for _ in range(80):
                assert server.poll() is None
                try:
                    chats = request("/chats")
                    break
                except URLError:
                    time.sleep(.15)
            else:
                raise RuntimeError("Could not start test server")
            if phase == 0:
                assert not chats
                first = send("Is Portfolio A high risk?")
                key = first["chat"]
                assert first["turns"][0]["reply"]["answer"] == "YES"
                other = send("What is the Sharpe ratio?")
                assert other["turns"][0]["reply"]["hits"]
            else:
                assert len(chats) == 2
                path = "/chats/" + str(key)
                assert request(path) == first["turns"]
                follow = send("What about C?", key)
                assert follow["turns"][1]["reply"]["answer"] == "NO"
                assert follow["recent"][0]["id"] == key
                assert send("Why?", key)["turns"][2]["reply"]["proof"]
                assert request(path, method="DELETE")["deleted"]
                assert request("/chats") == other["recent"][:1]
                try:
                    request(path)
                except HTTPError as error:
                    assert error.code == 404
                else:
                    raise AssertionError("Deleted chat still accessible")
                clarify = send("Is my portfolio high risk?")
                assert clarify["turns"][0]["reply"]["pending"] == "high risk"
                assert send("C",clarify["chat"])["turns"][-1]["reply"]["answer"] == "NO"
                print("Clarification passed")
                print("Restart, sources, follow-ups, recency, isolation and deletion passed")
        finally:
            server.terminate()
            server.wait()
