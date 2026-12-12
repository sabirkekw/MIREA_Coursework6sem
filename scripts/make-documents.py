"""Build native DOCX documents from the project's reviewed source text.

Usage: python scripts/make-documents.py
Optional: run scripts/paginate-documents.py after PDF conversion, then rebuild.
Dependencies: python-docx, Pillow, pypdf. Fonts: Times New Roman and Arial.
"""
from pathlib import Path
import json,re,shutil
from docx import Document
from docx.shared import Mm,Pt,Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH,WD_BREAK,WD_TAB_ALIGNMENT,WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'materials'; OUT.mkdir(exist_ok=True)
FIG=ROOT/'docs/figures';FIG.mkdir(exist_ok=True)
FONTS=Path('/System/Library/Fonts/Supplemental')
def diagram(name,boxes,links,size):
    im=Image.new('RGB',size,'white');d=ImageDraw.Draw(im);font=ImageFont.truetype(str(FONTS/'Arial.ttf'),29)
    for x,y,w,h,lines in boxes:
        d.rounded_rectangle((x,y,x+w,y+h),radius=12,fill='#edf1f7',outline='#34445a',width=3)
        lines=lines.split('\n');start=y+(h-len(lines)*36)/2
        for i,line in enumerate(lines):d.text((x+w/2,start+i*36),line,font=font,fill='#152235',anchor='mt')
    for x1,y1,x2,y2 in links:
        d.line((x1,y1,x2,y2),fill='#34445a',width=4)
        import math
        a=math.atan2(y2-y1,x2-x1);r=14
        d.polygon([(x2,y2),(x2-r*math.cos(a-.5),y2-r*math.sin(a-.5)),(x2-r*math.cos(a+.5),y2-r*math.sin(a+.5))],fill='#34445a')
    im.save(FIG/name)
diagram('flow.png',[(40,30,340,100,'Плакат\nQR-код'),(470,30,340,100,'Браузер\nСтраница AR'),(900,30,340,100,'Кнопка запуска\nРазрешение камеры'),(900,230,340,100,'Видеопоток\nПоиск «Сатурн»'),(470,230,340,100,'Маркер найден\nПоказ сцены'),(40,230,340,100,'Управление\nанимацией')],[(380,80,470,80),(810,80,900,80),(1070,130,1070,230),(900,280,810,280),(470,280,380,280)],(1280,380))
diagram('architecture.png',[(30,30,350,105,'GitHub Pages\nHTML, JS, CSS, файлы'),(500,30,350,105,'Интерфейс\nhome.js / ar.js'),(970,30,350,105,'Геометрия\nscene.js'),(30,250,350,105,'Камера\ngetUserMedia → video'),(500,250,350,105,'AR.js\nПоложение «Сатурн»'),(970,250,350,105,'Three.js\nСцена поверх видео')],[(380,83,500,83),(850,83,970,83),(675,135,675,250),(380,303,500,303),(850,303,970,303),(1145,135,1145,250)],(1350,400))

def set_font(style,size=14,bold=False):
    style.font.name='Times New Roman';style.font.size=Pt(size);style.font.bold=bold;style.font.color.rgb=None
    rpr=style.element.get_or_add_rPr();fonts=rpr.find(qn('w:rFonts'))
    if fonts is not None:
        for attr in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:fonts.attrib.pop(qn('w:'+attr),None)
        for attr in ['ascii','hAnsi','eastAsia','cs']:fonts.set(qn('w:'+attr),'Times New Roman')
def document(first_hidden=False):
    doc=Document();s=doc.sections[0];s.page_width=Mm(210);s.page_height=Mm(297);s.left_margin=Mm(30);s.right_margin=Mm(10);s.top_margin=Mm(20);s.bottom_margin=Mm(20);s.footer_distance=Mm(10)
    normal=doc.styles['Normal'];set_font(normal);pf=normal.paragraph_format;pf.line_spacing=1.5;pf.first_line_indent=Cm(1.25);pf.space_after=Pt(0);pf.widow_control=True
    for style in ['Heading 1','Heading 2','Heading 3']:
        st=doc.styles[style];set_font(st,14,True);st.paragraph_format.first_line_indent=Cm(1.25);st.paragraph_format.space_before=Pt(12);st.paragraph_format.space_after=Pt(6);st.paragraph_format.line_spacing=1.5;st.paragraph_format.keep_with_next=True
    s.different_first_page_header_footer=first_hidden
    p=s.footer.paragraphs[0];p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.first_line_indent=0
    f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');p._p.append(f)
    doc.core_properties.author='[ФИО студента]';doc.core_properties.title='AR-рекламный плакат с активацией по QR-коду и анимацией';doc.core_properties.subject='Курсовая работа';doc.core_properties.language='ru-RU'
    return doc
