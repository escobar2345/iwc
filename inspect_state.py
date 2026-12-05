"""Inspect the backend state for STU0007 + key files."""
import json, os

p = os.path.expanduser('~/.openclaw-boirsu/workspace/students/students.json')
d = json.load(open(p))
r = d.get('STU0007', {})
print('STU0007 keys:', list(r.keys()))
print('career_path:', r.get('career_path'))
print('course_name:', r.get('course_name'))
print('payment_status:', r.get('payment_status'))
print('access_paid_through:', repr(r.get('access_paid_through')))
print('verified_refs:', r.get('verified_refs'))
print('fee_payments:', r.get('fee_payments'))
print('attendance_records:', r.get('attendance_records'))
print('current_month:', r.get('current_month'))
print('last_payment_kind:', r.get('last_payment_kind'))
print('last_payment_at:', r.get('last_payment_at'))

tt = os.path.expanduser('~/.openclaw-boirsu/workspace/timetables/daily_plans.json')
print('\n--- daily_plans exists:', os.path.exists(tt))
if os.path.exists(tt):
    dd = json.load(open(tt))
    print('daily_plans top-level:', list(dd.keys()) if isinstance(dd, dict) else type(dd).__name__, len(dd))
