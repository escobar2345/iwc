$ErrorActionPreference = 'Stop'
$py = 'C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main\backend\.venv\Scripts\python.exe'
$api = 'C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main\backend\app\boi-rsu\api_server.py'
$out = 'C:\Users\Admin\Downloads\Miro-Fish-main\srv_clean.out.log'
$err = 'C:\Users\Admin\Downloads\Miro-Fish-main\srv_clean.err.log'

# Free the port first
Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne $PID } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$p = Start-Process -FilePath $py -ArgumentList $api -RedirectStandardOutput $out -RedirectStandardError $err -WindowStyle Hidden -PassThru
Write-Output ("launched pid " + $p.Id)
Start-Sleep -Seconds 12
try {
    $h = Invoke-RestMethod -Uri 'http://127.0.0.1:5055/health' -TimeoutSec 10
    Write-Output ("HEALTH_OK " + ($h | ConvertTo-Json -Compress))
} catch {
    Write-Output ("HEALTH_FAIL " + $_.Exception.Message)
}
Write-Output "--- srv_clean.out.log tail ---"
if (Test-Path $out) { Get-Content $out -Tail 15 }
Write-Output "--- srv_clean.err.log tail ---"
if (Test-Path $err) { Get-Content $err -Tail 15 }