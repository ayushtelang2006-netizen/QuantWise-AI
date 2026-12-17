"""Local text extraction, ranking and extractive answers."""
import logging
import re
from pathlib import Path

from pypdf import PdfReader
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parents[1] / "knowledge_base"
THRESHOLD = 0.16
TOP_K = 3


def documents(path):
    if path.suffix.lower() == ".pdf":
        for n, page in enumerate(PdfReader(path).pages, 1):
            yield f"Page {n}", page.extract_text() or ""
    else:
        text = path.read_text(encoding="utf-8-sig")
        for section in re.split(r"(?m)(?=^#{1,6} )", text):
            title, _, body = section.partition("\n")
            if title.startswith("#") and body.strip():
                yield title.lstrip("# "), body
            elif section.strip():
                yield path.stem.replace("_", " "), section


def chunks(root):
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in {".pdf", ".txt", ".md"}:
            continue
        try:
            for title, text in documents(path):
                words = text.replace("\x00", " ").split()
                for start in range(0, len(words), 100):
                    body = " ".join(words[start:start+120])
                    yield path.relative_to(root).as_posix(), title, start//100+1, body
                    if start + 120 >= len(words):
                        break
        except Exception as error:
            logging.warning("Skipped %s (%s)", path.name, error)


def normalize(text):
    text = re.sub(r"\bvar\b", "value at risk", text.lower())
    text = re.sub(r"\bsma\b", "simple moving average", text)
    text = re.sub(r"\bbacktest\b", "backtesting", text)
    text = re.sub(r"\bdiversified\b", "diversification", text)
    text = re.sub(r"\b(options|calls|puts|returns|averages|portfolios)\b", lambda m: m[0][:-1], text)
    return re.sub(r"\b(what|how|explain|define|meaning|tell|calculate|computed|example|formula|difference|between|does|work|please|simple|terms|quantitative|finance|anton)\b", " ", text)


class Index:
    def __init__(self, root=ROOT):
        self.rows = list(chunks(root))
        self.model = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        self.matrix = None
        try:
            self.matrix = self.model.fit_transform(
                normalize(f"{title} {title} {body}") for _, title, _, body in self.rows)
        except ValueError as error:
            if "empty vocabulary" not in str(error):
                raise

    def lookup(self, question):
        missing = {"answer": "UNKNOWN", "why": "I couldn’t find a reliable answer in my local knowledge base."}
        if self.matrix is None:
            return missing
        query = normalize(question)
        terms = set(self.model.build_analyzer()(query))
        words = {w for w in terms if " " not in w}
        if not words:
            return missing
        scores = cosine_similarity(self.model.transform([query]), self.matrix)[0]
        hits = []
        for i in scores.argsort()[::-1][:TOP_K]:
            source, title, part, body = self.rows[i]
            tokens = set(self.model.build_analyzer()(normalize(title + " " + body)))
            # Unknown words disappear in TF-IDF. Check them separately.
            if scores[i] < THRESHOLD or len(words & tokens) / len(words) < 0.75:
                continue
            hits.append(dict(source=source, title=title, part=part,
                             score=round(float(scores[i]), 3), body=body))
        if not hits:
            return missing
        best = hits[0]
        return {"answer": best["title"], "why": best["body"], "hits": hits}
