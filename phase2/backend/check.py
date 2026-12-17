"""Start main.py before running this integration check."""
import json
import re
from urllib.request import urlopen, Request

url = "http://127.0.0.1:8021"
html = urlopen(url, timeout=4).read().decode()
assets = re.findall(r'"/assets/[^"]+"', html)
assert len(assets) >= 2
for asset in assets:
    assert urlopen(url + asset.strip('"')).status == 200

for question, expected in [
    ("Is Portfolio A classified as high risk?", "YES"),
    ("Is Portfolio B classified as diversified?", "YES"),
    ("Is Portfolio C classified as high risk?", "NO"),
    ("Is Portfolio B high risk?", "UNKNOWN"),
    ("Who won the cricket match?", "Outside this exercise"),
]:
    body = json.dumps({"question": question}).encode()
    request = Request(url + "/ask", body, {"Content-Type": "application/json"})
    result = json.load(urlopen(request, timeout=4))
    assert result["answer"] == expected, result
    if expected in ("YES", "NO"):
        assert len(result["proof"]) == 3
        assert "□" in result["proof"]["Proof by contradiction"]
        assert "Portfolio" + question.split()[2] in result["sub"]
    print(question, expected)



for question, expected in [
    ("What is the Sharpe ratio?", "Sharpe ratio"),
    ("What is VaR?", "Value at risk"),
    ("What is portfolio beta?", "UNKNOWN"),
    ("Should I buy this stock?", "Education only"),
    ("Explain backtesting", "Backtesting"),
    ("Rolling volatility in Python", "Rolling volatility in Python"),
]:
    body = json.dumps({"question": question}).encode()
    request = Request(url + "/ask", body, {"Content-Type": "application/json"})
    result = json.load(urlopen(request, timeout=5))
    assert result["answer"] == expected, result
    if expected not in ("UNKNOWN", "Education only"):
        assert result["hits"][0]["source"].endswith(".md")
    print(question, expected)
