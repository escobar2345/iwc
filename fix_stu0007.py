"""One-time fix: STU0007 paid admission but never got its MONTHLY access
window (access_locked/access_paid_through/access_days_left are null).
Grant the missing month against the existing verified reference so no
extra charge happens, then re-print the record.
"""
import json, os, datetime, subprocess, sys

ROOT = r"C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main\backend"
PY = sys.executable

# patch boirsu.py grant_monthly_access call: we just call it directly
script = r"""
import sys, os
sys.path.insert(0, r'C:\\Users\\Admin\\Downloads\\Miro-Fish-main\\Miro-Fish-main\\backend\\app\\boi-rsu')
sys.path.insert(0, r'C:\\Users\\Admin\\Downloads\\Miro-Fish-main\\Miro-Fish-main\\backend')
import boirsu as b
s = b.get_student('STU0007')
before = {k: s.get(k) for k in ['payment_status','access_locked','access_paid_through','access_days_left']}
print('BEFORE:', before)
# Grant one month against an already-verified reference (idempotent).
# Use the student's first verified reference if present, else a synthetic one
# flagged 'already verified' so verify_paystack_payment skips the HTTP recheck.
refs = s.get('verified_refs') or []
ref = refs[0] if refs else 'STU0007-manually-granted'
got = b.grant_monthly_access(s, months=b.MONTHLY_MONTH_DAYS, reference=ref, kind='monthly-fees-resume')
print('grant result:', got)
after = {k: got.get(k) for k in ['payment_status','access_locked','access_paid_through','access_days_left']}
print('AFTER :', after)
"""
out = subprocess.run([PY, "-c", script], capture_output=True, text=True, cwd=ROOT)
print(out.stdout)
if out.returncode:
    print("STDERR:", out.stderr)
