#!/usr/bin/env python3
"""Single-pass SDXL-Lightning 8-step generator for HD xianxia ink-wash portraits & scenes.
Runs exclusively on a CUDA GPU (L4/T4), writes WebP outputs, and archives them into one tar.
"""
import argparse
import json
import os
import sys
import tarfile
import time
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--jobs", default="/content/jobs.json")
    parser.add_argument("--out", default="/content/out")
    parser.add_argument("--archive", default="/content/hd_assets_out.tar")
    parser.add_argument("--skip-existing", action="store_true")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    import torch
    if not torch.cuda.is_available():
        print(json.dumps({"ok": False, "error": "CUDA GPU not available; aborting immediately"}), file=sys.stderr)
        return 2

    gpu_name = torch.cuda.get_device_name(0)
    vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
    t_start = time.time()

    from diffusers import EulerDiscreteScheduler, StableDiffusionXLPipeline, UNet2DConditionModel
    from huggingface_hub import hf_hub_download
    from safetensors.torch import load_file

    base_repo = "stabilityai/stable-diffusion-xl-base-1.0"
    lightning_repo = "ByteDance/SDXL-Lightning"
    ckpt = "sdxl_lightning_8step_unet.safetensors"

    print(f"[gen] GPU={gpu_name} VRAM={vram_gb:.1f}GB — loading SDXL-Lightning 8-step...", flush=True)
    unet = UNet2DConditionModel.from_config(base_repo, subfolder="unet").to("cuda", torch.float16)
    unet.load_state_dict(load_file(hf_hub_download(lightning_repo, ckpt), device="cuda"))
    pipe = StableDiffusionXLPipeline.from_pretrained(
        base_repo, unet=unet, torch_dtype=torch.float16, variant="fp16"
    )
    pipe.scheduler = EulerDiscreteScheduler.from_config(pipe.scheduler.config, timestep_spacing="trailing")

    if vram_gb >= 20.0:
        # L4 (24GB): keep full pipeline in VRAM for max throughput
        pipe = pipe.to("cuda")
        try:
            pipe.unet.to(memory_format=torch.channels_last)
        except Exception:
            pass
    else:
        # T4 (16GB): safe memory settings
        pipe.enable_attention_slicing()
        pipe.enable_vae_tiling()
        pipe.enable_model_cpu_offload()

    jobs_doc = json.loads(Path(args.jobs).read_text(encoding="utf-8"))
    jobs = list(jobs_doc.get("jobs", []))
    if args.limit > 0:
        jobs = jobs[: args.limit]
    neg_default = jobs_doc.get("negativePrompt", "")
    out_root = Path(args.out)
    (out_root / "portraits").mkdir(parents=True, exist_ok=True)
    (out_root / "scenes").mkdir(parents=True, exist_ok=True)

    done = 0
    skipped = 0
    total_bytes = 0
    for idx, job in enumerate(jobs, 1):
        sub = "portraits" if job["kind"] == "portrait" else "scenes"
        dest = out_root / sub / f"{job['key']}.webp"
        if args.skip_existing and dest.exists() and dest.stat().st_size > 0:
            skipped += 1
            total_bytes += dest.stat().st_size
            continue
        gen = torch.Generator(device="cuda").manual_seed(int(job.get("seed", 42)))
        w = int(job["genWidth"])
        h = int(job["genHeight"])
        img = pipe(
            prompt=job["prompt"],
            negative_prompt=job.get("negativePrompt", neg_default),
            width=w,
            height=h,
            num_inference_steps=8,
            guidance_scale=0.0,
            generator=gen,
        ).images[0]
        tw, th = int(job["targetWidth"]), int(job["targetHeight"])
        img = img.resize((tw, th))
        img.save(dest, "WEBP", quality=80, method=4)
        sz = dest.stat().st_size
        total_bytes += sz
        done += 1
        print(f"[gen] {idx}/{len(jobs)} {sub}/{job['key']}.webp ({sz // 1024} KB)", flush=True)

    archive_path = Path(args.archive)
    with tarfile.open(archive_path, "w") as tf:
        for sub in ("portraits", "scenes"):
            d = out_root / sub
            if d.is_dir():
                for f in sorted(d.glob("*.webp")):
                    tf.add(f, arcname=f"{sub}/{f.name}")

    elapsed = round(time.time() - t_start, 2)
    summary = {
        "ok": True,
        "gpu": gpu_name,
        "vram_gb": round(vram_gb, 1),
        "generated": done,
        "skipped": skipped,
        "total_bytes": total_bytes,
        "archive_bytes": archive_path.stat().st_size if archive_path.exists() else 0,
        "elapsed_sec": elapsed,
    }
    print(json.dumps(summary), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
