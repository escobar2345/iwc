# -*- coding: utf-8 -*-
"""Isolated smoke test for the priced-PDF Paystack wiring + read-only lock.

Everything network/DB-touching is monkeypatched to temp fakes, so this never
contacts Paystack, Supabase or the real students store.
Run:  python smoke_priced_books.py   (from the backend/ directory)
"""
import json
import os
import sys
import tempfile

BACKEND = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   "Miro-Fish-main", "backend", "app", "boi-rsu")
sys.path.insert(0, BACKEND)

import boirsu                      # noqa: E402
import api_server                  # noqa: E402

TMP = tempfile.mkdtemp(prefix="boismoke_")
INDEX_PATH = os.path.join(TMP, "textbooks_index.json")
BOOKS_DIR = os.path.join(TMP, "textbooks")
STUDENTS_PATH = os.path.join(TMP, "students.json")
os.makedirs(BOOKS_DIR, exist_ok=True)

FAKE_PDF = b"%PDF-1.4 fake bytes for smoke test"

# ---- monkeypatches ----------------------------------------------------------
boirsu._textbooks_index_path = lambda: INDEX_PATH
boirsu.TEXTBOOKS_DIR = BOOKS_DIR
boirsu._students_file_path = lambda: STUDENTS_PATH

_STUDENTS = {"STUTEST": {"student_id": "STUTEST", "email": "stu@test.dev",
                         "name": "Test Student", "payment_status": "paid"}}
boirsu.load_students = lambda: {k: dict(v) for k, v in _STUDENTS.items()}
boirsu._students_file_load = lambda: {k: dict(v) for k, v in _STUDENTS.items()}

def _fake_save(students):
    _STUDENTS.clear()
    _STUDENTS.update(students)
boirsu.save_students = _fake_save
boirsu._mirror_payment_local = lambda lst: None

class _FakePaystackResp:
    def __init__(self, amount_kobo):
        self.status_code = 200
        self._amount = amount_kobo
    def json(self):
        return {"data": {"status": "success", "amount": self._amount,
                         "customer": {"email": "stu@test.dev"}}}

boirsu.requests.get = lambda url, headers=None, timeout=0: _FakePaystackResp(
    500000 if "ref-ok" in url else 100000)     # ok = N5000, low = N1000
api_server.broadcast = lambda name, data: None

def _buyers():
    with open(INDEX_PATH, encoding="utf-8") as fh:
        idx = json.load(fh)
    row = next(t for t in idx if t["id"] == "pdf_booka")
    return row.get("purchased_by") or []

# ---- seed the library index -------------------------------------------------
for tb_id in ("pdf_booka", "pdf_bookb"):
    with open(os.path.join(BOOKS_DIR, tb_id + ".pdf"), "wb") as fh:
        fh.write(FAKE_PDF)
with open(INDEX_PATH, "w", encoding="utf-8") as fh:
    json.dump([
        {"id": "pdf_booka", "kind": "pdf-textbook", "title": "Priced Book",
         "tag": "PDF TextBook", "pages": 3, "size": "0.1 MB", "price": 5000,
         "read_only": False, "pdf_id": "pdf_booka", "course": ""},
        {"id": "pdf_bookb", "kind": "pdf-textbook", "title": "Locked Book",
         "tag": "PDF TextBook", "pages": 2, "size": "0.1 MB", "price": 0,
         "read_only": True, "pdf_id": "pdf_bookb", "course": ""},
    ], fh)

c = api_server.app.test_client()
ok = []

def check(label, cond, extra=""):
    ok.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + label + (("  -> " + str(extra)[:160]) if extra else ""))
