from pathlib import Path
from tempfile import TemporaryDirectory

from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject as N
from retrieval import Index

with TemporaryDirectory() as folder:
    root = Path(folder)
    assert Index(root).lookup("unknown")["answer"] == "UNKNOWN"
    (root / "costs.txt").write_text("Brokerage fees are trading costs.", encoding="utf8")
    (root / "notes.md").write_text("## Liquidity\nLiquidity describes ease of trading.", encoding="utf8")
    writer = PdfWriter()
    page = writer.add_blank_page(300, 300)
    font = DictionaryObject({N("/Type"):N("/Font"), N("/Subtype"):N("/Type1"), N("/BaseFont"):N("/Helvetica")})
    page[N("/Resources")] = DictionaryObject({N("/Font"): DictionaryObject({N("/F1"): font})})
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 10 Tf 12 200 Td (Coupon payments are bond cash flows.) Tj ET")
    page[N("/Contents")] = writer._add_object(stream)
    writer.write(str(root / "bonds.pdf"))
    index = Index(root)
    for query, name in [("brokerage fees","costs.txt"), ("liquidity","notes.md"), ("coupon payments","bonds.pdf")]:
        hit = index.lookup(query)["hits"][0]
        assert hit["source"] == name
        print(name, "passed")
