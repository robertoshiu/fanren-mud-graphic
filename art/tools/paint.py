"""以 FLUX.2 klein 4B（Apache 2.0）在 CPU 上批次繪製。可給草模當構圖參考。
用法：python paint.py <模型資料夾> <工作清單.json> <輸出資料夾>
清單：[{"id","prompt","w","h","seed","ref":[圖檔…],"refmax":參考圖最長邊}]；已有同名輸出的工作會略過，可隨時中斷續跑。
"""
import gc, hashlib, json, os, sys, time
import torch
from PIL import Image
from diffusers import Flux2KleinPipeline

MODEL, JOBS, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True); torch.set_num_threads(int(os.environ.get('THREADS', os.cpu_count()))); torch.set_grad_enabled(False)
here = os.path.dirname(os.path.abspath(JOBS))
jobs = [j for j in json.load(open(JOBS, encoding='utf-8')) if not os.path.exists(os.path.join(OUT, j['id'] + '.png'))]
if not jobs: print('沒有待辦工作'); sys.exit()
key = lambda p: os.path.join(OUT, '.emb-' + hashlib.sha1(p.encode()).hexdigest()[:12] + '.pt')
todo = sorted({j['prompt'] for j in jobs if not os.path.exists(key(j['prompt']))})
if todo:
    t = time.time(); pipe = Flux2KleinPipeline.from_pretrained(MODEL, transformer=None, vae=None, torch_dtype=torch.bfloat16)
    for p in todo: torch.save(pipe.encode_prompt(prompt=p, device='cpu')[0].clone(), key(p))
    del pipe; gc.collect(); print(f'編碼 {len(todo)} 段提示詞 {time.time() - t:.0f} 秒', flush=True)
t = time.time(); pipe = Flux2KleinPipeline.from_pretrained(MODEL, text_encoder=None, tokenizer=None, torch_dtype=torch.bfloat16)
pipe.vae.to(memory_format=torch.channels_last); pipe.set_progress_bar_config(disable=True); print(f'載入模型 {time.time() - t:.0f} 秒', flush=True)
for j in jobs:
    t = time.time(); tick = [t]
    def step(p, i, ts, kw): print(f"  {j['id']} 第 {i + 1} 步 {time.time() - tick[0]:.0f} 秒", flush=True); tick[0] = time.time(); return kw
    ref = [Image.open(os.path.join(here, r)).convert('RGB') for r in j.get('ref', [])] or None
    if ref and j.get('refmax'):                                          # 參考圖縮小：省下約一半時間，長相與衣著仍保留得住
        for i, q in enumerate(ref): m = j['refmax'] if isinstance(j['refmax'], int) else j['refmax'][min(i, len(j['refmax']) - 1)]; q.thumbnail((m, m), Image.LANCZOS)
        ref = [q.crop((0, 0, q.width // 16 * 16, q.height // 16 * 16)) for q in ref]
    im = pipe(image=ref, prompt_embeds=torch.load(key(j['prompt'])), width=j['w'], height=j['h'], num_inference_steps=j.get('steps', 4), guidance_scale=1.0,
              generator=torch.Generator('cpu').manual_seed(j.get('seed', 1)), callback_on_step_end=step).images[0]
    tmp = os.path.join(OUT, '.' + j['id'] + '.tmp.png'); im.save(tmp); os.replace(tmp, os.path.join(OUT, j['id'] + '.png')); print(f"完成 {j['id']} 共 {time.time() - t:.0f} 秒", flush=True)
