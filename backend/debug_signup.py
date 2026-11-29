"""Test signup endpoint directly to capture the real error."""
import sys, json, urllib.request, urllib.error, time

def req(method, path, body=None, token=None):
    url = "http://localhost:8000" + path
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body_bytes = e.read()
        try:
            return e.code, json.loads(body_bytes)
        except:
            return e.code, body_bytes.decode()

email = f"debugtest_{int(time.time())}@test.com"
print(f"\nTesting signup with email: {email}")
code, body = req("POST", "/api/auth/signup", {
    "full_name": "Debug User",
    "email": email,
    "password": "Password123!"
})
print(f"Status: {code}")
print(f"Body: {json.dumps(body, indent=2) if isinstance(body, dict) else body}")
