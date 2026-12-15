# Optional developer smoke test; Python Playwright and Chromium required.
import json, os, subprocess, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
(root/'reports/phase6').mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
    env=dict(os.environ, VAULT_DATA_DIR=temp, PORT='4176')
    server=subprocess.Popen(['node','web/server.mjs'],cwd=root,env=env)
    try:
        time.sleep(1)
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':1440,'height':900}); errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto('http://127.0.0.1:4176');page.get_by_role('heading',name='Inventory overview').wait_for()
            page.locator('header a').click();page.locator('#file').set_input_files({'name':'synthetic.ini','mimeType':'application/json','buffer':json.dumps({'version':3.02,'modName':'Invent-O-Matic-Extractor','characterInventories':{'Synthetic character':{'playerInventory':[{'text':'Railway Rifle','filterFlag':4,'count':1,'numLegendaryStars':0}],'stashInventory':[]}}}).encode()})
            page.get_by_role('button',name='Confirm import').click();page.get_by_role('heading',name='Inventory overview').wait_for();page.get_by_text('Evaluated equipment',exact=True).wait_for();page.screenshot(path=str(root/'reports/phase6/dashboard-synthetic.png'))
            page.get_by_role('link',name='Weapons',exact=True).click();page.get_by_role('button',name='Railway Rifle').click();page.get_by_role('dialog').wait_for();page.get_by_role('button',name='Close').click();page.locator('#search').fill('nonexistent');page.get_by_text('0 records · 0 selected').wait_for();page.locator('#search').fill('Railway');page.screenshot(path=str(root/'reports/phase6/weapons-synthetic.png'))
            for name in ['Armor','Recommendations','Build Advisor','Community Database','Import History','Settings']:
                page.get_by_role('link',name=name,exact=True).click();page.get_by_role('heading',name=name,exact=True).wait_for()
            page.locator('#theme').select_option('light');assert page.locator('body').get_attribute('class')=='light';page.set_viewport_size({'width':650,'height':900});page.get_by_role('link',name='Dashboard',exact=True).click();page.get_by_role('heading',name='Inventory overview').wait_for();page.screenshot(path=str(root/'reports/phase6/dashboard-light-small-synthetic.png'));assert not errors,errors
            browser.close();print('Browser smoke: PASS')
    finally:
        server.terminate();server.wait()
