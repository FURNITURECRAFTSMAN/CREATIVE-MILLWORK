import bpy, sys, math, random, os, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
I=0.0254
COL=dict(paint="#f1f0ea",melamine="#fbfbfb",laminate="#a9afb6",maple="#dfc08c",redoak="#c08650",cherry="#8f4428",whiteoak="#c4a06c",walnut="#5e3d25")
WOOD={'maple':(.10,1.0),'redoak':(.34,1.5),'cherry':(.16,1.0),'whiteoak':(.28,1.4),'walnut':(.36,1.1)}
def lin(h,k=1):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return [min(1,(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)*k) for x in v]+[1]
M={}
def mat(name,col,rough=.45,metal=0,**kw):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=lin(col) if isinstance(col,str) else col; b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    M[name]=m; return m
def wood(kind,horiz=False,k=1,real=False):
    key=f"w{kind}{horiz}{k}{real}"
    if key in M: return M[key]
    m=bpy.data.materials.new(key); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; b=N["Principled BSDF"]
    tc=N.new("ShaderNodeTexCoord"); oi=N.new("ShaderNodeObjectInfo"); add=N.new("ShaderNodeVectorMath"); add.operation='ADD'; mul=N.new("ShaderNodeVectorMath"); mul.operation='SCALE'; mul.inputs[3].default_value=7
    comb=N.new("ShaderNodeCombineXYZ"); [L.new(oi.outputs["Random"],comb.inputs[i]) for i in range(3)]; L.new(comb.outputs[0],mul.inputs[0]); L.new(tc.outputs["Object"],add.inputs[0]); L.new(mul.outputs[0],add.inputs[1])
    def noise(scale,det,dist=0,st=9):
        mp=N.new("ShaderNodeMapping"); s=(1/st,1,1) if horiz else (1,1,1/st); mp.inputs["Scale"].default_value=[x*scale for x in s]; L.new(add.outputs[0],mp.inputs[0]); n=N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=1; n.inputs["Detail"].default_value=det; n.inputs["Roughness"].default_value=.6; n.inputs["Distortion"].default_value=dist; L.new(mp.outputs[0],n.inputs["Vector"]); return n
    def bands(n,q):
        ma=N.new("ShaderNodeMath"); ma.operation='MULTIPLY'; ma.inputs[1].default_value=q; L.new(n.outputs[0],ma.inputs[0]); fr=N.new("ShaderNodeMath"); fr.operation='PINGPONG'; fr.inputs[1].default_value=1; L.new(ma.outputs[0],fr.inputs[0]); return fr
    def aov(name,sock=None,val=None):
        a=N.new("ShaderNodeOutputAOV"); a.aov_name=name
        if sock is not None: L.new(sock,a.inputs["Value"])
        else: a.inputs["Value"].default_value=val
    n2=noise(210,3,.2,26); n1=bands(noise(15,3,.5,13),11); n3=noise(9,4,.8,8)
    if real:
        mx=N.new("ShaderNodeMix"); mx.data_type='FLOAT'; mx.inputs[0].default_value=.5; L.new(n1.outputs[0],mx.inputs[2]); L.new(n2.outputs[0],mx.inputs[3]); cr=N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color=lin("#2f1d11"); cr.color_ramp.elements[1].color=lin("#5d3e27"); L.new(mx.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value=(.7,.7,.7,1); aov("mask",val=1); aov("bands",n1.outputs[0]); aov("fine",n2.outputs[0]); aov("cloud",n3.outputs[0]); aov("rnd",oi.outputs["Random"]); aov("k",val=k)
    b.inputs["Roughness"].default_value=.4; M[key]=m; return m
OBJ=[]
def mesh(v,f,m,bev=.0,smooth=False,sub=0):
    me=bpy.data.meshes.new("m"); me.from_pydata([[c*I for c in p] for p in v],[],f); me.update(); o=bpy.data.objects.new("o",me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if bev: b=o.modifiers.new("b","BEVEL"); b.width=bev*I; b.segments=2; b.limit_method='ANGLE'; b.harden_normals=False
    if smooth: [setattr(p,'use_smooth',True) for p in me.polygons]
    OBJ.append(o); return o
def box(x,y,z,w,d,h,m,bev=.06):   # x right, y back, z up
    if min(w,d,h)<=0: return
    c=(x+w/2,y+d/2,z+h/2); a=[(-w/2,-d/2,-h/2),(w/2,-d/2,-h/2),(w/2,d/2,-h/2),(-w/2,d/2,-h/2),(-w/2,-d/2,h/2),(w/2,-d/2,h/2),(w/2,d/2,h/2),(-w/2,d/2,h/2)]
    o=mesh(a,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,min(bev,min(w,d,h)*.3)); o.location=[q*I for q in c]; return o
def tube(pts,r,m,cyl=False):
    cu=bpy.data.curves.new("c",'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r*I; cu.bevel_resolution=4; cu.use_fill_caps=True; s=cu.splines.new('POLY' if cyl else 'BEZIER')
    P=s.points if cyl else s.bezier_points; P.add(len(pts)-1)
    for p,q in zip(P,pts):
        if cyl: p.co=[c*I for c in q]+[1]
        else: p.co=[c*I for c in q]; p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new("c",cu); bpy.context.collection.objects.link(o); cu.materials.append(m); OBJ.append(o); return o
def lathe(x,y,z,prof,m,n=24):
    v=[];f=[]
    for r,h in prof: v+=[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z+h) for i in range(n)]
    for j in range(len(prof)-1): f+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    f+=[tuple(range(n-1,-1,-1)),tuple((len(prof)-1)*n+i for i in range(n))]; return mesh(v,f,m,0,True)
DIM=dict(base=(30,34.5,24),drawers=(30,34.5,24),sink=(36,34.5,24),upper=(30,36,13),glasswall=(30,36,13),pantry=(30,90,24),oven=(33,90,24),island=(72,34.5,36),hood=(36,36,20),shelf=(36,2,10),vanity=(36,34.5,21),vanity2=(72,34.5,21),floating=(36,20,21),linen=(18,84,18),bookcase=(48,90,12),media=(120,90,18),mudroom=(72,84,18),bench=(60,18,20),desk=(72,30,24),walkin=(48,84,20),tower=(30,84,20),wardrobe=(48,90,24),closetisland=(48,36,30),panel=(120,42,.8),door=(30,80,1.5),crown=(0,0,0),baseboard=(0,0,0),casing=(0,0,0),desk2=(96,42,30),bar=(120,42,28),backbar=(96,90,20))
PLAIN={'shelf','bookcase','mudroom','walkin','panel','door','crown','baseboard','casing','desk2','bar'}
SINGLE=dict(base=18,sink=24,upper=18,glasswall=18,pantry=18,linen=18,vanity=24,wardrobe=24)
DOUBLE=dict(linen=30,door=60)
def dim(key,dn):
    W,H,D=DIM[key]; return ((SINGLE if dn==1 else DOUBLE).get(key,W),H,D)
def build(key,kind,style,dn):
    rnd=random.Random(key); W,H,D=dim(key,dn); c=wood(kind); ch=wood(kind,True); shade=wood(kind,False,.93); brass=mat('brass',"#b08a4e",.28,1); steel=mat('steel',"#c9ccd0",.22,1); stone=mat('stone',"#f3f2ef",.18); dark=mat('dark',"#3a3632",.6); black=mat('black',"#0c0d10",.12); T=.75
    top=key in('base','drawers','sink','island','vanity','vanity2','floating','closetisland'); ct=1.25 if top else 0; H0=H-ct; toe=4
    # y runs down from the top, like the drawings
    def B(x,y,w,h,d0,d1,m,bev=.06): return box(x,d0,H0-y-h,w,d1-d0,h,m,bev)
    def pull(x,y,up,ln=5):
        z=H0-y; r=.2; q=-T-1.15
        a=[(x,q,z-ln/2),(x,q,z+ln/2)] if up else [(x-ln/2,q,z),(x+ln/2,q,z)]; tube(a,r,brass,True)
        for s in(-.36,.36): p=(x,q,z+ln*s) if up else (x+ln*s,q,z); tube([p,(p[0],-T,p[2])],r*.8,brass,True)
    def face(x,y,w,h,horiz=False,glass=False):
        g=.07; x+=g; y+=g; w-=2*g; h-=2*g; m=ch if horiz else c
        if style=='slab' and not glass: B(x,y,w,h,-T,-.03,m,.08); return
        if style=='inset':   # a face frame with the door set inside it
            q=1.15; B(x-g,y-g,q,h+2*g,-T,-.03,c,.03); B(x+w+g-q,y-g,q,h+2*g,-T,-.03,c,.03); B(x-g+q,y-g,w+2*g-2*q,q,-T,-.03,ch,.03); B(x-g+q,y+h+g-q,w+2*g-2*q,q,-T,-.03,ch,.03); x+=q+.03;y+=q+.03;w-=2*q+.06;h-=2*q+.06
        r=min(2.4,h*.24,w*.24)
        B(x,y,r,h,-T,-.03,c); B(x+w-r,y,r,h,-T,-.03,c); B(x+r+.01,y,w-2*r-.02,r,-T,-.03,ch); B(x+r+.01,y+h-r,w-2*r-.02,r,-T,-.03,ch)
        if glass: 
            B(x+r-.1,y+r-.1,w-2*r+.2,h-2*r+.2,-.42,-.3,mat('glass',"#eef5f6",.02,0,Transmission_Weight=1,IOR=1.1),0)
        else:
            B(x+r-.1,y+r-.1,w-2*r+.2,h-2*r+.2,-.38,-.03,m,0)
            if style=='raised' and w-2*r>2.4 and h-2*r>1.6:
                a0,b0,a1,b1=x+r+.25,y+r+.25,x+w-r-.25,y+h-r-.25; e=min(1.5,(b1-b0)*.28,(a1-a0)*.28); z=lambda q:H0-q
                mesh([(a0,-.4,z(b0)),(a1,-.4,z(b0)),(a1,-.4,z(b1)),(a0,-.4,z(b1)),(a0+e,-.72,z(b0+e)),(a1-e,-.72,z(b0+e)),(a1-e,-.72,z(b1-e)),(a0+e,-.72,z(b1-e))],[(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m)
    nd=lambda w:dn if dn else 1 if w<=24 else 2 if w<=44 else math.ceil(w/21)
    def doors(x,y,w,h,low=False,glass=False):
        n=nd(w);e=w/n
        for i in range(n):
            face(x+i*e,y,e,h,False,glass); r=n==1 or i%2==0; pull(x+i*e+(e-1.3 if r else 1.3),y+h-min(5.5,h/2.6) if low else y+min(5.5,h/2.6),True)
    def drawers(x,y,w,h,n,wide=40):
        k=max(1,math.ceil(w/wide));e=w/k;u=h/n
        for i in range(k):
            for j in range(n): face(x+i*e,y+j*u,e,u,True); pull(x+i*e+e/2,y+j*u+u/2,False,min(6,e*.4))
    def solid(x,y,w,h,m=None): B(x,y,w,h,0,D,m or c)
    def cell(x,y,w,h,n=1,t=.75):   # an open box with n spaces
        B(x,y,t,h,0,D,c); B(x+w-t,y,t,h,0,D,c); B(x+t,y,w-2*t,t,0,D,ch); B(x+t,y+h-t,w-2*t,t,0,D,ch); B(x+t,y+t,w-2*t,h-2*t,D-.5,D,shade)
        for i in range(1,n): B(x+t,y+h*i/n-t/2,w-2*t,t,.4,D-.5,ch)
        return [(x+t,y+h*(i+1)/n-(t if i==n-1 else t/2),w-2*t,h/n-t) for i in range(n)]
    def kick(x=0,w=None): B(x+.05,H0-toe,(w or W)-.1,toe,2.6,D,dark,0)
    def books(s,full=.6):
        x,y,w,h=s; X=x+.3; end=x+w*full; cols=["#33475b","#8a4b3a","#d8cfc0","#5b6e5d","#b98d4f","#2b2c31","#a7b2b8","#77544a"]
        while X<end-1:
            t=rnd.uniform(.8,1.7); hh=min(h-1,rnd.uniform(7.5,10.5)); q=rnd.choice(cols); B(X,y-hh,t,hh,1.5,1.5+rnd.uniform(5.5,7),mat('bk'+q,q,.7),.05); X+=t+.04
    def vase(x,y,m,s=1): lathe(x,D*.5,H0-y,[(1.1*s,0),(2.2*s,1.5*s),(2.4*s,3.4*s),(1.3*s,5.6*s),(.9*s,6.6*s),(1.1*s,7.2*s)],m)
    cer=mat('cer',"#e9e4da",.35); cer2=mat('cer2',"#4b5a63",.35)
    def countertop(sinks=0,rect=False,ov=1):
        t=box(-ov,-T-ov*.6,H0,W+2*ov,D+T+ov*.6+(ov if key in('island','closetisland') else 0),ct,stone,.1); cut=[]
        for i in range(sinks):
            cx=W*(i+.5)/sinks; cy=D*.45
            if rect: k=box(cx-W*.36,D*.16,H0-7,W*.72,D*.58,20,steel,.6)
            else: bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,location=(cx*I,cy*I,(H0+ct)*I)); k=bpy.context.object; k.scale=(8.2*I,5.6*I,5.2*I); [setattr(p,'use_smooth',True) for p in k.data.polygons]; OBJ.append(k)
            k.hide_render=True; cut.append(k)
            for o in [t]+BODY:
                b=o.modifiers.new("x","BOOLEAN"); b.object=k; b.operation='DIFFERENCE'; b.solver='EXACT'
            if rect:
                q=.15; x0=cx-W*.36+.2;y0=D*.16+.2;w=W*.72-.4;d=D*.58-.4; [box(*a,steel,0) for a in[(x0-q,y0-q,H0-6.95,w+2*q,d+2*q,q),(x0-q,y0-q,H0-7,q,d+2*q,7),(x0+w,y0-q,H0-7,q,d+2*q,7),(x0,y0-q,H0-7,w,q,7),(x0,y0+d,H0-7,w,q,7)]]
            else:
                v=[];f=[];n=40;R=12
                for j in range(R+1):
                    a=math.pi/2*j/R; v+=[(cx+8.15*math.cos(a)*math.cos(2*math.pi*i2/n),cy+5.55*math.cos(a)*math.sin(2*math.pi*i2/n),H0+ct-.1-5.1*math.sin(a)) for i2 in range(n)]
                for j in range(R): f+=[(j*n+i2,(j+1)*n+i2,(j+1)*n+(i2+1)%n,j*n+(i2+1)%n) for i2 in range(n)]
                mesh(v,f,mat('basin',"#ffffff",.08),0,True)
            fy=D*.84; z=H0+ct; hh=11 if rect else 7
            tube([(cx,fy,z),(cx,fy,z+hh*.7),(cx,fy-1.6,z+hh),(cx,fy-4.2,z+hh*.95),(cx,fy-5,z+hh*.7)],.42,steel); lathe(cx,fy,z,[(1,0),(1,.35),(.5,.5)],steel); tube([(cx+.3,fy,z+1.6),(cx+2.4,fy,z+2.6)],.2,steel,True)
    BODY=[]; base=H0-toe; dr=min(6.5,base*.3)
    def body(h=None): BODY.append(solid(0,0,W,base if h is None else h) or OBJ[-1])
    if key=='base':
        kick(); body(); n=nd(W); [ (face(i*W/n,0,W/n,dr,True),pull((i+.5)*W/n,dr/2,False)) for i in range(n)]; doors(0,dr,W,base-dr); countertop()
    elif key=='drawers': kick(); body(); face(0,0,W,dr,True); pull(W/2,dr/2,False,6); drawers(0,dr,W,base-dr,2); countertop()
    elif key=='sink': kick(); body(); face(0,0,W,dr,True); doors(0,dr,W,base-dr); countertop(1,True)
    elif key=='upper': solid(0,0,W,H); doors(0,0,W,H,True)
    elif key=='glasswall':
        s=cell(0,0,W,H,3); doors(0,0,W,H,True,True)
        for q in s:
            for i in range(int((q[2]-6)//6.3)+1): lathe(q[0]+3.4+i*6.3,6,H0-q[1],[(1.2,0),(1.5,3.5),(1.4,3.5),(1.1,.3)] if i%2 else [(1.4,0),(2.4,1.4),(2.3,1.4),(1.2,.3)],cer)
    elif key=='pantry': kick(); solid(0,0,W,base); a=base*.64; doors(0,0,W,a,True); doors(0,a,W,base-a)
    elif key=='oven':
        kick(); solid(0,0,W,base); a=base*.33;o2=29; doors(0,0,W,a,True); B(1.2,a+.3,W-2.4,o2-.6,-1.1,-.02,mat('ss',"#b9bcc0",.3,1),.1); B(2,a+6,W-4,o2-8,-1.25,-1,black,.1); B(2,a+1.2,W-4,3.4,-1.2,-1,black,.05); tube([(3,-3,H0-a-6.6),(W-3,-3,H0-a-6.6)],.42,steel,True); [tube([(q,-3,H0-a-6.6),(q,-1,H0-a-6.6)],.3,steel,True) for q in(4,W-4)]; drawers(0,a+o2,W,base-a-o2,2)
    elif key=='island': kick(); body(); w1=24; drawers(0,0,w1,base,3); doors(w1,0,W-w1,base); countertop(0,False,1.2)
    elif key=='hood':
        a=H*.2
        def ring(x0,x1,y0,z): return [(x0,y0,z),(x1,y0,z),(x1,D,z),(x0,D,z)]
        n=10; v=[]
        for j in range(n+1): t=j/n; s=1-(1-t)**1.0; e=(math.cos(math.pi*t)+1)/2; ins=(1-e)*0; k=t**.7; v+=ring(W*.27*k,W-W*.27*k,D*.42*k,5+(H-5)*t)
        f=[(j*4+i,j*4+(i+1)%4,(j+1)*4+(i+1)%4,(j+1)*4+i) for j in range(n) for i in range(4)]+[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)]; o=mesh(v,f,c); box(-.6,-.8,0,W+1.2,D+.8,5,ch,.12); box(-.9,-1.1,4.6,W+1.8,D+1.1,.8,ch,.2)
    elif key=='shelf': box(0,0,0,W,D,H,ch,.08); books((3,0,20,14),.9); vase(29,0,cer)
    elif key=='vanity':
        kick(); body(); s=11 if W>30 else 0
        if s: drawers(0,0,s,base,3)
        doors(s,0,W-s,base); countertop(1)
    elif key=='vanity2': kick(); body(); a=26; doors(0,0,a,base); drawers(a,0,W-2*a,base,3); doors(W-a,0,a,base); countertop(2)
    elif key=='floating': body(H0); drawers(0,0,W,H0,2); countertop(1)
    elif key=='linen':
        kick(); a=base*.42;b=base*.2; solid(0,0,W,a); s=cell(0,a,W,b,1); solid(0,a+b,W,base-a-b); doors(0,0,W,a,True); doors(0,a+b,W,base-a-b); x,y,w,h=s[0]; [B(x+2,y-2.6*(i+1)+.1,w-4,2.5,2,D-3,mat('tw%d'%(i%2),["#e8e6e1","#8fa3ad"][i%2],.95),.9) for i in range(4)]
    elif key=='bookcase':
        B(0,H-3.5,W,3.5,.8,D,ch)
        for i in range(2):
            for j,q in enumerate(cell(i*W/2,0,W/2,H-3.5,6)):
                if (i+j)%3==2: vase(q[0]+q[2]*.35,q[1],[cer,cer2][j%2],.95)
                else: books(q,[.85,.55,.7][(i*2+j)%3])
    elif key=='media':
        b=20;t=28;h=H-b; 
        for i,x in enumerate((0,W-t)):
            for j,q in enumerate(cell(x,0,t,h,4)):
                if (i+j)%2: vase(q[0]+q[2]*.4,q[1],[cer,cer2][i],1.1)
                else: books(q,.7)
        B(t,0,W-2*t,h,D-2.5,D,c); B(t,0,W-2*t,2,0,D,ch); tw=W-2*t-8; th=tw/1.77; B(t+4,(h-th)/2+2,tw,th,D-4.6,D-2.6,black,.15); kick(); solid(0,h,W,b-toe); B(-.0,h-1,W,1.2,-.9,D,ch); doors(0,h+.3,W,b-toe-.3)
    elif key=='mudroom':
        b=18;t=14;n=4;e=W/n
        for i in range(n):
            q=cell(i*e,0,e,t,1)[0]; x=i*e; B(x,t,.75,H-t-b,0,D,c); B(x+e-.75,t,.75,H-t-b,0,D,c); B(x+.75,t,e-1.5,H-t-b,D-.75,D,c)
            for k in(.33,.67): tube([(x+e*k,D-.8,H-t-7),(x+e*k,D-3.2,H-t-7.6),(x+e*k,D-3.6,H-t-6)],.28,brass)
            s=cell(x,H-b,e,b,1)[0]
            if i%2==0: B(s[0]+2,s[1]-8,s[2]-4,8,3,D-3,mat('bask',"#b89a6c",.9),.8)
            else: [B(q0,s[1]-3.4,4,3.4,3,13,mat('shoe',"#5a3b2a",.5),1.2) for q0 in(s[0]+3.5,s[0]+8.6)]
        B(-.4,H-b-1.4,W+.8,1.6,-.9,D,ch,.2); B(20,t+9,9,30,D-7,D-3.4,mat('coat',"#3f5167",.95),1.6)
    elif key=='bench': B(.1,H-2,W-.2,2,2,D,dark,0); solid(0,0,W,H-2); drawers(0,0,W,H-2,1,32); box(-.2,-.9,H,W+.4,D+.7,3.2,mat('cush',"#8797ab",.95),1.2); [setattr(box(x,D-6,H+3,15,5,14,mat('pl%d'%x,q,.95),2.2),'rotation_euler',(-.22,0,0)) for x,q in((4,"#e6e0d4"),(40,"#c08a5a"))]
    elif key=='desk':
        a=18; solid(0,1.2,a,H-1.2); solid(W-a,1.2,a,H-1.2); drawers(0,1.2,a,H-1.2,3); drawers(W-a,1.2,a,H-1.2,3); B(a,1.2,W-2*a,16,D-.8,D,c); B(-.6,0,W+1.2,1.25,-1.3,D,ch,.12); [box(12,D-9-i*0,H+i*1.3,10-i,7,1.2,mat('dk%d'%i,q,.7),.05) for i,q in enumerate(("#33475b","#d8cfc0","#8a4b3a"))]; lathe(56,D*.6,H,[(2.8,0),(2.8,.5),(.35,.8),(.35,12)],brass); lathe(56,D*.6,H+10,[(4.6,0),(3.2,6)],mat('lampsh',"#f2eadb",.9))
    elif key=='walkin':
        s=cell(0,0,W,H,1)[0]; B(.75,12,W-1.5,.75,0,D-.5,ch); z=H-16; tube([(1,D*.5,z),(W-1,D*.5,z)],.55,steel,True); cols=["#4d6076","#ece7dc","#75836f","#b87d5b","#2c3a50","#d9d3c7","#8d9aa6"]
        n=17
        for i in range(n):
            x=4+i*(W-8)/n; h=rnd.uniform(29,42); q=cols[rnd.randrange(7)]; v=[]; y0=D*.5; hw=8
            for t0,wd in((0,1.2),(1.5,hw*.72),(5,hw),(h*.6,hw*.93),(h,hw*rnd.uniform(.95,1.1))): v+=[(x-.75,y0-wd,z-2-t0),(x+.75,y0-wd,z-2-t0),(x+.75,y0+wd,z-2-t0),(x-.75,y0+wd,z-2-t0)]
            f=[(j*4+a,(j+1)*4+a,(j+1)*4+(a+1)%4,j*4+(a+1)%4) for j in range(4) for a in range(4)]+[(0,1,2,3),(19,18,17,16)]; mesh(v,f,mat('cl'+q,q,.95),.45); tube([(x,y0,z-2.2),(x,y0,z+.6)],.1,steel,True)
        [B(4+i*12,8.0,9,3.2,3,14,mat('sw%d'%i,q,.95),1) for i,q in enumerate(("#8d9aa6","#e6e0d4","#75836f"))]; [B(5+i*5+(i//2)*4,s[1]-3.4,4,3.4,3,13,mat('shoe',"#5a3b2a",.5),1.2) for i in range(4)]
    elif key=='tower':
        kick(); a=44; S=cell(0,0,W,a,4); solid(0,a,W,base-a); drawers(0,a,W,base-a,4)
        for i,q in enumerate(S): [B(q[0]+1.5+k*13.6,q[1]-1.7*(j+1),12,1.65,2,D-3,mat('sw'+str((i+j+k)%4)+'t',["#8d9aa6","#e6e0d4","#4d6076","#b87d5b"][(i+j+k)%4],.95),.6) for k in range(2) for j in range(3+(i+k)%2)]
    elif key=='wardrobe': kick(); solid(0,0,W,base); n=dn or 2; [ (face(i*W/n,0,W/n,base),pull((W/2+(-1.4 if i==0 else 1.4)) if n==2 else W-1.6,base*.5,True,9)) for i in range(n)]
    elif key=='closetisland': kick(); body(); drawers(0,0,W,base,3,30); countertop(0,False,1.2)
    elif key=='panel':
        box(0,0,0,W,.75,H,c,0); box(0,-.6,0,W,.7,5.5,ch,.12); box(0,-1.3,H-1,W,2,1,ch,.2); box(0,-.6,H-4,W,.7,3,ch,.1); n=5;e=(W-3)/n; [box(i*e,-.6,5.5,3,.7,H-9.5,c,.08) for i in range(n+1)]
    elif key=='door':
        w=W; [box(*a,.12) for a in((-3.6,-.9,0,3.5,1.2,83.6,c),(w+.1,-.9,0,3.5,1.2,83.6,c),(-.08,-.9,80.1,w+.16,1.2,3.5,ch))]; y=-.3; n=dn or 1; e=w/n
        for i in range(n):
            x=i*e; [box(x+a,y,.1,4.6,1.4,79.7,c,.08) for a in(.1,e-4.7)]
            for z,h in((.1,9),(36,6),(74.8,5)): box(x+4.71,y,z,e-9.42,1.4,h,ch,.08)
            box(x+4.6,y+.45,1,e-9.2,.5,75,c,0); lathe(0,0,0,[(1.05,0),(1.05,.3),(.4,.5),(.4,1.6),(1.1,2),(1.2,2.7),(.7,3.2)],brass); o=OBJ[-1]; o.rotation_euler=(math.pi/2,0,0); o.location=((x+(e-2.4 if i==0 else 2.4))*I,y*I,37*I)
    elif key in('crown','baseboard','casing'):
        P=dict(crown=[(0,0),(4.6,0),(4.6,-.5),(4.2,-.8),(4.0,-1.4),(3.4,-2.2),(2.5,-2.8),(1.6,-3.2),(1.1,-3.7),(1.0,-4.3),(.6,-4.6),(0,-4.6)],baseboard=[(0,0),(0,5.5),(.3,5.5),(.45,5.2),(.7,4.9),(.75,4.4),(1.0,4.1),(1.0,0)],casing=[(0,0),(0,.45),(.3,.7),(.8,.7),(1.0,.55),(2.6,.6),(2.9,.85),(3.5,.9),(3.5,0)])[key]
        L=15; pr=[(L if e else 0,-a,b+(4.6 if key=='crown' else 0)) for e in(0,1) for a,b in P]; n=len(P); f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]; o=mesh(pr,f,ch,.03); o2=o.data; o2.flip_normals()
    elif key=='desk2':
        B(.6,H-4,W-1.2,4,2,D,dark,0); 
        solid(0,1.5,W,H-5.5); n=4;e=W/n; [B(i*e+.12,2,e-.24,H-6.5,-.8,0,c,.1) for i in range(n)]; box(-1,-2,H-1.5,W+2,14,1.5,stone,.12); OBJ[-1]
    elif key=='bar':
        B(0,H-4,W,4,1,D,dark,0); solid(0,1.6,W,H-5.6); n=6;e=W/n; [face(i*e,2.5,e,H-7) for i in range(n)]; box(-2,-7,H-1.6,W+4,D+8,1.7,wood('walnut',True,1,True),.25); z=7; tube([(1,-6,z),(W-1,-6,z)],.9,brass,True); [tube([(x,-6,z),(x,0,z)],.45,brass,True) for x in(6,W/2,W-6)]
        for x in(25,60,95): lathe(x,-17,0,[(7,0),(7,.6),(1,1.2),(1,28),(6.5,28.5),(7,30),(6.5,31.5)],mat('stool',"#2b2522",.5))
    elif key=='backbar':
        b=38; cols=["#2f5a3a","#7b4a16","#9db7c2","#4a1f18","#c08a2c"]
        for i in range(3):
            for q in cell(i*W/3,0,W/3,H-b,3):
                X=q[0]+2.5
                while X<q[0]+q[2]-2: s=rnd.uniform(.9,1.1); k=rnd.choice(cols); lathe(X,7,H-q[1],[(1.35,0),(1.4,.3),(1.4,6.5*s),(.5,8.6*s),(.5,11*s),(.6,11.2*s)],mat('bt'+k,k,.08,0,Transmission_Weight=.35)); X+=3.9
        kick(); solid(0,H-b,W,b-toe); B(-.8,H-b-1,W+1.6,1.3,-1.6,D,stone,.1); doors(0,H-b+.4,W,b-toe-.4)
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); M.clear(); OBJ.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=int(os.environ.get('SPP','40')); s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=6; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.render.resolution_x=600; s.render.resolution_y=475;
    for q in('mask','bands','fine','cloud','rnd','k'): a=s.view_layers[0].aovs.add(); a.name=q; a.type='VALUE'
    try: s.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; s.render.image_settings.color_depth='16'; s.view_settings.view_transform='AgX' if False else 'Standard'; s.view_settings.exposure=0
    s.render.use_persistent_data=True; return s
def shot(key,kind,style,dn,out):
    s=setup(); build(key,kind,style,dn); W,H,D=dim(key,dn); bpy.context.view_layer.update(); objs=[o for o in OBJ if not o.hide_render]
    pts=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box]; lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)]); size=(hi-lo).length
    trim=key in('crown','baseboard','casing'); free=key in('island','closetisland','desk2','bar') or trim
    fl=mat('floor',"#dcd8d1",.5); wl=mat('wall',"#dedbd4",.9); far=40
    z=lo.z-(.0 if key not in('upper','glasswall','hood','floating','shelf') else 20*I); yb=(hi.y if not free else hi.y+size*1.6)
    if key in('panel','door'): yb=hi.y-.001 if key=='panel' else .8*I
    for v,m in(([(-far,-far,z),(far,-far,z),(far,yb,z),(-far,yb,z)],fl),([(-far,yb,z),(far,yb,z),(far,yb,z+far),(-far,yb,z+far)],wl)):
        me=bpy.data.meshes.new("p"); me.from_pydata(v,[],[(0,1,2,3)]); me.materials.append(m); bpy.context.collection.objects.link(bpy.data.objects.new("p",me))
    cen=(lo+hi)/2; cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(cam); s.camera=cam; cam.data.lens=62; cam.data.clip_end=200
    d=Vector((.62,-1,.36)) if not trim else Vector((-.75,-1,.5))
    if key in('panel','media','vanity2','bar','backbar'): d=Vector((.42,-1,.24))
    if key in('door',): d=Vector((.3,-1,.1))
    if key in('hood','shelf'): d=Vector((.5,-1,.12))
    if key in('upper','glasswall'): d=Vector((.62,-1,.16))
    d.normalize(); dist=size*2.4; t=cen.copy()
    for _ in range(14):
        cam.location=t+d*dist; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); bpy.context.view_layer.update(); c=[world_to_camera_view(s,cam,p) for p in pts]; x0,x1=min(a.x for a in c),max(a.x for a in c); y0,y1=min(a.y for a in c),max(a.y for a in c)
        r=cam.rotation_euler.to_matrix(); fw=dist*36/62; t+=r@Vector(((x0+x1)/2-.5,0,0))*fw; t+=r@Vector((0,(y0+y1)/2-.5,0))*fw*475/600; dist*=max((x1-x0)/.86,(y1-y0)/.86)
    def area(loc,sz,e,col=(1,1,1)):
        l=bpy.data.lights.new("a",'AREA'); l.size=sz*size; l.energy=e*size*size; l.color=col; o=bpy.data.objects.new("a",l); o.location=cen+Vector(loc)*size; o.rotation_euler=(cen-o.location).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)
    area((-1.5,-1.7,1.7),1.1,58,(1,.97,.92)); area((1.9,-1.4,.9),1.6,14,(.93,.96,1))
    w=bpy.data.worlds.new("w"); s.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(1,.99,.97,1); w.node_tree.nodes["Background"].inputs[1].default_value=.42
    s.render.filepath=out; bpy.ops.render.render(write_still=True)
