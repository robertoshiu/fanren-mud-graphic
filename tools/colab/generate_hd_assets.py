#!/usr/bin/env python3
"""Single-pass SDXL-Lightning 8-step generator for HD xianxia ink-wash portraits & scenes.
Uses meta-device zero-copy UNet loading and full CUDA VRAM residency (no System RAM OOM on T4).
"""
import argparse
import gc
import json
import sys
import tarfile
import time
from pathlib import Path


def _is_valid_image(img) -> bool:
    from PIL import ImageStat
    extrema = img.getextrema()
    max_val = max(hi for _, hi in extrema)
    max_std = max(ImageStat.Stat(img).stddev)
    return max_val > 10 and max_std > 3.0


def _mem_info(prefix: str) -> None:
    import torch
    free_b, tot_b = torch.cuda.mem_get_info()
    print(f"[gen] {prefix} VRAM free={free_b / 1e9:.2f}GB / total={tot_b / 1e9:.2f}GB", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--jobs", default="/content/jobs.json")
    parser.add_argument("--out", default="/content/out")
    parser.add_argument("--archive", default="/content/hd_assets_out.tar")
    parser.add_argument("--skip-existing", action="store_true")
    parser.add_argument("--limit", type=int, default=0)
    args, _ = parser.parse_known_args()

    import torch
    if not torch.cuda.is_available():
        print(json.dumps({"ok": False, "error": "CUDA GPU not available; aborting immediately"}), file=sys.stderr, flush=True)
        return 2

    gpu_name = torch.cuda.get_device_name(0)
    vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
    t_start = time.time()

    jobs_path = Path(args.jobs)
    if not jobs_path.exists():
        alt = Path("./jobs.json")
        if alt.exists():
            jobs_path = alt
        else:
            print(json.dumps({"ok": False, "error": f"jobs.json not found at {args.jobs} or ./jobs.json"}), file=sys.stderr, flush=True)
            return 2

    from PIL import Image
    from diffusers import AutoencoderKL, EulerDiscreteScheduler, StableDiffusionXLPipeline, UNet2DConditionModel
    from huggingface_hub import hf_hub_download, snapshot_download
    from safetensors.torch import load_file

    base_repo = "stabilityai/stable-diffusion-xl-base-1.0"
    lightning_repo = "ByteDance/SDXL-Lightning"
    ckpt = "sdxl_lightning_8step_unet.safetensors"
    vae_repo = "madebyollin/sdxl-vae-fp16-fix"

    print(f"[gen] GPU={gpu_name} VRAM={vram_gb:.1f}GB — downloading minimal SDXL base parts...", flush=True)
    parts_dir = snapshot_download(
        base_repo,
        allow_patterns=[
            "model_index.json",
            "scheduler/*",
            "tokenizer/*",
            "tokenizer_2/*",
            "text_encoder/config.json",
            "text_encoder/model.fp16.safetensors",
            "text_encoder_2/config.json",
            "text_encoder_2/model.fp16.safetensors",
            "unet/config.json",
        ],
    )
    print("[gen] Loading fp16-fix VAE directly to CUDA...", flush=True)
    vae = AutoencoderKL.from_pretrained(vae_repo, torch_dtype=torch.float16).to("cuda")
    print("[gen] Loading SDXL-Lightning 8-step UNet via meta device straight to CUDA...", flush=True)
    unet_cfg = UNet2DConditionModel.load_config(parts_dir, subfolder="unet")
    with torch.device("meta"):
        unet = UNet2DConditionModel.from_config(unet_cfg)
    sd = load_file(hf_hub_download(lightning_repo, ckpt), device="cuda")
    unet.load_state_dict(sd, strict=True, assign=True)
    del sd
    for name, buf in unet.named_buffers():
        if buf.device.type == "meta":
            raise RuntimeError(f"Unmaterialized meta buffer: {name}")
    unet = unet.to(device="cuda", dtype=torch.float16)
    gc.collect()
    torch.cuda.empty_cache()

    print("[gen] Assembling pipeline fully resident in CUDA VRAM...", flush=True)
    pipe = StableDiffusionXLPipeline.from_pretrained(
        parts_dir, unet=unet, vae=vae, torch_dtype=torch.float16, variant="fp16", low_cpu_mem_usage=True
    ).to("cuda")
    pipe.scheduler = EulerDiscreteScheduler.from_config(pipe.scheduler.config, timestep_spacing="trailing")
    pipe.set_progress_bar_config(disable=True)

    for opt_name, fn in [
        ("attention_slicing", getattr(pipe, "enable_attention_slicing", None)),
        ("vae.enable_tiling", getattr(pipe.vae, "enable_tiling", None)),
        ("vae.enable_slicing", getattr(pipe.vae, "enable_slicing", None)),
    ]:
        if callable(fn):
            try:
                fn()
            except Exception as exc:
                print(f"[gen] skipped {opt_name}: {exc}", flush=True)

    if vram_gb >= 20.0:
        try:
            pipe.unet.to(memory_format=torch.channels_last)
        except Exception:
            pass
    gc.collect()
    torch.cuda.empty_cache()
    _mem_info("ready")

    jobs_doc = json.loads(jobs_path.read_text(encoding="utf-8"))
    jobs = list(jobs_doc.get("jobs", []))
    if args.limit > 0:
        jobs = jobs[: args.limit]
    out_root = Path(args.out)
    (out_root / "portraits").mkdir(parents=True, exist_ok=True)
    (out_root / "scenes").mkdir(parents=True, exist_ok=True)

    done = 0
    skipped = 0
    total_bytes = 0
    first_checked = False
    prev_kind = None
    with torch.inference_mode():
        for idx, job in enumerate(jobs, 1):
            sub = "portraits" if job["kind"] == "portrait" else "scenes"
            if prev_kind and prev_kind != job["kind"]:
                torch.cuda.empty_cache()
                _mem_info(f"switch->{job['kind']}")
            prev_kind = job["kind"]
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
                width=w,
                height=h,
                num_inference_steps=8,
                guidance_scale=0.0,
                generator=gen,
            ).images[0]
            if not first_checked:
                if not _is_valid_image(img):
                    raise RuntimeError(f"First image {sub}/{job['key']} failed blank/corrupt sanity check; aborting batch.")
                first_checked = True
                print(f"[gen] First image sanity check PASSED ({sub}/{job['key']}).", flush=True)
                _mem_info("after-1")
            tw, th = int(job["targetWidth"]), int(job["targetHeight"])
            resized = img.resize((tw, th), Image.Resampling.LANCZOS)
            resized.save(dest, "WEBP", quality=80, method=4)
            del img, resized
            sz = dest.stat().st_size
            total_bytes += sz
            done += 1
            print(f"[gen] {idx}/{len(jobs)} {sub}/{job['key']}.webp ({sz // 1024} KB)", flush=True)
            if done % 10 == 0:
                torch.cuda.empty_cache()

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
