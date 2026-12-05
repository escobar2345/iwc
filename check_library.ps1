$ErrorActionPreference = 'Continue'
Write-Output '=== 1) /api/ai/courses (is Photosynthesis still served?) ==='
try {
  $r = Invoke-RestMethod -Uri 'http://127.0.0.1:5055/api/ai/courses' -TimeoutSec 10
  Write-Output ("AI_COURSES count=" + @($r.courses).Count)
  foreach ($c in @($r.courses)) { Write-Output (" - id=" + $c.id + " title=" + $c.title + " topic=" + $c.topic + " status=" + $c.status) }
} catch { Write-Output ("AI_COURSES_FAIL: " + $_.Exception.Message) }

Write-Output '=== 2) /api/library/graphic-design-branding (student own shelf) ==='
try {
  $r = Invoke-RestMethod -Uri 'http://127.0.0.1:5055/api/library/graphic-design-branding' -TimeoutSec 20
  Write-Output ("LIBRARY count=" + @($r.library).Count)
  foreach ($d in @($r.library)) { Write-Output (" - " + $d.topic_no + " | " + $d.title + " | " + $d.tag + " | " + $d.download) }
} catch { Write-Output ("LIBRARY_FAIL: " + $_.Exception.Message) }

Write-Output '=== 3) /api/library/pdf/... topic 1 (real PDF?) ==='
try {
  $resp = Invoke-WebRequest -Uri 'http://127.0.0.1:5055/api/library/pdf/graphic-design-branding/1' -TimeoutSec 40 -UseBasicParsing
  $ct = ''
  if ($resp.Headers.ContainsKey('Content-Type')) { $ct = $resp.Headers['Content-Type'] }
  Write-Output ("PDF status=" + $resp.StatusCode + " type=" + $ct + " bytes=" + $resp.RawContentLength)
} catch { Write-Output ("PDF_FAIL: " + $_.Exception.Message) }