import numpy as np, OpenEXR
from PIL import Image
L3=lambda h:np.array(lin(h)[:3])
#         dark line, light wood, how strong the bands, fine pores, cloudiness
LOOK=dict(paint=None,melamine=None,laminate=None,maple=("#cba673","#ead0a5",.14,.28,.55),redoak=("#96603a","#cf9966",.26,.36,.3),cherry=("#64331f","#95573a",.16,.28,.6),whiteoak=("#9a7a4e","#cfb48a",.24,.36,.3),walnut=("#33211a","#6f4d37",.28,.34,.6))
FLAT=dict(paint="#f0efe9",melamine="#ffffff",laminate="#8d9090")
def colour(exr,stem):
    px={}
    for p in OpenEXR.File(exr).parts:
        for q,c in p.channels.items(): px[p.name().split('.')[-1]]=np.array(c.pixels,dtype=np.float32)
    im=px['Combined'][...,:3]; v={n:(px[n][...,0] if px[n].ndim==3 else px[n]) for n in('mask','bands','fine','cloud','rnd','k')}
    m=np.clip(v['mask'],0,1)[...,None]; d=np.maximum(v['mask'],1e-3)
    for kind,look in LOOK.items():
        if look is None: col=np.broadcast_to(L3(FLAT[kind]),im.shape)
        else:
            a,b,x,y,z=look; g=(x*(1-v['bands']/d)**2.2+y*np.clip((.56-v['fine']/d)*4.2,0,1)+z*np.clip((.62-v['cloud']/d)*2,0,1)); g=np.clip(g,0,1)[...,None]; col=L3(b)*(1-g)+L3(a)*g; col=col*(.86+.24*(v['rnd']/d))[...,None]
        col=col*(v['k']/d)[...,None]; sheen=.012*im if kind not in FLAT else 0
        o=im*(m*(col/.7)+(1-m))+m*sheen; o=np.clip(o*.96,0,None); o=np.where(o>.8,.8+.2*np.tanh((o-.8)/.2),o); o=np.where(o<=.0031308,o*12.92,1.055*np.power(np.maximum(o,1e-6),1/2.4)-.055)
        Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)).save(f"{stem}-{kind}.webp",quality=80,method=6)
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True); os.makedirs('exr',exist_ok=True)
    for j in sys.argv[2:]:
        k,st,n=j.split(':'); dn=int(n); name=k+(f'-{st}' if st!='-' else '')+(f'-{dn}' if dn else ''); e=f"exr/{name}.exr"; t=time.time()
        try:
            if not os.path.exists(e): shot(k,'x',st,dn,os.path.abspath(e))
            colour(e,f"{out}/{name}"); print('OK',j,round(time.time()-t,1),flush=True)
        except Exception as x:
            import traceback; print('FAIL',j,x); traceback.print_exc()
