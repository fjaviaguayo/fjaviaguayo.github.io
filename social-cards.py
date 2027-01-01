"""Generate original, typography-led 1200x627 editorial social cards."""
import json,sys,tempfile
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
root,out=map(Path,sys.argv[1:3])
cards=json.load(sys.stdin)
NAVY='#172d42'; WHITE='#fcfbf8'; RED='#a32b33'; MUTED='#c8d5df'; PINK='#e3a4a7'
with tempfile.TemporaryDirectory() as temp:
    fonts={}
    for family,name in [('serif','ja-lora-regular'),('sans','ja-inter-regular'),('bold','ja-inter-bold')]:
        f=TTFont(root/(name+'.woff'));f.flavor=None
        dest=Path(temp)/(name+'.ttf');f.save(dest);f.close();fonts[family]=dest
    def font(family,size):
        return ImageFont.truetype(str(fonts[family]),size)
    def wrap(draw,text,f,max_width):
        lines=[];line=''
        for word in text.split():
            next_line=(line+' '+word).strip()
            if not line or draw.textlength(next_line,font=f)<=max_width:line=next_line
            else:lines.append(line);line=word
        if line:lines.append(line)
        return lines
    def fit(draw,text,maxwidth,maxlines,maxsize,minsize):
        for size in range(maxsize,minsize-1,-1):
            f=font('serif',size);ls=wrap(draw,text,f,maxwidth)
            if len(ls)<=maxlines and all(draw.textlength(s,font=f)<=maxwidth for s in ls):return f,ls,size
        f=font('serif',minsize);ls=wrap(draw,text,f,maxwidth)
        # The metadata retains the entire title even if an exceptionally long visual title is shortened.
        ls=ls[:maxlines]
        if len(ls)==maxlines or any(draw.textlength(s,font=f)>maxwidth for s in ls):
            for i,s in enumerate(ls):
                if i==maxlines-1 or draw.textlength(s,font=f)>maxwidth:
                    while s and draw.textlength(s+'…',font=f)>maxwidth:s=s[:-1]
                    ls[i]=s.rstrip()+'…'
        return f,ls,minsize
    for card in cards:
        im=Image.new('RGB',(1200,627),NAVY);d=ImageDraw.Draw(im)
        d.rectangle((0,0,1199,7),fill=RED)
        d.rectangle((66,49,135,118),outline='#8194a5',width=1)
        d.text((100,83),'JA',font=font('serif',32),fill=WHITE,anchor='mm')
        d.ellipse((120,100,125,105),fill=PINK)
        d.text((155,54),'Javier Aguayo',font=font('serif',31),fill=WHITE)
        d.text((157,96),'BANKING & COMPLIANCE',font=font('bold',14),fill=MUTED)
        d.line((66,143,1134,143),fill='#6a7c8b',width=1)
        category=card['category'].upper()
        cf=font('bold',18)
        while d.textlength(category,font=cf)>1068 and len(category)>1:category=category[:-1]
        d.text((66,172),category,font=cf,fill=PINK)
        f,lines,size=fit(d,card['title'],1068,4,62,39)
        step=int(size*1.23)
        region_top,region_bottom=220,496
        height=(len(lines)-1)*step+size
        y=region_top+(region_bottom-region_top-height)//2
        for i,line in enumerate(lines):
            d.text((66,y+i*step),line,font=f,fill=WHITE,anchor='lt')
        d.line((66,527,1134,527),fill='#6a7c8b',width=1)
        d.text((66,554),'javieraguayo.net',font=font('sans',20),fill=MUTED)
        d.text((1134,554),'Independent perspectives',font=font('sans',20),fill=MUTED,anchor='ra')
        im.save(out/card['file'],format='JPEG',quality=91,optimize=True,subsampling=0)
print('Generated',len(cards),'1200 × 627 editorial social cards.')
