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
c.setTitle('АСТЕРИОН — рекламная афиша планетария')
w,h=A4
c.setFillColor(HexColor('#10121b'));c.rect(0,0,w,h,fill=1,stroke=0)
def text(x,y,s,size=12,color='#ffffff',bold=False):
    c.setFillColor(HexColor(color));c.setFont('PosterBold' if bold else 'Poster',size);c.drawString(x,y,s)
text(38,797,'ПЛАНЕТАРИЙ / ПОЛНОКУПОЛЬНОЕ ШОУ / 6+',11,'#c4c6cf')
text(36,722,'АСТЕРИОН',64,'#d5fc80',True)
text(38,683,'Путешествие к Сатурну',27)
text(38,655,'45 минут под звёздным куполом. Космос ближе, чем кажется.',11,'#bfc1c9')
for i in range(28):
    x=40+(i*137)%510;y=430+(i*79)%190
    c.setFillColor(HexColor('#ffffff' if i%3 else '#f3a9d8'));c.circle(x,y,1+(i%3)*.4,fill=1,stroke=0)
c.setStrokeColor(HexColor('#545b76'));c.setLineWidth(1);c.ellipse(90,440,510,550,stroke=1,fill=0)
c.setFillColor(HexColor('#d5fc80'));c.circle(300,525,78,fill=1,stroke=0)
c.setStrokeColor(HexColor('#a2c15c'));c.setLineWidth(.7)
for i in range(1,6):c.ellipse(300-78*sin(i*.27),447,300+78*sin(i*.27),603,stroke=1,fill=0)
c.saveState();c.translate(300,525);c.rotate(-18);c.setStrokeColor(HexColor('#f3a9d8'));c.setLineWidth(12);c.ellipse(-130,-29,130,29,stroke=1,fill=0);c.restoreState()
c.setFillColor(HexColor('#f0eee6'));c.roundRect(454,466,21,21,3,fill=1,stroke=0)
c.setFillColor(HexColor('#8583cf'));c.rect(424,471,25,12,fill=1,stroke=0);c.rect(480,471,25,12,fill=1,stroke=0)
text(38,399,'КАЖДЫЙ ДЕНЬ: 12:00 / 15:00 / 18:00',20,'#d5fc80',True)
text(38,374,'Взрослый — 900 руб.     Детский (6–14 лет) — 600 руб.',14)
c.setFillColor(white);c.roundRect(38,167,152,172,8,fill=1,stroke=0)
qr=QrCodeWidget(URL,barLevel='M');x0,y0,x1,y1=qr.getBounds();drawing=Drawing(134,134,transform=[134/(x1-x0),0,0,134/(y1-y0),0,0]);drawing.add(qr);renderPDF.draw(drawing,c,47,196)
text(54,180,'1. ОТКРОЙТЕ AR',10,'#10121b',True)
c.setFillColor(white);c.roundRect(405,167,152,172,8,fill=1,stroke=0)
c.drawImage(str(ROOT/'assets/asterion-marker.png'),414,196,134,134)
text(418,180,'2. НАВЕДИТЕ СЮДА',9,'#10121b',True)
text(211,297,'Оживите афишу',13,'#d5fc80',True)
text(211,274,'перед посещением.',11)
text(211,239,'Разрешите камеру',10,'#bfc1c9')
text(211,221,'и найдите планету.',10,'#bfc1c9')
text(38,137,'БРОНЬ: booking@asterion.example',14,'#d5fc80',True)
text(38,115,'+7 (000) 123-45-67     hello@asterion.example',11)
text(38,91,'г. Звездоград, проспект Туманностей, 12',13)
text(38,71,'Вход с площади Комет. Ежедневно 11:00–21:00.',10,'#bfc1c9')
text(38,39,'Учебный макет. Планетарий, адрес, цены и контакты вымышлены.',9,'#a7aab8')
text(38,23,'sabirkekw.github.io/MIREA_Coursework6sem',8,'#a7aab8')
c.save()
print(OUT/'poster.pdf')
