from pathlib import Path
import sys,json,shutil
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'backend'))
from anton import respond,index
from reasoning import GOALS, ALIASES, catalog
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
dest=root/'frontend/publicdemo'
shutil.copytree(root/'frontend/src',dest/'src',dirs_exist_ok=True)
shutil.copyfile(root/'frontend/index.html',dest/'index.html')
def sub(file,a,b):
 p=dest/'src'/file
 s=p.read_text(encoding='utf8')
 p.write_text(s.replace(a,b),encoding='utf8')
p=dest/'src/main.jsx'
s=p.read_text(encoding='utf8')
s=s[:s.index('async function api')]+"import {api} from './browser.js'\n\n"+s[s.index('function Exchange'):]
p.write_text(s.replace('Local mode','Browser demo').replace('Rehearsal · Fictional portfolios · For education only','AI-assisted rehearsal · Prepared proofs · Chats saved in this browser').replace('Cannot reach ANTON. Check the local server.','Unable to load this chat.'),encoding='utf8')
for a,b in [('Server processing','Browser processing'),('on the local server','in this browser'),('Browser request through receipt of the full response','Includes local storage'),('round trip','total'),('Round trip includes transport and storage.','Total time includes browser storage.'),('Rule inference','Portfolio example')]:sub('Insights.jsx',a,b)
examples={letter+goal:respond(f'Is portfolio {letter} {goal}?',[]) for letter in 'abc' for goal in GOALS}
d=dict(goals=list(GOALS),aliases=ALIASES,catalog=catalog(),examples=examples,stop=list(ENGLISH_STOP_WORDS),rows=index.rows,weights=index.matrix.toarray().tolist(),idf=index.model.idf_.tolist(),terms=index.model.get_feature_names_out().tolist())
(dest/'src/library.json').write_text(json.dumps(d),encoding='utf8')
shutil.copyfile(root/'web/browser.js',dest/'src/browser.js')

