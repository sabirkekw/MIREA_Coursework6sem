"""Read rendered PDFs to resolve the static, editable table of contents."""
from pathlib import Path
from pypdf import PdfReader
import json,re
root=Path(__file__).resolve().parents[1]
headings=[line.lstrip('# ').strip() for line in (root/'docs/explanatory-note.md').read_text().splitlines() if line.startswith('#')]
data={}
for kind,name in [('note','explanatory-note'),('report','coursework-report')]:
    reader=PdfReader(root/'tmp/pdf-render'/f'{name}.pdf');texts=[' '.join(page.extract_text().split()) for page in reader.pages]
    mapping={}
    for heading in headings:
        found=[n+1 for n,text in enumerate(texts) if heading in text]
        if found:mapping[heading]=found[-1]
    data[kind]={'pages':len(reader.pages),'headings':mapping}
(root/'tmp/pagination.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
print(json.dumps(data,ensure_ascii=False,indent=2))
