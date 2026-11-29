"""Quick import test to catch any startup errors before running uvicorn."""
import sys
import os

# Add backend to path so imports work
sys.path.insert(0, os.path.dirname(__file__))

try:
    from app.main import app
    print("[PASS] app.main imported successfully")
except Exception as e:
    print(f"[FAIL] {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

try:
    from app.routers import auth, video
    print("[PASS] routers imported successfully")
except Exception as e:
    print(f"[FAIL] {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

print("\nAll imports OK — backend is ready to run.")
