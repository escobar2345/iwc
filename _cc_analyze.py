import re
from bs4 import BeautifulSoup
html = open(r'C:\Users\Admin\Downloads\Miro-Fish-main\_cc_probe.html', encoding='utf-8', errors='ignore').read()
soup = BeautifulSoup(html, 'lxml')
cards = soup.select('li.course-list-course')
print('CARDS:', len(cards))
h = re.sub(r'\s+', ' ', str(cards[0]))
print(h[:5500])
