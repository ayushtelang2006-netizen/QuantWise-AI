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


def ask(question):
    q = " ".join(question.lower().strip(" ?.!").replace("-", " ").split())
    match = re.fullmatch(r"is portfolio ([a-z]) (?:classified as |considered )?(high risk|diversified)", q)
    if match:
        return explain(match[1].upper(), "HighRisk" if match[2] == "high risk" else "Diversified")
    return {"answer": "Outside this exercise", "why": "Ask whether a fictional portfolio is high risk or diversified. I can’t recommend investments."}
