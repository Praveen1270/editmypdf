"""Build fictional examples with ReportLab, Pillow and Poppler. Run from project root."""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from random import Random
from reportlab.pdfgen.canvas import Canvas
from PIL import Image

root = Path('public/examples')
root.mkdir(exist_ok=True)
rng = Random(45)

def document(name):
    pdf = Canvas(str(root / (name + '.pdf')), pagesize=(595, 842), invariant=True)
    pdf.setTitle('EditMyPDF sample / ' + name)
    return pdf

def line(y, text, size=13, color='#23334A', bold=False):
    pdf.setFillColor(color)
    pdf.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    pdf.drawString(54, y, text)

def frame(label):
    line(775, label, 11, '#007666', True)
    pdf.setStrokeColor('#9AB4BA')
    pdf.line(54, 753, 540, 753)
    pdf.line(54, 90, 540, 90)
    line(60, 'EDITMYPDF    /    FICTIONAL EXAMPLE                                        FOR PRACTICE ONLY', 10, '#007666', True)

pdf = document('sample-cv')
frame('CURRICULUM VITAE     /     DESIGN')
line(682, 'Mira Sen', 38, bold=True)
line(629, 'Product Desginer', 22)
line(585, 'Pune, India     /     mira@example.org')
for y, title, a, b in [
    (497, 'PROFILE', 'I design mobile forms for people applying for local services.', 'My work includes interviews, prototypes and usability testing.'),
    (368, 'EXPERIENCE', 'Field Studio    /    Junior designer    /    2023 - 2026', 'Designed a multilingual appointment form for public libraries.'),
    (239, 'EDUCATION', 'Design Institute    /    Bachelor of Design    /    2023', 'Final project: a large-print map of local bus connections.')]:
    line(y, title, 11, '#007666', True)
    line(y-36, a)
    line(y-59, b)
pdf.save()

with TemporaryDirectory() as d:
    run(['pdftoppm','-singlefile','-scale-to','2200','-gray',str(root/'sample-cv.pdf'),d+'/page'],check=True)
    page = Image.open(d+'/page.pgm')
    # Add repeatable light paper grain for a simulated scan.
    page = Image.frombytes('L', page.size, bytes(max(0, x-(n%13)) for x,n in zip(page.tobytes(),rng.randbytes(page.width*page.height))))
    page.save(d+'/scan.jpg',quality=96)
    pdf = document('sample-scan')
    pdf.drawImage(d+'/scan.jpg',0,0,595,842)
    pdf.save()

for month in ['January','February']:
    pdf = document('statement-'+month.lower())
    frame('SAMPLE STATEMENT     /     '+month.upper())
    line(675,month+' activity',30,bold=True)
    line(610,'Opening balance                                  INR  1,500')
    line(565,'Stationery                                             INR    -200')
    line(520,'Reimbursement                                   INR   +200')
    line(445,'Closing balance                                  INR  1,500',bold=True)
    pdf.save()

pdf = document('sample-text')
for i in range(180):
    frame('TEST DATA     /     INVENTORY                                      PAGE %03d OF 180' % (i+1))
    for j in range(48):
        line(726-13*j, 'Batch %05d     ' % (48*i+j+1) + '   '.join(rng.randbytes(6).hex().upper() for _ in range(5)), 9)
    pdf.showPage()
pdf.save()
