import json,os,soundfile as sf
from voices_say import Maya
L=[('mouli','Mouli','young, steady',['Satvik','Nakul','Siddhant'],'ముందుగాల రాతి మీద రాసింది సదువుతరు, ఇను. తర్వాత రాజుగారే తీర్పు జెప్తరు.','You will hear the stone read first. Then the king will decide.'),
('bhimana','Nayaka Bhimana','older, rough, warm',['Vasant','Anirban','Sreekar'],'నిద్ర పట్టిందా మౌళీ? మంచిగైంది. ఇంకెవ్వళ్ళకీ పట్టలే.','You slept, Mouli? Good. No one else did.'),
('akkama','Akkama','lively, quick',['Charvi','Jahnavi','Ahana'],'నెత్తి నిండ రాతి పొడి ఉన్న పోరడా? ఇంక సుక్కలు ఉండంగనే నన్ను దాటి పోయిండు.','The boy with stone dust in his hair? He passed me when the stars were still out.'),
('ramoju','Ramoju','old, upset, loud',['Vasant','Sreekar','Anirban'],'ఎటు పోయిండో తెలిస్తే గిట్లెందుకు ఒర్రుత? తెల్లారక ముందే పోయిండు, ఇంక మల్ల రాలే.','If I knew where he went, would I be shouting like this? He left before sunrise, and he has not come back.'),
('kataka','Kataka','cold, mocking',['Siddhant','Sreekar','Anirban'],'ఒక్క రాయికి ఒక్కడే కావలా? మీ రాజు మనుషులను మస్తు పొదుపుగ వాడుతడు.','One guard for one stone? Your king is careful with his men.'),
('rudradeva','Rudradeva','calm, royal',['Anirban','Vasant','Siddhant'],'నువ్వొక్కనివే ఈడ నిలబడ్డవని జెప్పిండ్రు. అయితే మనిద్దరి తరఫున ఈ రాయే మాట్లాడని.','They tell me you stood here alone. Then let this stone speak for both of us.')]
if __name__=='__main__':
    m=Maya()
    for i,_,_,vs,te,en in L:
        for v in vs:
            for l,x in(('te',te),('en',en)):
                f=f'test/{i}_{v}_{l}.wav'
                if os.path.exists(f):continue
                w,why=m.say(v,l,x,7)
                if why=='cap':w,why=m.say(v,l,x,8)
                sf.write(f,w,24000)
    print('ALLDONE',flush=True)