def para(doc,text,center=False,bold=False,size=None):
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.JUSTIFY
    if center:p.paragraph_format.first_line_indent=0
    r=p.add_run(text);r.bold=bold
    if size:r.font.size=Pt(size)
    return p
def title(doc):
    for text in ['МИНОБРНАУКИ РОССИИ','Федеральное государственное бюджетное образовательное учреждение высшего образования','«МИРЭА — Российский технологический университет»','РТУ МИРЭА']:
        p=para(doc,text,True,bold=text in ['МИНОБРНАУКИ РОССИИ','РТУ МИРЭА'],size=12);p.paragraph_format.line_spacing=1
    para(doc,'Институт информационных технологий (ИТ)\nКафедра игровой индустрии (ИИ)',True,size=12)
    p=para(doc,'КУРСОВАЯ РАБОТА',True,True,16);p.paragraph_format.space_before=Pt(22)
    para(doc,'по дисциплине «Разработка кроссплатформенных приложений дополненной реальности»',True,size=12)
    para(doc,'Профиль: [профиль подготовки]\nНаправление: [код и наименование направления]',size=12)
    p=para(doc,'Тема: «AR-рекламный плакат с активацией по QR-коду и анимацией»',True,True);p.paragraph_format.space_before=Pt(12);p.paragraph_format.space_after=Pt(15)
    for p in doc.paragraphs:
        if p.alignment==WD_ALIGN_PARAGRAPH.JUSTIFY:p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    for text in ['Студент: [ФИО студента]','Группа: [номер группы]','Руководитель: [ФИО, должность руководителя]','Работа представлена к защите: [дата]','Подпись студента: ____________________','Работа допущена к защите: [дата]','Подпись руководителя: ________________','Оценка по итогам защиты: ______________','Комиссия: [ФИО, должности и подписи преподавателей]']:
        p=para(doc,text,size=12);p.paragraph_format.line_spacing=1.25;p.paragraph_format.space_after=Pt(5)
    p=para(doc,'Москва, [год]',True,size=12);p.paragraph_format.space_before=Pt(18)
def assignment(doc):
    p=doc.add_paragraph();p.paragraph_format.first_line_indent=0;p.paragraph_format.line_spacing=1;p.paragraph_format.space_after=0
    p.add_run().add_picture(str(ROOT/'tmp/sources/assignment.png'),width=Cm(17))
def table(doc,caption,rows):
    p=para(doc,caption);p.paragraph_format.first_line_indent=0;p.paragraph_format.keep_with_next=True
    t=doc.add_table(rows=0,cols=len(rows[0]));t.style='Table Grid';t.autofit=False
    widths=[17/len(rows[0])]*len(rows[0])
    for idx,row in enumerate(rows):
        cells=t.add_row().cells
        for n,text in enumerate(row):
            cells[n].width=Cm(widths[n]);p=cells[n].paragraphs[0];p.paragraph_format.first_line_indent=0;p.paragraph_format.line_spacing=1;p.paragraph_format.space_after=Pt(4);p.paragraph_format.space_before=Pt(4);p.paragraph_format.keep_with_next=idx==0
            r=p.add_run(text);r.font.size=Pt(12);r.bold=idx==0
        trpr=t.rows[-1]._tr.get_or_add_trPr();cant=OxmlElement('w:cantSplit');trpr.append(cant)
        if idx==0:
            repeat=OxmlElement('w:tblHeader');trpr.append(repeat)
    doc.add_paragraph().paragraph_format.space_after=0
