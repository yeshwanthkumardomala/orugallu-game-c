"""Poly Haven kloppenheim_06_puresky (CC0) -> square-root encoded background + small HDR for reflections; prints the sun position"""
import numpy as np,cv2,os
os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"
I=cv2.imread('raw/sky.hdr',cv2.IMREAD_ANYDEPTH|cv2.IMREAD_COLOR)[...,::-1];H,W=I.shape[:2];L=I.mean(2);y,x=np.unravel_index(L.argmax(),L.shape);print('sun az u',x/W,'elev',90-180*y/H,'max',L.max(),'median',np.median(L[:H//2]),'horizon',I[H//2-8].mean(0),'zenith',I[:40].mean((0,1)))
np.save('/tmp/sky.npy',I)
C=np.clip(I/8,0,1)**.5;cv2.imwrite('../public/assets/t/sky.webp',np.uint8(C[...,::-1]*255+.5),[cv2.IMWRITE_WEBP_QUALITY,88])
s=cv2.resize(np.minimum(I,30),(256,128),interpolation=cv2.INTER_AREA);cv2.imwrite('../public/assets/t/env.hdr',s[...,::-1].astype(np.float32))
