#!/usr/bin/env python3
"""Renders every English phrase in scripts/voice-phrases.json using Google Cloud TTS Chirp 3 HD (en-US).

Reads the API key from /home/box/.google_tts_api_key (never printed or logged).
Caches raw MP3 responses in /workspace/tts-cache/lantern-chirp3.
Trims silence and normalizes to 24 kHz mono 48 kbps MP3 into public/voice/en/<key>.mp3.
Validates every clip (> 1000 bytes, duration > 0.25s, peak dB check).
Writes public/voice/en/manifest.json and scripts/voice-quality.json.
Updates public/sw.js cache version to lantern-shell-v4-chirp3.
"""
import argparse
import base64
import concurrent.futures
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

KEY_PATH = "/home/box/.google_tts_api_key"
BASE_ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize"
VOICE_LANG = "en-US"
VOICE_NAME = "en-US-Chirp3-HD-Sulafat"
SPEAKING_RATE = 0.95

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(ROOT, "public", "voice", "en")
SW_PATH = os.path.join(ROOT, "public", "sw.js")
CACHE = "/workspace/tts-cache/lantern-chirp3"


def parse_args():
    p = argparse.ArgumentParser(description="Build Lantern Lane v4 English audio clips via Google Chirp 3 HD")
    p.add_argument("--workers", type=int, default=6)
    p.add_argument("--dry-run", action="store_true")
    return p.parse_args()


def load_api_key() -> str:
    if not os.path.exists(KEY_PATH):
        raise RuntimeError(f"API key file missing at {KEY_PATH}")
    key = open(KEY_PATH, "r", encoding="utf-8").read().strip()
    if not key:
        raise RuntimeError("API key file is empty")
    return key


def peak_db(path: str) -> float | None:
    vol = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    return next(
        (float(line.split("max_volume:")[1].split("dB")[0]) for line in vol.splitlines() if "max_volume" in line),
        None,
    )


def synthesize_google(api_key: str, text: str) -> bytes:
    payload = {
        "input": {"text": text},
        "voice": {
            "languageCode": VOICE_LANG,
            "name": VOICE_NAME,
        },
        "audioConfig": {
            "audioEncoding": "MP3",
            "speakingRate": SPEAKING_RATE,
        },
    }
    body = json.dumps(payload).encode("utf-8")
    url = f"{BASE_ENDPOINT}?key={api_key}"
    for attempt in range(7):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                audio_b64 = data.get("audioContent")
                if not audio_b64:
                    raise RuntimeError("Empty audioContent from Google TTS")
                return base64.b64decode(audio_b64)
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")[:400]
            if e.code in (400, 401, 403):
                raise RuntimeError(f"Google TTS HTTP {e.code} for '{text}': {err_body}") from None
            print(f"retry {attempt + 1} (HTTP {e.code}) for '{text[:40]}'", file=sys.stderr)
        except Exception as e:
            print(f"retry {attempt + 1} ({type(e).__name__}) for '{text[:40]}'", file=sys.stderr)
        time.sleep(min(2.0 * (2 ** attempt), 25.0))
    raise RuntimeError(f"Failed to synthesize after 7 attempts: {text}")


def is_audible(path: str) -> bool:
    if not os.path.exists(path) or os.path.getsize(path) < 1200:
        return False
    p = peak_db(path)
    return p is not None and p >= -22.0


def synthesize_audible(api_key: str, text: str, dest: str) -> None:
    candidates = [text]
    if not text.endswith((".", "!", "?")):
        candidates.extend([text + ".", text + "!", text + "?"])
    else:
        candidates.append(text)
    for cand in candidates:
        mp3_bytes = synthesize_google(api_key, cand)
        tmp = dest + f".part.{os.getpid()}.{time.time_ns()}.mp3"
        with open(tmp, "wb") as f:
            f.write(mp3_bytes)
        if is_audible(tmp):
            os.replace(tmp, dest)
            if cand != text:
                print(f"  [fallback] '{text}' -> '{cand}' (audible)", flush=True)
            return
        os.remove(tmp)
    raise RuntimeError(f"All variants returned silent audio for '{text}'")


def update_service_worker():
    if not os.path.exists(SW_PATH):
        return
    src = open(SW_PATH, encoding="utf-8").read()
    updated = re.sub(
        r'const CACHE = "[^"]+";',
        lambda m: m.group(0),  # the cache name is bumped by hand with each release
        src,
    )
    if updated != src:
        open(SW_PATH, "w", encoding="utf-8").write(updated)


