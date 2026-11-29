import sys, os, traceback
sys.path.insert(0, os.path.dirname(__file__))
try:
    from app.main import app
    print("[OK] app.main imported")
except Exception:
    traceback.print_exc()
    sys.exit(1)
try:
    from app.utils.auth import hash_password, verify_password, create_access_token
    h = hash_password("Test12345")
    print(f"[OK] hash_password produced: {h[:20]}...")
    ok = verify_password("Test12345", h)
    print(f"[OK] verify_password: {ok}")
    t = create_access_token({"sub": "1"})
    print(f"[OK] create_access_token: {t[:20]}...")
except Exception:
    traceback.print_exc()
    sys.exit(1)
try:
    from app.database import SessionLocal
    db = SessionLocal()
    from app.models.user import User
    db.query(User).first()
    print("[OK] DB query works")
    db.close()
except Exception:
    traceback.print_exc()
    sys.exit(1)
print("\n=== ALL BACKEND CHECKS PASSED ===")
