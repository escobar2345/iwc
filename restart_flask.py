"""Restart the BOI RSU Flask API server (backend/app/boi-rsu/api_server.py) on :5055.

Kills whatever holds :5055, launches `python api_server.py` from its own folder
using the backend venv (falling back to system Pythons), waits, probes /api/status.
"""
import os
import socket
import subprocess
import sys
import time

ROOT = r"C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main"
API_DIR = os.path.join(ROOT, "backend", "app", "boi-rsu")
VENV_PY = os.path.join(ROOT, "backend", ".venv", "Scripts", "python.exe")
SYSTEM_PY = os.path.join(r"C:\Users\Admin\AppData\Local\Programs\Python", "Python312", "python.exe")
FALLBACK_PYS = [VENV_PY, SYSTEM_PY, sys.executable]
PORT = 5055


def pick_python():
    for py in FALLBACK_PYS:
        if not py or not os.path.exists(py):
            continue
        try:
            out = subprocess.run([py, "-c", "import flask; print(flask.__version__)"],
                                 capture_output=True, text=True, timeout=20)
        except Exception as exc:
            print(f"py {py} bad: {exc}", flush=True)
            continue
        if out.returncode == 0:
            print(f"using python: {py} (flask {out.stdout.strip()})", flush=True)
            return py
        print(f"py {py} missing flask: {out.stderr[-160:]}", flush=True)
    raise SystemExit("no usable python with flask found")


def free_port():
    try:
        import psutil
        for conn in psutil.net_connections(kind="inet"):
            if conn.laddr and conn.laddr.port == PORT and conn.status == "LISTEN":
                print(f"killing pid {conn.pid} holding :{PORT}", flush=True)
                try:
                    psutil.Process(conn.pid).terminate()
                except Exception:
                    pass
                time.sleep(1.5)
    except ImportError:
        sock = socket.socket()
        if sock.connect_ex(("127.0.0.1", PORT)) == 0:
            sock.close()
            raise SystemExit(f"port {PORT} busy and psutil unavailable")
        sock.close()


def probe(tries=40):
    for i in range(tries):
        time.sleep(2)
        try:
            import urllib.request
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/health", timeout=3) as r:
                body = r.read().decode("utf-8", "replace")
                print(f"[try {i + 1}] UP -> {body[:300]}", flush=True)
                return True
        except Exception as exc:
            print(f"[try {i + 1}] not yet: {str(exc)[:110]}", flush=True)
    return False


def main():
    free_port()
    py = pick_python()
    log = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "flask_run.log"), "a", encoding="utf-8")
    if os.name == "nt":
        kwargs = dict(cwd=API_DIR, stdout=log, stderr=subprocess.STDOUT,
                      creationflags=subprocess.DETACHED_PROCESS)
    else:
        kwargs = dict(cwd=API_DIR, stdout=log, stderr=subprocess.STDOUT,
                      start_new_session=True)
    proc = subprocess.Popen([py, "api_server.py"], **kwargs)
    print(f"launched pid {proc.pid}", flush=True)
    ok = probe()
    print("ALL_UP" if ok else "NOT_UP", flush=True)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()