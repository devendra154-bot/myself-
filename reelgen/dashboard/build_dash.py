# Builds index.html from page.html (plan, styles list, hot-reload script)
import json
old=open('index.html').read()
i=old.index('<script type="module">const h=self.claude?.hot');hot=old[i:old.index('</script>',i)+9]
s=open('page.html').read()
plan=json.dumps(json.load(open('plan.json')),ensure_ascii=False).replace('<','\\u003c')
st=json.dumps([{k:x[k] for k in('id','name','ref')} for x in json.load(open('../styles.json'))],ensure_ascii=False).replace('<','\\u003c')
open('index.html','w').write(s.replace('__PLAN__',plan).replace('__STYLES__',st).replace('HOTSCRIPT',hot))
