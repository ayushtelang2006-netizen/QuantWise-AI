"""Unary classroom rules with explicit negative literals."""
import json
import re
from pathlib import Path

KB = json.loads((Path(__file__).resolve().parents[1] / "knowledge_base/portfolio.json").read_text(encoding="utf8"))
RULES = KB["rules"]


def opposite(term):
    return term[1:] if term.startswith("¬") else "¬" + term


def forward(facts):
    known = set(facts)
    for premises, result in RULES.values():
        if known.issuperset(premises):
            known.add(result)
    return known


def backward(goal, facts):
    # All supplied rules are one level deep and depend only on base facts.
    for name, (premises, result) in RULES.items():
        if result == goal and all(p in facts for p in premises):
            return name, premises
    return None


def explain(letter, goal):
    facts = KB["facts"].get(letter, [])
    known = forward(facts)
    matches = [g for g in (goal, opposite(goal)) if g in known]
    if len(matches) != 1:
        reason = "Conflicting evidence." if matches else "Neither the claim nor its opposite follows from the available facts."
        return {"answer": "UNKNOWN", "why": reason}

    conclusion = matches[0]
    name, premises = backward(conclusion, facts)
    def atom(term):
        return f"{term}(Portfolio{letter})"

    leaves = [atom(p) for p in premises]
    root = atom(conclusion)
    # Resolve the negated conclusion against the implication in clause form,
    # then eliminate each remaining negative literal with its unit fact.
    clause = [atom(opposite(p)) for p in premises]
    trace = ["Assume " + atom(opposite(conclusion)), name + "   " + " ∨ ".join(clause + [root]),
             "⇒ " + " ∨ ".join(clause)]
    for i, fact in enumerate(leaves):
        trace.append("Resolve with " + fact + " ⇒ " + (" ∨ ".join(clause[i+1:]) or "□  Contradiction"))

    return {
        "answer": "YES" if conclusion == goal else "NO",
        "why": f"{name} derives {root} from " + " and ".join(leaves) + ".",
        "sub": f"{name}   {{x ↦ Portfolio{letter}}}",
        "proof": {
            "Forward chaining": "\n".join(leaves + ["  ↓ " + name, root]),
            "Backward chaining": "\n".join([root, "  ↓ " + name + " requires"] + ["  └ " + f + " ✓" for f in leaves]),
            "Proof by contradiction": "\n".join(trace)
        }
    }


# Each example selects a portfolio and a human-readable goal.
# R1 and R3 ask the same positive question but support opposite answers.
QUESTIONS = KB["questions"]
GOALS = {phrase: RULES[key][1].lstrip("¬") for key, (_, phrase) in QUESTIONS.items()}
ALIASES = {"highrisk": "high risk", "income oriented": "income focused",
           "outperforming its benchmark": "above its benchmark",
           "underperforming its benchmark": "below its benchmark",
           "geographically diversified": "internationally diversified",
           "using leverage": "leveraged", "in a drawdown": "in drawdown"}


def catalog():
    return [{"rule": key, "question": f"Is Portfolio {letter} {phrase}?",
             "premises": RULES[key][0], "result": RULES[key][1]}
            for key, (letter, phrase) in QUESTIONS.items()]


def ask(question):
    q = " ".join(question.lower().strip(" ?.!").replace("-", " ").split())
    m = re.fullmatch(r"is (?:(?:my|the) )?portfolio(?: ([a-z]))? (?:classified as |considered )?(.+)", q)
    if m:
        letter, phrase = m.groups()
        phrase = ALIASES.get(phrase, phrase)
        if phrase in GOALS:
            if not letter:
                return {"answer": "Which portfolio?", "why": "Choose A, B or C from the classroom examples.", "pending": phrase}
            return dict(explain(letter.upper(), GOALS[phrase]), goal=phrase)
    return {"answer": "Outside this exercise", "why": "Choose a question from the portfolio rules."}
