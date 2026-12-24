import json,csv,hashlib
from pathlib import Path
from PIL import Image,ImageStat
import numpy as np
root=Path('delivery')
subjects={'kukkapenkki':('Kukkapenkki','Miansari66','Flower_Bed.JPG',1.0),'kaupunkikatu':('Kaupunkikatu','Eduardo Arcos','Quaint_City_Streets_(Unsplash).jpg',1.12),'kahvikuppi':('Kahvikuppi ikkunan vieressä','Matt Hoffman','Urban_Silence_(Unsplash).jpg',1.40),'koira':('Koira nurmikolla','Razvan Antonescu','Blonde_dog_in_grass_(Unsplash).jpg',1.15),'vuori':('Vuoristomaisema','Andy Fitzsimon','Sunny_Canadian_mountain_ridge_(Unsplash).jpg',1.0)}
effects={'alivalotus':('Valotus',{'exposureEV':-2}),'ylivalotus':('Valotus',{'exposureEV':2}),'kylma':('Valkotasapaino',{'linearRGB':[.819,1.024,1.270]}),'lammin':('Valkotasapaino',{'linearRGB':[1.187,.973,.710]}),'kyllainen':('Kylläisyys',{'hslSaturationScale':1.65}),'harmaa':('Kylläisyys',{'hslSaturationScale':.25})}
manifest={'schemaVersion':1,'title':'Visual Academy: Valotus ja väri','sourceType':'CC0 real photographs','referenceVariant':'ennen','formats':{'jpg-3000':{'width':3000,'height':2000},'webp-1200':{'width':1200,'height':800}},'subjects':[],'exercises':[]}
def path(s,t,fmt='webp-1200'):
 return f'{fmt}/{s}-{t}.'+('webp' if fmt.startswith('webp') else 'jpg')
rows=[]
for s,(label,author,filename,gain) in subjects.items():
 manifest['subjects'].append(dict(id=s,label=label,author=author,license='CC0-1.0',source='https://commons.wikimedia.org/wiki/File:'+filename,baseExposureGain=gain))
 for t in ['ennen',*effects]:
  for fmt,dim in [('jpg-3000',(3000,2000)),('webp-1200',(1200,800))]:
   f=root/path(s,t,fmt)
   with Image.open(f) as im:
    assert im.size==dim and im.mode=='RGB',(f,im.size,im.mode)
    assert not im.getexif(),f
    assert not im.info.get('xmp'),f
    im.load()
    # Metrics from actual decoded output; no image editing.
    a=np.asarray(im).astype(np.float32)/255
    l=a@np.array([.2126,.7152,.0722],dtype=np.float32)
    sat=(a.max(2)-a.min(2))/np.maximum(a.max(2),1e-6)
    row=dict(subject=s,variant=t,format=fmt,width=dim[0],height=dim[1],mean_luma=round(float(l.mean()),5),mean_saturation=round(float(sat.mean()),5),white_clip_pct=round(float((a.min(2)>=254/255).mean()*100),3),any_channel_clip_pct=round(float((a.max(2)>=254/255).mean()*100),3),black_clip_pct=round(float((a.max(2)<=1/255).mean()*100),3),bytes=f.stat().st_size,sha256=hashlib.sha256(f.read_bytes()).hexdigest())
    rows.append(row)
  if t!='ennen':
   label2,params=effects[t]
   manifest['exercises'].append(dict(id=s+'-'+t,subject=s,skill=label2,variant=t,params=params,input=path(s,t),reference=path(s,'ennen'),masterInput=path(s,t,'jpg-3000'),masterReference=path(s,'ennen','jpg-3000'),clippingPossible=t in ['ylivalotus','kyllainen','lammin','kylma']))
for fmt in manifest['formats']:
 for s in subjects:
  d={r['variant']:r for r in rows if r['subject']==s and r['format']==fmt}
  assert d['alivalotus']['mean_luma']<d['ennen']['mean_luma']<d['ylivalotus']['mean_luma'],(s,fmt,d)
  assert d['harmaa']['mean_saturation']<d['ennen']['mean_saturation']<d['kyllainen']['mean_saturation'],(s,fmt,d)
  assert len({r['sha256'] for r in d.values()})==7
print('PASS: 70 decodable assets, correct dimensions, no EXIF/XMP, 30 pairs, distinct hashes, exposure and saturation ordering.')
(root/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
with (root/'quality.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
