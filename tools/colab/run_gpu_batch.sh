#!/usr/bin/env bash
# L4 -> T4 輪詢配置、單趟連續生成並下載、保證結束立刻 colab stop 釋放 GPU。
set -euo pipefail

JOBS_FILE="${1:-}"
OUT_TAR="${2:-hd_assets_out.tar}"
POLL_RETRIES="${POLL_RETRIES:-4}"
POLL_WAIT="${POLL_WAIT:-30}"
SESSION="fanren-hd-$(date +%s)"
ALLOCATED=""

cleanup() {
  if [ -n "$ALLOCATED" ]; then
    echo "[colab-batch] Releasing GPU session $ALLOCATED ..." >&2
    colab --auth=oauth2 stop -s "$ALLOCATED" >/dev/null 2>&1 || true
    ALLOCATED=""
  fi
}
trap cleanup EXIT INT TERM

if [ -z "$JOBS_FILE" ] || [ ! -f "$JOBS_FILE" ]; then
  echo "Usage: $0 <jobs.json> [out.tar]" >&2
  exit 2
fi

if ! command -v colab >/dev/null 2>&1; then
  echo "colab CLI not found on PATH" >&2
  exit 2
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "[colab-batch] Checking existing sessions..." >&2
colab --auth=oauth2 sessions >&2 || true

for ((attempt=1; attempt<=POLL_RETRIES; attempt++)); do
  for gpu in L4 T4; do
    echo "[colab-batch] Attempt $attempt/$POLL_RETRIES: requesting $gpu ($SESSION)..." >&2
    if colab --auth=oauth2 new -s "$SESSION" --gpu "$gpu" >&2; then
      ALLOCATED="$SESSION"
      echo "[colab-batch] Allocated $gpu as $SESSION" >&2
      break 2
    fi
  done
  if [ "$attempt" -lt "$POLL_RETRIES" ]; then
    echo "[colab-batch] L4/T4 busy; waiting ${POLL_WAIT}s before retry..." >&2
    sleep "$POLL_WAIT"
  fi
done

if [ -z "$ALLOCATED" ]; then
  echo "[colab-batch] Unable to allocate L4 or T4 after $POLL_RETRIES attempts." >&2
  exit 3
fi

colab --auth=oauth2 upload -s "$SESSION" "$JOBS_FILE" /content/jobs.json
colab --auth=oauth2 install -s "$SESSION" diffusers accelerate safetensors huggingface_hub Pillow
colab --auth=oauth2 exec -s "$SESSION" -f "$SCRIPT_DIR/generate_hd_assets.py"
colab --auth=oauth2 download -s "$SESSION" /content/hd_assets_out.tar "$OUT_TAR"
echo "[colab-batch] Downloaded $OUT_TAR; trap will release GPU now." >&2
