"""Generate printable vector artwork and a QR code using ReportLab (no network)."""
from pathlib import Path
from math import sin, cos
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'materials'; OUT.mkdir(exist_ok=True)
FONT=Path('/System/Library/Fonts/Supplemental')
pdfmetrics.registerFont(TTFont('Poster',str(FONT/'Arial.ttf')))
pdfmetrics.registerFont(TTFont('PosterBold',str(FONT/'Arial Bold.ttf')))
URL='https://sabirkekw.github.io/MIREA_Coursework6sem/ar.html'
c=canvas.Canvas(str(OUT/'poster.pdf'),pagesize=A4)
c.setTitle('ОРБИТА — рекламный AR-плакат')
w,h=A4
c.setFillColor(HexColor('#10121b'));c.rect(0,0,w,h,fill=1,stroke=0)
def text(x,y,s,size=12,color='#ffffff',bold=False):
    c.setFillColor(HexColor(color));c.setFont('PosterBold' if bold else 'Poster',size);c.drawString(x,y,s)
text(38,795,'ВЫСТАВКА КОСМОСА / WEB AR',10,'#c4c6cf')
text(38,703,'ОРБИТА',86,'#d5fc80',True)
text(42,662,'Космос становится ближе.',22)
text(42,635,'Оживите этот плакат с помощью смартфона.',12,'#bfc1c9')
for i in range(34):
    x=40+(i*137)%510;y=350+(i*79)%250
    c.setFillColor(HexColor('#ffffff' if i%3 else '#f3a9d8'));c.circle(x,y,1+(i%3)*.4,fill=1,stroke=0)
c.setStrokeColor(HexColor('#545b76'));c.setLineWidth(1);c.ellipse(80,355,530,530,stroke=1,fill=0)
c.setFillColor(HexColor('#d5fc80'));c.circle(300,474,100,fill=1,stroke=0)
c.setStrokeColor(HexColor('#a2c15c'));c.setLineWidth(.7)
for i in range(1,6):c.ellipse(300-100*sin(i*.27),374,300+100*sin(i*.27),574,stroke=1,fill=0)
c.saveState();c.translate(300,474);c.rotate(-18);c.setStrokeColor(HexColor('#f3a9d8'));c.setLineWidth(14);c.ellipse(-154,-34,154,34,stroke=1,fill=0);c.restoreState()
c.setFillColor(HexColor('#f0eee6'));c.roundRect(468,400,24,24,3,fill=1,stroke=0)
c.setFillColor(HexColor('#8583cf'));c.rect(435,405,28,14,fill=1,stroke=0);c.rect(497,405,28,14,fill=1,stroke=0)
text(42,304,'СКАНИРУЙТЕ. НАВЕДИТЕ. ИССЛЕДУЙТЕ.',13,'#d5fc80',True)
# Large white fields retain the QR quiet zone and the Hiro white border.
c.setFillColor(white);c.roundRect(38,94,152,172,8,fill=1,stroke=0)
qr=QrCodeWidget(URL,barLevel='M');x0,y0,x1,y1=qr.getBounds();drawing=Drawing(134,134,transform=[134/(x1-x0),0,0,134/(y1-y0),0,0]);drawing.add(qr);renderPDF.draw(drawing,c,47,123)
text(54,107,'1. ОТКРОЙТЕ AR',10,'#10121b',True)
c.setFillColor(white);c.roundRect(405,94,152,172,8,fill=1,stroke=0)
c.drawImage(str(ROOT/'assets/hiro.png'),414,123,134,134)
text(418,107,'2. НАВЕДИТЕ СЮДА',9,'#10121b',True)
text(213,226,'Без установки',12)
text(213,205,'приложения.',12)
text(213,171,'Разрешите камеру',10,'#bfc1c9')
text(213,154,'и найдите Hiro.',10,'#bfc1c9')
text(38,60,'Учебный проект. Вымышленная выставка. РТУ МИРЭА, 2026.',9,'#a7aab8')
text(38,42,'sabirkekw.github.io/MIREA_Coursework6sem',9,'#a7aab8')
c.save()
print(OUT/'poster.pdf')
