#!/usr/bin/env python3
"""Draw every project: photo in, ink drawing out.

The site shows each building first as a drawing and then as itself, so every
drawing has to line up with its photograph to the pixel. It is therefore made
from the photograph: textures are smoothed away while edges are kept, and a
difference of Gaussians is taken across each edge and averaged along it, which
gives long clean strokes for walls and lets foliage fall back to a hint.

Writes content/projects/<slug>/drawing.png (white paper, black ink) from the
project's lead image: `lead: NN` in project.md, or image 01, or cover.jpg when
there are no images. Only what is older than its photo is redone. The opening
scene in content/home/scene/ is made elsewhere, by ujarma/page/scene.py in
~/projects/sagarejo-house, which borrows drawing() from here.

Needs numpy and torch, which build.py does not: run this once after adding a
project, then build. A project without a drawing simply shows its photo.

Usage: python3 drawings.py [slug ...]   (--part 1/3 takes every third)
"""
import glob
import os
import re
import sys

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
D = 'mps' if torch.backends.mps.is_available() else 'cpu'

def box(x, r):
    k = 2*r+1
    return F.avg_pool2d(F.pad(x, (r,)*4, mode='reflect'), k, 1)
def gauss(x, s):
    r = max(1, int(3*s)); t = torch.arange(-r, r+1, device=x.device, dtype=x.dtype)
    g = torch.exp(-t*t/(2*s*s)); g /= g.sum(); c = x.shape[1]
    x = F.conv2d(F.pad(x, (r, r, 0, 0), mode='reflect'), g.view(1,1,1,-1).expand(c,1,1,-1), groups=c)
    return F.conv2d(F.pad(x, (0, 0, r, r), mode='reflect'), g.view(1,1,-1,1).expand(c,1,-1,1), groups=c)
def guided(x, r, e):
    m = box(x, r); v = box(x*x, r)-m*m; a = v/(v+e); b = m-a*m
    return box(a, r)*x+box(b, r)
def sample(x, px, py):
    H, W = x.shape[2:]
    g = torch.stack((2*px/(W-1)-1, 2*py/(H-1)-1), -1)[None]
    return F.grid_sample(x, g, align_corners=True, padding_mode='reflection')

def drawing(im, width=1600, sig=.9, tau=.985, phi=42, eps=.0, smooth=3, flow=9, eg=.0016):
    im = ImageOps.exif_transpose(im).convert('RGB')
    im = im.resize((width, round(im.height*width/im.width)), Image.LANCZOS)
    x = torch.from_numpy(np.asarray(im).copy()).float().permute(2,0,1)[None].to(D)/255
    for _ in range(smooth): x = guided(x, 4, eg)
    w = torch.tensor([.299,.587,.114], device=D).view(1,3,1,1)
    L = (x*w).sum(1, keepdim=True)
    # local contrast normalisation: shadowed facades draw as firmly as lit ones
    m = gauss(L, 28); sd = (gauss((L-m)**2, 28)+1e-4).sqrt(); N = (L-m)/(sd+.09)*.22+.5
    # structure tensor over colour
    kx = torch.tensor([[-1,0,1],[-2,0,2],[-1,0,1.]], device=D).view(1,1,3,3)/8
    c = torch.cat([N, x], 1); p = F.pad(c, (1,)*4, mode='reflect')
    gx = F.conv2d(p, kx.expand(4,1,3,3), groups=4); gy = F.conv2d(p, kx.transpose(2,3).expand(4,1,3,3), groups=4)
    E, G, Fm = [gauss(t.sum(1, keepdim=True), 2.6) for t in (gx*gx, gy*gy, gx*gy)]
    lam = .5*(E+G+((E-G)**2+4*Fm**2).sqrt()); th = .5*torch.atan2(2*Fm, E-G)
    nx, ny = torch.cos(th), torch.sin(th); tx, ty = -ny, nx
    coh = (((E-G)**2+4*Fm**2).sqrt()/(E+G+1e-5)).clamp(0,1)
    H, W = L.shape[2:]
    yy, xx = torch.meshgrid(torch.arange(H, device=D).float(), torch.arange(W, device=D).float(), indexing='ij')
    # 1-D DoG across the edge
    s2 = sig*1.6; R = int(3*s2)+1; a = b = 0; wa = wb = 0
    for k in range(-R, R+1):
        v = sample(N, xx+nx[0,0]*k, yy+ny[0,0]*k)
        g1, g2 = np.exp(-k*k/(2*sig**2)), np.exp(-k*k/(2*s2**2))
        a = a+v*g1; wa += g1; b = b+v*g2; wb += g2
    dog = a/wa-tau*b/wb
    # integrate along the edge
    acc = dog.clone(); ws = 1
    for sgn in (1, -1):
        px, py = xx.clone(), yy.clone(); dx, dy = tx[0,0]*sgn, ty[0,0]*sgn
        for k in range(1, flow+1):
            px, py = px+dx, py+dy
            ntx = sample(tx, px, py)[0,0]; nty = sample(ty, px, py)[0,0]
            s = torch.sign(ntx*dx+nty*dy); s[s==0] = 1; dx, dy = ntx*s, nty*s
            g = np.exp(-k*k/(2*(flow/2.2)**2)); acc = acc+sample(dog, px, py)*g; ws += g
    acc = acc/ws
    ink = torch.clamp(1-torch.where(acc > eps, torch.ones_like(acc), 1+torch.tanh(phi*(acc-eps))), 0, 1)
    # quiet incoherent texture (leaves, gravel), keep walls and frames
    ink = ink*(.28+.72*torch.sigmoid((gauss(coh, 2.5)-.52)*11))
    tone = (1-gauss(guided(L, 10, .01), 2.5))
    return ink[0,0].cpu().numpy(), tone[0,0].cpu().numpy(), im


def lead_image(d):
    """The photograph a project opens with. build.py uses the same rule."""
    meta = open(os.path.join(d, "project.md"), encoding="utf-8").read()
    m = re.search(r"^lead: *(\S+)", meta, re.M)
    images = sorted(glob.glob(os.path.join(d, "images", "*.*")))
    if m:
        images = [f for f in images
                  if os.path.splitext(os.path.basename(f))[0] == m.group(1)]
    return images[0] if images else os.path.join(d, "cover.jpg")


def save(src, dest, width=1600):
    if os.path.exists(dest) and os.path.getmtime(dest) >= os.path.getmtime(src):
        return
    ink, tone, _ = drawing(Image.open(src), width)
    if ink.mean() < .022:  # a hazy photo needs a firmer pen
        ink, tone, _ = drawing(Image.open(src), width, tau=.996, sig=1.1)
    # a breath of wash behind the lines, so glass and shadow are not empty
    a = np.clip(ink * .95 + np.clip(tone - .35, 0, 1) * .16, 0, 1)
    Image.fromarray(((1 - a) * 255).round().astype("uint8")).save(dest, optimize=True)
    print(os.path.relpath(dest, HERE))


if __name__ == "__main__":
    args, part = sys.argv[1:], None
    if "--part" in args:
        i = args.index("--part")
        part = [int(n) for n in args[i + 1].split("/")]
        del args[i:i + 2]
    jobs = [(lead_image(d), os.path.join(d, "drawing.png"), 1600)
            for d in sorted(glob.glob(os.path.join(HERE, "content", "projects", "*", "")))
            if not args or os.path.basename(d[:-1]) in args]
    if part:
        jobs = jobs[part[0] - 1::part[1]]
    for job in jobs:
        save(*job)
