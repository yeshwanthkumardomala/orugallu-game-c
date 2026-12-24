# Downloads the CC0 Poly Haven assets used by the game (https://polyhaven.com/license)
import json,urllib.request,os,sys
UA={'User-Agent':'orugallu-game-build/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
def save(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(get(u))
TEX='rock_surface rock_05 rock_2 red_dirt_mud_01 dry_ground_rocks grass_ground leaves_forest_ground palm_bark cracked_concrete_wall withered_grass red_laterite_soil_stones brown_leather cotton_jersey thatch_roof_angled clay_plaster weathered_planks fabric_pattern_05'.split()
MOD='jacaranda_tree island_tree_01 shrub_02 shrub_04 searsia_lucida grass_medium_01 grass_bermuda_01 boulder_01 namaqualand_boulder_02 namaqualand_boulders_01 rock_moss_set_01 rock_07 brass_pot_01 brass_pot_02 brass_vase_03 wicker_basket_01 planter_pot_clay wooden_bucket_01 dead_tree_trunk stone_fire_pit fern_02'.split()
for t in TEX:
    f=json.loads(get('https://api.polyhaven.com/files/'+t))
    for k in('Diffuse','nor_gl','arm','AO','Rough'):
        if k in f and '1k' in f[k]:
            if k in('AO','Rough') and 'arm' in f: continue
            save(f[k]['1k']['jpg']['url'],f'tex/{t}_{k}.jpg')
    print(t,[k for k in f if k in('Diffuse','nor_gl','arm')])
for m in MOD:
    f=json.loads(get('https://api.polyhaven.com/files/'+m))['gltf']['1k']['gltf']
    save(f['url'],f'models/{m}/{m}.gltf')
    for p,i in f['include'].items(): save(i['url'],f'models/{m}/{p}')
    print(m,sum(os.path.getsize(os.path.join(r,x)) for r,_,fs in os.walk('models/'+m) for x in fs)//1024,'KB')
