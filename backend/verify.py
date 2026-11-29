import sys

packages = ["fastapi", "uvicorn", "yt_dlp", "sqlalchemy", "passlib", "jose"]
all_pass = True

for pkg in packages:
    try:
        __import__(pkg)
        print(f"  [PASS]  {pkg}")
    except ImportError as e:
        print(f"  [FAIL]  {pkg} — {e}")
        all_pass = False

import os
nm = os.path.join(os.path.dirname(__file__), "..", "frontend", "node_modules")
if os.path.isdir(nm):
    print("  [PASS]  frontend/node_modules exists")
else:
    print("  [FAIL]  frontend/node_modules missing")
    all_pass = False

print()
if all_pass:
    print("  ALL CHECKS PASSED")
else:
    print("  SOME CHECKS FAILED")

sys.exit(0 if all_pass else 1)
