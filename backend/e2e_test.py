"""End-to-end API test for TubeBrief Part 1."""
import sys
import json
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000"

def req(method, path, body=None, token=None):
    url = BASE + path
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

PASS = True

def check(label, cond, detail=""):
    global PASS
    status = "[PASS]" if cond else "[FAIL]"
    if not cond:
        PASS = False
    print(f"  {status}  {label}" + (f" — {detail}" if detail else ""))

print("\n  ==============================================")
print("    TubeBrief API End-to-End Test")
print("  ==============================================\n")

# 1. Health check
code, body = req("GET", "/health")
check("GET /health → 200", code == 200)

# 2. Signup
import time
email = f"test_{int(time.time())}@example.com"
code, body = req("POST", "/api/auth/signup", {
    "full_name": "Test User",
    "email": email,
    "password": "Password123!"
})
check("POST /api/auth/signup → 201", code == 201, f"code={code}")
check("Signup returns access_token", "access_token" in body)
check("Signup returns user.email", body.get("user", {}).get("email") == email)
token = body.get("access_token", "")

# 3. Duplicate signup
code2, _ = req("POST", "/api/auth/signup", {
    "full_name": "Dup", "email": email, "password": "Password123!"
})
check("Duplicate signup → 409", code2 == 409, f"code={code2}")

# 4. Login
code, body = req("POST", "/api/auth/login", {"email": email, "password": "Password123!"})
check("POST /api/auth/login → 200", code == 200, f"code={code}")
check("Login returns access_token", "access_token" in body)
token = body.get("access_token", token)

# 5. Wrong password
code2, _ = req("POST", "/api/auth/login", {"email": email, "password": "WrongPass"})
check("Wrong password → 401", code2 == 401, f"code={code2}")

# 6. /me protected
code, body = req("GET", "/api/auth/me", token=token)
check("GET /api/auth/me → 200", code == 200, f"code={code}")
check("/me returns full_name", "full_name" in body)

# 7. /me without token
code2, _ = req("GET", "/api/auth/me")
check("/me without token → 403", code2 in (401, 403), f"code={code2}")

# 8. Video preview — real YouTube URL
print("\n  [INFO] Testing video metadata fetch (requires internet)...")
code, body = req("POST", "/api/video/preview", {"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"}, token=token)
if code == 200:
    check("POST /api/video/preview → 200", True)
    check("Preview has video_id", body.get("video_id") == "dQw4w9WgXcQ")
    check("Preview has title", bool(body.get("title")))
    check("Preview has channel_name", bool(body.get("channel_name")))
    check("Preview has thumbnail_url", bool(body.get("thumbnail_url")))
    check("Preview has embed_url", bool(body.get("embed_url")))
    print(f"       Title: {body.get('title')[:60]}")
    print(f"       Channel: {body.get('channel_name')}")
    print(f"       Duration: {body.get('duration_formatted')}")
else:
    check("POST /api/video/preview", False, f"code={code}, detail={body}")

# 9. History
code, body = req("GET", "/api/video/history", token=token)
check("GET /api/video/history → 200", code == 200, f"code={code}")
check("History has items list", isinstance(body.get("items"), list))

# 10. Part 2: AI Summarization (Zero-Key Hybrid)
print("\n  [INFO] Testing Part 2 AI Summarization...")
code, body = req("POST", "/api/video/summarize", {
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "style": "concise"
}, token=token)
check("POST /api/video/summarize → 200", code == 200, f"code={code}")
check("Summary has tldr", bool(body.get("tldr")))
check("Summary has key_points", isinstance(body.get("key_points"), list) and len(body["key_points"]) > 0)
check("Summary has full_markdown", bool(body.get("full_markdown")))
print(f"       Provider: {body.get('provider')}")

code, body = req("GET", "/api/video/summaries", token=token)
check("GET /api/video/summaries → 200", code == 200, f"code={code}")
check("Summaries list non-empty", isinstance(body, list) and len(body) > 0)

# 11. Part 2: Available Download Formats
code, body = req("POST", "/api/video/formats", {
    "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
}, token=token)
check("POST /api/video/formats → 200", code == 200, f"code={code}")
check("Formats has options", isinstance(body.get("options"), list) and len(body["options"]) >= 4)

# 12. Part 2: Video Download (360p MP4)
print("\n  [INFO] Testing Part 2 Media Download (360p)...")
dl_req = urllib.request.Request(
    BASE + "/api/video/download",
    data=json.dumps({"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "format_choice": "360p"}).encode(),
    headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
    method="POST",
)
try:
    with urllib.request.urlopen(dl_req, timeout=120) as resp:
        blob = resp.read()
        check("POST /api/video/download → 200", resp.status == 200)
        check("Downloaded media non-empty", len(blob) > 10000, f"bytes={len(blob)}")
except urllib.error.HTTPError as e:
    check("POST /api/video/download → 200", False, f"{e} | {e.read().decode()}")
except Exception as e:
    check("POST /api/video/download → 200", False, str(e))

print()
print(f"  {'ALL TESTS PASSED ✓' if PASS else 'SOME TESTS FAILED ✗'}")
print("  ==============================================\n")
sys.exit(0 if PASS else 1)
