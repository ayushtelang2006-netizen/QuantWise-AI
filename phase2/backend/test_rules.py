"""Run from phase2 with python backend/test_rules.py."""
from anton import respond
from reasoning import KB, RULES, catalog, forward, backward


def test_catalog():
    assert len(catalog()) == len(RULES) == 15
    for item in catalog():
        key = item["rule"]
        letter, phrase = KB["questions"][key]
        facts = set(KB["facts"][letter])
        premises, conclusion = RULES[key]
        assert conclusion in forward(facts)
        assert backward(conclusion, facts) == (key, premises)
        for fact in premises:
            reduced = facts - {fact}
            assert conclusion not in forward(reduced)
            assert backward(conclusion, reduced) is None
        reply = respond(item["question"], [])
        assert reply["answer"] == ("NO" if key == "R3" else "YES")
        assert reply["goal"] == phrase and reply["sub"].startswith(key + " ")
        assert len(reply["proof"]) == 3
        assert "□" in reply["proof"]["Proof by contradiction"]
        assert respond("Why?", [{"reply": reply}])["proof"] == reply["proof"]
    assert respond("Is Portfolio B high risk?", [])["answer"] == "UNKNOWN"
    prompt = respond("Is portfolio leveraged?", [])
    reply = respond("A", [{"reply": prompt}])
    assert reply["answer"] == "YES"
    assert respond("What about B?", [{"reply": reply}])["answer"] == "UNKNOWN"


if __name__ == "__main__":
    test_catalog()
    print("15 rules, premise removal, proofs and follow-ups passed.")

