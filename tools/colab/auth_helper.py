#!/usr/bin/env python3
"""Two-step headless OAuth2 helper for google-colab-cli (zero secrets printed).
Run with the Python interpreter inside google-colab-cli's venv:
  <colab-venv-python> tools/colab/auth_helper.py --start
  COLAB_OAUTH_CODE=... <colab-venv-python> tools/colab/auth_helper.py --exchange
"""
import argparse
import json
import os
import stat
import subprocess
import sys
from importlib import resources
from pathlib import Path

PENDING_PATH = Path.home() / ".config" / "colab-cli" / "pending_auth.json"


def _load_client_config() -> dict:
    cfg_path = Path.home() / ".colab-cli-oauth-config.json"
    if cfg_path.exists():
        return json.loads(cfg_path.read_text(encoding="utf-8"))
    res = resources.files("colab_cli").joinpath("oauth_config.json")
    if res.is_file():
        return json.loads(res.read_text(encoding="utf-8"))
    raise FileNotFoundError("Could not locate colab_cli oauth_config.json")


def cmd_start() -> int:
    from colab_cli.auth import PUBLIC_SCOPES, REMOTE_REDIRECT_URI
    from google_auth_oauthlib.flow import InstalledAppFlow

    client_config = _load_client_config()
    flow = InstalledAppFlow.from_client_config(client_config, PUBLIC_SCOPES)
    flow.redirect_uri = REMOTE_REDIRECT_URI
    auth_url, state = flow.authorization_url(prompt="consent", token_usage="remote")

    PENDING_PATH.parent.mkdir(parents=True, exist_ok=True)
    os.chmod(PENDING_PATH.parent, 0o700)
    payload = {
        "state": state,
        "code_verifier": getattr(flow, "code_verifier", None),
        "redirect_uri": REMOTE_REDIRECT_URI,
    }
    fd = os.open(str(PENDING_PATH), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(payload, f)
    os.chmod(PENDING_PATH, stat.S_IRUSR | stat.S_IWUSR)
    print(auth_url)
    return 0


def cmd_exchange() -> int:
    from colab_cli.auth import PUBLIC_SCOPES, _save_token_to_keyring
    from google_auth_oauthlib.flow import InstalledAppFlow

    code = os.environ.get("COLAB_OAUTH_CODE", "").strip()
    if not code:
        print("Missing COLAB_OAUTH_CODE environment variable", file=sys.stderr)
        return 2
    if not PENDING_PATH.exists():
        print("Missing pending_auth.json; run --start first", file=sys.stderr)
        return 2

    pending = json.loads(PENDING_PATH.read_text(encoding="utf-8"))
    client_config = _load_client_config()
    flow = InstalledAppFlow.from_client_config(client_config, PUBLIC_SCOPES, state=pending.get("state"))
    flow.redirect_uri = pending["redirect_uri"]
    if pending.get("code_verifier"):
        flow.code_verifier = pending["code_verifier"]
    flow.oauth2session.scope = None
    token = flow.fetch_token(code=code)
    flow.oauth2session.scope = token.get("scope")
    _save_token_to_keyring(flow.credentials.to_json())
    PENDING_PATH.unlink(missing_ok=True)

    colab_bin = Path(sys.executable).parent / "colab"
    if not colab_bin.exists():
        colab_bin = Path("colab")
    res = subprocess.run([str(colab_bin), "--auth=oauth2", "whoami"], text=True, capture_output=True)
    if res.stdout:
        print(res.stdout.strip())
    if res.returncode != 0:
        print(res.stderr.strip(), file=sys.stderr)
    return res.returncode


def main() -> int:
    p = argparse.ArgumentParser()
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--start", action="store_true")
    g.add_argument("--exchange", action="store_true")
    args = p.parse_args()
    return cmd_start() if args.start else cmd_exchange()


if __name__ == "__main__":
    raise SystemExit(main())
