"""Runs Maya 2 Native (Apache-2.0) on an ordinary processor. Import Maya, or: python say.py Satvik te "text" out.wav [seed]"""
import os,sys,time,json;sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),'src/maya2-native-main')]
os.environ['TOKENIZERS_PARALLELISM']='false'
import numpy as np,torch,soundfile as sf
H=os.path.dirname(os.path.abspath(__file__));torch.set_num_threads(2)
from scripts import s2_serve_controls as S
from maya3 import guards as G
from maya3.prompt import VoiceRegistry,load_named_voices
from tts.tokens import AEOS_CLASS
class Maya:
    @torch.no_grad()
    def __init__(s):
        from tts.model.load_s3 import load_model_for_eval
        from tts.data.packing_v2 import PackerV2
        from transformers import MimiModel
        t=time.time();torch.set_default_dtype(torch.bfloat16)
        from tts.model import load_s3 as LS
        from safetensors import safe_open
        from tts.model import backbone as BB
        if not hasattr(BB,'orig'):
            BB.orig=BB._lm_from_config
            def small(path,dtype,attn):                                  # compact weights, but full precision for the position tables
                torch.set_default_dtype(torch.float32);lm=BB.orig(path,torch.bfloat16,attn);torch.set_default_dtype(torch.bfloat16);lm.lm_head=torch.nn.Identity();return lm
            BB._lm_from_config=small
        c=json.load(open(H+'/m/maya3_config.json'))['model'];c.update(backbone=H+'/m/backbone',attn='sdpa')
        s.m=LS.build_eval_model(c,c['speaker_anchor'],1.0,True);sd=s.m.state_dict();left=set(sd)
        for f in sorted(x for x in os.listdir(H+'/m') if x.endswith('.safetensors')):                    # one tensor at a time: 5 GB fits, two copies do not
            with safe_open(H+'/m/'+f,'pt') as z:
                for k in z.keys():n=k.removeprefix('model.');assert sd[n].shape==z.get_slice(k).get_shape() or tuple(sd[n].shape)==tuple(z.get_slice(k).get_shape()),n;sd[n].copy_(z.get_tensor(k));left.discard(n)
        assert not left,left;print({str(p.dtype) for p in s.m.parameters()},flush=True)
        s.m.eval()
        torch.set_default_dtype(torch.float32);s.mimi=MimiModel.from_pretrained(H+'/mimi',dtype=torch.float32).eval()
        s.pk=PackerV2(s.m.backbone.tokenizer,s.m.backbone.token_ids,max_tokens=8192);s.prior=S.load_prior(H+'/src/maya2-native-main/configs/text_frames_prior.json');s.dur=G.DurationPrior()
        s.reg=VoiceRegistry();load_named_voices(s.reg,H+'/m/voices/voices.json');print('loaded %.0f s'%(time.time()-t),flush=True)
    @torch.inference_mode()
    def say(s,voice,lang,text,seed=1,temp=.9,dtemp=.7):
        torch.manual_seed(seed);v=s.reg.get(voice);v.spk_refs=np.zeros((1,192),np.float32);bf=torch.bfloat16;t0=time.time()
        mem=s.m.depth.spk_memory(torch.zeros(1,1,192,dtype=bf),'ecapa',null_mask=torch.tensor([True]));rm=torch.ones(1,1,dtype=torch.bool)
        ex=v.builder.example(s.pk,v,text,lang);emb,_=S.prompt_from_example(ex,s.m,'cpu',bf,32);ef,er=S.expected_frames(s.prior,lang,len(text));cap=int(1.6*ef+30);mn=max(4,int(.5*ef))
        h,past=s.m.backbone(emb.to(bf),use_cache=True);h=h[:,-1];out=[];hist=[];haz=0;why='cap'
        for t in range(cap):
            L=s.m.backbone.cb0_logits(h).float()[0]
            for c in set(hist[-12:]):L[c]-=.8
            L=L/temp;k=L.topk(64).values[-1];p=L.masked_fill(L<k,-float('inf')).softmax(-1);pa=float(p[AEOS_CLASS])
            if t>=mn:
                haz=1-(1-haz)*(1-pa)
                if int(p.argmax())==AEOS_CLASS or pa>=.35 or haz>=.6:why='end';break
            p[AEOS_CLASS]=0;c=int(torch.multinomial(p,1));hist.append(c)
            f=S.depth_generate(s.m.depth,h.to(bf),torch.tensor([c]),mem,32,dtemp,64,0.,rm)[0];out.append(f)
            h,past=s.m.backbone(s.m.audio_in.frames(f[None],32)[None].to(bf),past_key_values=past,use_cache=True);h=h[:,-1]
        w=s.mimi.decode(torch.stack(out,-1)[None].long())[0][0,0].float().numpy();print(f'{voice} {lang} {len(w)/24000:.1f} s of speech in {time.time()-t0:.0f} s ({why})',flush=True);return w,why
if __name__=='__main__':
    m=Maya();w,_=m.say(sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[5]) if len(sys.argv)>5 else 1);sf.write(sys.argv[4],w,24000)