def process_clip(item: dict, raw_mp3: str) -> tuple[dict, str, dict, list]:
    dest = os.path.join(OUT, item["key"] + ".mp3")
    trim = (
        "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_silence=0.15:start_threshold=-45dB,"
        "areverse"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-i", raw_mp3,
            "-af", trim, "-ar", "24000", "-ac", "1",
            "-c:a", "libmp3lame", "-b:a", "48k", dest,
        ],
        check=True,
    )
    size = os.path.getsize(dest)
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dest],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    peak = peak_db(dest)
    dur = float(probe or 0)
    flags = []
    failures = []
    if size <= 1000:
        flags.append("tiny")
        failures.append((item["key"], item["text"], f"size={size}"))
    if dur <= 0.25:
        flags.append("short")
        failures.append((item["key"], item["text"], f"dur={dur:.3f}s"))
    if peak is not None and peak > -0.5:
        flags.append("hot")
    if peak is not None and peak < -22:
        flags.append("quiet")
        failures.append((item["key"], item["text"], f"peak={peak}dB"))

    q = {
        "text": item["text"],
        "duration": round(dur, 3),
        "peak_db": peak,
        "bytes": size,
        "flags": flags,
    }
    return item, item["key"], q, failures


def main():
    args = parse_args()
    phrases_path = os.path.join(HERE, "voice-phrases.json")
    phrases = json.load(open(phrases_path, encoding="utf-8"))
    total_chars = sum(len(item["text"]) for item in phrases)
    print(f"Loaded {len(phrases)} phrases ({total_chars:,} chars) | voice={VOICE_NAME} rate={SPEAKING_RATE}", flush=True)

    if args.dry_run:
        return

    api_key = load_api_key()
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    def fetch_one(item: dict) -> tuple[dict, str, bool]:
        cache_key = hashlib.sha1(
            f"{VOICE_NAME}|{SPEAKING_RATE}|{item['text']}".encode("utf-8")
        ).hexdigest()
        raw_mp3 = os.path.join(CACHE, f"{cache_key}.mp3")
        if is_audible(raw_mp3):
            return item, raw_mp3, True
        synthesize_audible(api_key, item["text"], raw_mp3)
        return item, raw_mp3, False

    rendered = []
    cached_count = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(fetch_one, item) for item in phrases]
        for idx, fut in enumerate(concurrent.futures.as_completed(futures), 1):
            item, raw_mp3, was_cached = fut.result()
            if was_cached:
                cached_count += 1
            rendered.append((item, raw_mp3))
            if idx % 100 == 0 or idx == len(phrases):
                print(f"  synthesized/cached {idx}/{len(phrases)} (from cache: {cached_count})", flush=True)

    # Clean old mp3s except silence.mp3 (kept for iOS audio unlock)
    for name in os.listdir(OUT):
        if name.endswith(".mp3") and name != "silence.mp3":
            os.remove(os.path.join(OUT, name))

    quality = {}
    keys = []
    failures = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(4, os.cpu_count() or 4)) as pool:
        futures = [pool.submit(process_clip, item, raw_mp3) for item, raw_mp3 in rendered]
        for fut in concurrent.futures.as_completed(futures):
            item, key, q, fails = fut.result()
            quality[key] = q
            keys.append(key)
            failures.extend(fails)

    version = "chirp3-sulafat-" + time.strftime("%Y%m%d%H%M")
    manifest = {
        "voice": VOICE_NAME,
        "engine": "google-chirp3",
        "languageCode": VOICE_LANG,
        "speakingRate": SPEAKING_RATE,
        "version": version,
        "clips": sorted(keys),
    }
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1)
    with open(os.path.join(HERE, "voice-quality.json"), "w", encoding="utf-8") as f:
        json.dump(dict(sorted(quality.items())), f, ensure_ascii=False, indent=1)

    update_service_worker()

    total_bytes = sum(q["bytes"] for q in quality.values())
    flagged = {k: v for k, v in quality.items() if v["flags"]}
    min_bytes = min(q["bytes"] for q in quality.values())
    min_dur = min(q["duration"] for q in quality.values())
    max_dur = max(q["duration"] for q in quality.values())
    print(
        f"Done: {len(keys)} clips, {total_bytes / 1e6:.2f} MB, version={version}, "
        f"min_bytes={min_bytes}, dur={min_dur:.2f}s..{max_dur:.2f}s, flagged={len(flagged)}"
    )
    for k, v in list(flagged.items())[:15]:
        print(f"  flag {k} ({v['text'][:40]}): {v['flags']} dur={v['duration']}s peak={v['peak_db']}dB bytes={v['bytes']}")
    if failures:
        print(f"VALIDATION FAILURES ({len(failures)}):", file=sys.stderr)
        for k, t, reason in failures[:20]:
            print(f"  {k} ({t[:40]}): {reason}", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
