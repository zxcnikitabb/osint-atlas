from playwright.sync_api import sync_playwright
import hashlib, json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True,locale='ru-RU',viewport={'width':360,'height':760})
 p.on('pageerror',lambda e: print(e))
 p.set_default_timeout(3000)
 p.goto('http://localhost:8112/index.html')
 assert p.locator('#searchMode').is_visible()
 p.locator('nav button').nth(1).click()
 p.fill('#day','2026-12-14');p.fill('#hour','12:32');p.click('#solar button')
 print(p.inner_text('#readings'))
 p.screenshot(path='/tmp/ui.png')
 for i in [0,2,3,4]:
  p.locator('nav button').nth(i).click()
  assert p.evaluate('document.body.scrollWidth')==360
  if i==0:
   p.fill('#rootName','Тема');p.fill('#leaf','Книга');p.click('#edges button');assert p.inner_text('#pairs')
  if i==2:
   p.route('**/interpreter*',lambda r:r.fulfill(json={'elements':[{'tags':{'name':'Test'},'lat':55,'lon':37}]}))
   p.click('#places button');p.wait_for_selector('#found a')
   p.route('**/interpreter*',lambda r:r.abort());p.click('#places button');p.wait_for_timeout(200);print(p.inner_text('#found'))
  if i==3:
   f='res/drawable/icon.png';p.set_input_files('#photo',f);p.wait_for_timeout(300);print(p.inner_text('#info'));assert hashlib.sha256(open(f,'rb').read()).hexdigest() in p.inner_text('#info')
  if i==4:
   p.select_option("#group",index=1);assert p.locator("#catalog a").get_attribute("href")=="https://www.datatrace-catalog.ru/"
   p.select_option("#group",index=0)
   p.route("https://api.crossref.org/**",lambda r:r.fulfill(json={"message":{"items":[{"title":["Луна"],"DOI":"10/test"}]}}))
   p.route("https://openlibrary.org/**",lambda r:r.fulfill(json={"docs":[{"title":"Книга","key":"/works/1"}]}))
   p.route("https://archive.org/**",lambda r:r.abort())
   p.fill('#filter','NASA');assert p.locator('#catalog a').count()==1
   p.fill('#query','Луна');p.click('#search button');assert p.locator('#links a').count()==3
   p.wait_for_selector("#results a");p.wait_for_timeout(300);assert p.locator("#results a").count()==2 and "недоступен" in p.inner_text("#results")
   p.fill("#query","");p.fill("#filter","");p.evaluate("document.querySelectorAll(\"section\")[4].scrollTop=0");p.screenshot(path="/tmp/Search.png")
 p.wait_for_timeout(400)
 session=p.context.new_cdp_session(p)
 def swipe(x1,x2,expected):
  for kind,x in [('touchStart',x1),('touchMove',(x1+x2)//2),('touchMove',x2),('touchEnd',None)]:
   session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':80}]})
  p.wait_for_timeout(450)
  assert p.locator('nav button').nth(expected).get_attribute('aria-pressed')=='true',p.url
  assert p.locator('section:visible').count()==1
 swipe(75,270,3)
 swipe(270,75,4)
 p.evaluate('[1,3,2,4,0,1].forEach(i=>document.querySelectorAll("nav button")[i].click())')
 p.wait_for_timeout(450)
 assert p.locator('section:visible').count()==1
 p.emulate_media(reduced_motion='reduce')
 p.evaluate('document.querySelectorAll("nav button")[2].click()')
 assert p.evaluate('document.getAnimations().length')==0
 print("Tabs OK")
 r=p.locator('#radius').bounding_box()
 for kind,x in [('touchStart',0.3),('touchMove',0.6),('touchMove',0.85),('touchEnd',None)]:
  session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':r['x']+x*r['width'],'y':r['y']+r['height']/2}]})
 assert p.locator('#radius').input_value()!='1000' and p.locator('#places').is_visible()
 print('Range OK')
 p.locator('nav button').nth(4).click()
 p.click('#offline summary')
 for i,s,result in [(0,'a@example.org','верный'),(0,'foo..bar@example.org','Проверьте'),(1,'+7 495 1234567','Москва'),(2,'00 00 123456','верный'),(2,'111','Нужно')]:
  p.select_option('#typeCheck',index=i);p.fill('#raw',s);p.click('#check button')
  assert result in p.inner_text('#answer'),p.inner_text('#answer')
 p.click('#wipe');p.select_option('#typeCheck',index=1)
 p.evaluate('document.querySelectorAll("section")[4].scrollTop=0')
 p.screenshot(path='/tmp/Check.png')
 p.click('#offline summary')
 p.select_option('#group',index=5)
 assert p.locator('#catalog a').count()==3
 p.locator('#catalog button').first.click()
 p.click('#search + details summary');p.check('#remember')
 p.fill('#query','Книги');p.click('#search button')
 p.reload();p.locator('nav button').nth(4).click()
 p.select_option('#group',index=6);assert p.locator('#catalog a').count()==1
 p.click('#search + details summary');assert 'Книги' in p.inner_text('#recent')
 p.click('#purge');assert not p.inner_text('#recent')
 print('Checks OK')
 p.locator('nav button').nth(1).click()
 p.fill('#hour','12:32')
 assert p.input_value('#timeline')=='752'
 p.click('#next15');assert p.input_value('#hour')=='12:47'
 p.locator('#timeline').press('End');assert p.input_value('#hour')=='23:59' and p.is_disabled('#next15')
 p.locator('#timeline').press('Home');assert p.input_value('#hour')=='00:00' and p.is_disabled('#back15')
 p.locator('nav button').nth(3).click()
 p.set_input_files('#photo',f)
 p.fill('#expected',hashlib.sha256(open(f,'rb').read()).hexdigest().upper())
 assert 'совпадают' in p.inner_text('#match')
 p.fill('#expected','0'*64);assert 'различаются' in p.inner_text('#match')
 p.fill('#expected','01');assert '64' in p.inner_text('#match')
 p.click('#clearPhoto');assert not p.inner_text('#info') and not p.input_value('#expected')
 p.set_input_files('#photo',f);p.wait_for_selector('#verify')
 print('Timeline and SHA-256 OK')
 p.locator('nav button').nth(0).click()
 p.click('#graphExport')
 graph=json.loads(p.input_value('#preview'))
 assert set(graph)=={'type','createdAt','edges'} and graph['edges']==[['Тема','Книга']]
 p.click('#closeReport')
 p.once('dialog',lambda dialog:dialog.dismiss())
 p.click('#clearGraph')
 assert p.inner_text('#pairs')
 p.once('dialog',lambda dialog:dialog.accept())
 p.click('#clearGraph')
 assert not p.inner_text('#pairs') and p.is_hidden('#graphExport')
 p.locator('nav button').nth(4).click()
 p.select_option('#searchMode','books')
 requests=[]
 p.on('request',lambda r:requests.append(r.url) if r.url.startswith('https://') else None)
 p.fill('#query','Луна')
 p.click('#search button')
 p.wait_for_selector('#results a')
 assert p.locator('#results h2').count()==1 and 'Open Library' in p.text_content('#results')
 assert len(requests)==1 and requests[0].startswith('https://openlibrary.org/')
 p.click('#pubExport')
 report=json.loads(p.input_value('#preview'))
 assert set(report)=={'createdAt','type','query','sources'}
 assert report['query']=='Луна' and len(report['sources'])==1
 assert report['sources'][0]['publications'][0]['title']=='Книга'
 with p.expect_download() as downloaded:
  p.click('#shareReport')
 assert json.loads(downloaded.value.path().read_text())==report
 p.click('#closeReport')
 p.select_option('#searchMode','pubs')
 assert p.is_hidden('#pubExport')
 assert not p.inner_text('#results')
 print('Graph and publications OK')
 for mode,host in [('articles','api.crossref.org'),('archive','archive.org')]:
  requests.clear()
  p.select_option('#searchMode',mode)
  p.click('#search button')
  p.wait_for_function("!document.querySelector('#results').textContent.includes('Поиск…')")
  assert len(requests)==1 and requests[0].startswith('https://'+host+'/')
  assert p.is_hidden('#pubExport')==(mode=='archive')
 print("JSON and source filters OK")
 p.route("https://api.ror.org/**",lambda r:r.fulfill(json={"items":[{"names":[{"types":["ror_display"],"value":"Институт науки"}],"id":"https://ror.org/056x7d368"}]}))
 for mode,count in [('org',1),('all',4),('pubs',3),('articles',1)]:
  p.select_option('#searchMode',mode)
  requests.clear()
  p.fill('#query','Исследования')
  p.click('#search button')
  p.click('#pubExport')
  report=json.loads(p.input_value('#preview'))
  assert len(requests)==len(report['sources'])==count
  if mode in ('org','all'):
   assert report['sources'][-1]['organizations'][0]['title']=='Институт науки'
  p.click('#closeReport')
 p.select_option('#searchMode','org')
 p.click('#search button')
 p.locator('#results button').first.click()
 assert p.input_value('#leaf')=='Институт науки'
 assert not p.inner_text('#pairs')
 p.click('#edges button')
 assert 'Институт науки' in p.inner_text('#pairs')
 print('ROR, mixed reports and graph OK')
