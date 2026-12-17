import re
from reasoning import ask as classify
from retrieval import Index

index = Index()


def ask(question):
    q = question.strip().lower()
    if re.search(r"\b(should i|recommend|guaranteed?|predict|buy now|sell now|best stock|what to buy)\b", q):
        return {"answer": "Education only", "why": "I can explain concepts, but I can’t recommend trades or promise returns."}
    if re.fullmatch(r"is (?:my |the )?portfolio (?:classified as )?(high[ -]risk|diversified)[?.!]*", q):
        goal = "diversified" if "diversified" in q else "high risk"
        return {"answer":"Which portfolio?", "why":"Choose A, B or C from the classroom examples.", "pending":goal}
    result = classify(question)
    if result["answer"] != "Outside this exercise":
        return dict(result, source="portfolio.json")
    if re.search(r"\bportfolio [a-z]\b", q):
        return {"answer": "UNKNOWN", "why": "Try asking whether the portfolio is high risk or diversified."}
    if re.search(r"\b(cricket|weather|recipe|football|movie|poem|capital of|politics|joke)\b", q):
        return result
    if q in {"hi", "hello", "hey", "hi anton"}:
        return {"answer": "Hi, I’m ANTON.", "why": "Ask me about a finance concept or try a portfolio proof."}
    return index.lookup(question)


def respond(question, previous):
    """Resolve a small set of follow-ups against the last saved answer."""
    q = question.lower().strip(" ?!.")
    last = previous[-1]["reply"] if previous else {}
    if last.get("pending") and re.fullmatch(r"(?:portfolio )?[abc]", q):
        question = f"Is portfolio {q[-1]} {last['pending']}?"
    if q in {"thanks", "thank you"}:
        return {"answer": "Anytime.", "why": "That explanation came with zero brokerage fees."}
    if q in {"why", "explain why", "how do you know", "source", "show proof"}:
        if last.get("proof"):
            return dict(last, note="Follow the rule below. The substitution tells you which portfolio each fact describes.")
        if last.get("hits"):
            return dict(last, note="Here’s the passage I matched. Expand the source to check the document and similarity score.")
        if last.get("answer") == "UNKNOWN":
            return dict(last, note="A missing fact isn’t proof of a negative.")
        return {"answer": "Which topic?", "why": "Ask me a finance question first, then I can show my evidence."}
    follow = re.fullmatch(r"(?:what|how) about (?:portfolio )?([a-z])", q)
    if follow and last.get("goal"):
        question = f"Is portfolio {follow[1]} {last['goal']}?"
    result = ask(question)
    if result.get("source"):
        result["goal"] = "diversified" if "diversified" in question.lower() else "high risk"
        result["note"] = {
            "YES": "The classroom rule matches the recorded facts.",
            "NO": "There’s evidence for the opposite claim. That’s why I can say no.",
            "UNKNOWN": "I’ll leave this one open. Missing evidence doesn’t mean no."
        }[result["answer"]]
    elif result.get("hits"):
        tips = {"Backtesting": "A time machine would make a great backtest. That’s the problem.",
                "Sharpe ratio": "Keep the return and risk figures on the same time scale.",
                "Diversification": "Check what the funds actually hold."}
        result["note"] = tips.get(result["answer"], "")
    elif result["answer"] == "Outside this exercise":
        result["why"] = "My specialty is quantitative finance. Try asking about volatility or backtesting."
    return result
