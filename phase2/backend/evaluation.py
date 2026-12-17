"""Collect actual replies and local HTTP timings without writing to a chat."""
from urllib.request import Request, urlopen
import json
import time
from pathlib import Path

queries = [
    "Is Portfolio A classified as high risk?",
    "Is Portfolio B classified as diversified?",
    "Is Portfolio C classified as high risk?",
    "What is the Sharpe ratio?",
    "Explain the Sharpe ratio.",
    "What is backtesting?",
    "Is my portfolio high risk?",
    "Who won the cricket match?",
    "What is portfolio beta?",
    "What is VaR?"
]

if __name__ == "__main__":
    rows = []
    for q in queries:
        request = Request("http://127.0.0.1:8021/ask",
            json.dumps({"question":q}).encode(), {"Content-Type":"application/json"})
        start = time.perf_counter()
        with urlopen(request, timeout=10) as connection:
            result = json.load(connection)
        rows.append(dict(query=q, seconds=round(time.perf_counter()-start,6), **result))
        print(q, result["answer"])
    Path("observations.json").write_text(json.dumps(rows, indent=2), encoding="utf8")
