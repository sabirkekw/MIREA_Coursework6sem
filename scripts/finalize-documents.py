"""Verify pagination, copy final PDFs and preserve the original assignment page."""
from pathlib import Path
from pypdf import PdfReader,PdfWriter
import json,shutil
root=Path(__file__).resolve().parents[1]
meta=json.loads((root/'tmp/pagination.json').read_text())
for name,kind in [('explanatory-note','note'),('coursework-report','report')]:
    reader=PdfReader(root/'tmp/pdf-render'/f'{name}.pdf')
    assert len(reader.pages)==meta[kind]['pages'],'Pagination changed: rerun paginate-documents.py and rebuild'
    text='\n'.join(p.extract_text() for p in reader.pages)
    assert '{{' not in text and 'уточняется при' not in text
    assert f"{len(reader.pages)} с." in ' '.join(text.split())
for p in (root/'tmp/pdf-render').glob('*.pdf'):
    if p.name=='assignment-original.pdf':continue
    if p.name=='coursework-report.pdf':
        reader=PdfReader(p);writer=PdfWriter()
        for i,page in enumerate(reader.pages):writer.add_page(PdfReader(root/'docs/assignment-original.pdf').pages[0] if i==1 else page)
        writer.add_metadata({'/Title':'AR-рекламный плакат с активацией по QR-коду и анимацией','/Author':'[ФИО студента]'})
        with open(root/'materials'/p.name,'wb') as f:writer.write(f)
    else:shutil.copyfile(p,root/'materials'/p.name)
print('PDFs finalized; page counts and annotation verified')