def content(doc,kind):
    pagemap={};meta={}
    m=ROOT/'tmp/pagination.json'
    if m.exists():meta=json.loads(m.read_text()).get(kind,{});pagemap=meta.get('headings',{})
    source=(ROOT/'docs/explanatory-note.md').read_text();lines=source.splitlines();heads=[l[2:] for l in lines if l.startswith('# ') and l not in ['# Аннотация','# Содержание']]
    stats=f"Объем {'отчета' if kind=='report' else 'пояснительной записки'} — {meta.get('pages','уточняется при окончательной верстке')} с.; 5 рисунков, 5 таблиц, 2 приложения и 9 источников."
    i=0
    while i<len(lines):
        line=lines[i].strip();i+=1
        if not line:continue
        if line.startswith('# '):
            name=line[2:]
            if name!='Аннотация':doc.add_page_break()
            heading=doc.add_heading(name,1);heading.paragraph_format.space_before=Pt(0)
        elif line.startswith('## '):doc.add_heading(line[3:],2)
        elif line=='{{TOC}}':
            p=doc.add_paragraph();p.paragraph_format.first_line_indent=0;p.paragraph_format.line_spacing=1.3;p.paragraph_format.tab_stops.add_tab_stop(Cm(16.5),WD_TAB_ALIGNMENT.RIGHT,WD_TAB_LEADER.DOTS);p.add_run('Аннотация\t'+('3' if kind=='report' else '1'))
            for name in heads:
                p=doc.add_paragraph();p.paragraph_format.first_line_indent=0;p.paragraph_format.line_spacing=1.3;p.paragraph_format.tab_stops.add_tab_stop(Cm(16.5),WD_TAB_ALIGNMENT.RIGHT,WD_TAB_LEADER.DOTS)
                p.add_run(name+'\t'+str(pagemap.get(name,'—')))
                for sub in [l[3:] for l in lines if l.startswith('## ') and name[0].isdigit() and l[3:].startswith(name[0]+'.')]:
                    p=doc.add_paragraph();p.paragraph_format.first_line_indent=Cm(.6);p.paragraph_format.line_spacing=1.15;p.paragraph_format.tab_stops.add_tab_stop(Cm(16.5),WD_TAB_ALIGNMENT.RIGHT,WD_TAB_LEADER.DOTS);p.add_run(sub+'\t'+str(pagemap.get(sub,'—')))
        elif line.startswith('@table '):
            number,caption=line[7:].split(' | ',1);rows=[]
            while i<len(lines) and lines[i].strip()!='@endtable':rows.append(lines[i].split(' | '));i+=1
            i+=1;table(doc,f'Таблица {number} — {caption}',rows)
        elif line.startswith('@figure '):
            file,caption=line[8:].split(' | ',1);p=doc.add_paragraph();p.paragraph_format.first_line_indent=0;p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.keep_with_next=True
            im=Image.open(ROOT/file);width=min(17,18*im.width/im.height);p.add_run().add_picture(str(ROOT/file),width=Cm(width));p=para(doc,caption,True);p.paragraph_format.space_after=Pt(10)
        elif line.startswith('@formula '):
            p=para(doc,line[9:],True);p.paragraph_format.space_before=Pt(14);p.paragraph_format.space_after=Pt(14)
        else:para(doc,line.replace('{{STATS}}',stats))
    return doc

doc=document(True);title(doc);doc.save(OUT/'title-template.docx')
doc=document(True)
for text in ['[Должность и ФИО адресата]','[Наименование кафедры и института]','От студента [ФИО]','Группа [группа], курс [курс]','Контакт: [контакт для связи]']:
    p=para(doc,text);p.alignment=WD_ALIGN_PARAGRAPH.RIGHT;p.paragraph_format.first_line_indent=0
p=para(doc,'Заявление',True,True);p.paragraph_format.space_before=Pt(35)
para(doc,'Прошу утвердить мне тему курсовой работы по дисциплине «[наименование дисциплины]» образовательной программы «[код и наименование программы]»: «[тема курсовой работы]».')
para(doc,'Приложение: лист задания на курсовую работу.')
for text in ['Студент: __________________ / [ФИО] /','Дата: [дата]','Руководитель: _____________ / [ФИО, должность] /','Дата: [дата]','Утверждаю: _______________ / [ФИО, должность] /','Дата: [дата]']:
    p=para(doc,text);p.paragraph_format.space_before=Pt(18)
doc.save(OUT/'application-template.docx')
doc=document(True);assignment(doc);doc.save(OUT/'assignment-original.docx');shutil.copyfile(ROOT/'docs/assignment-original.pdf',OUT/'assignment-original.pdf')
doc=document(False);content(doc,'note');doc.save(OUT/'explanatory-note.docx')
doc=document(True);title(doc);doc.add_page_break();assignment(doc);doc.add_page_break();content(doc,'report');doc.save(OUT/'coursework-report.docx')
print('Created 5 DOCX files')
