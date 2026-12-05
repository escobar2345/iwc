$frontend = 'C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main\frontend'
$out = 'C:\Users\Admin\Downloads\Miro-Fish-main\vite.out.log'
$err = 'C:\Users\Admin\Downloads\Miro-Fish-main\vite.err.log'
$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','cd /d C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main\frontend && npm run dev' -RedirectStandardOutput $out -RedirectStandardError $err -WorkingDirectory $frontend -WindowStyle Hidden -PassThru
Write-Output ("launched " + $p.Id)
Start-Sleep -Seconds 14
Write-Output "--- vite.out.log ---"
if (Test-Path $out) { Get-Content $out -Tail 25 }
Write-Output "--- vite.err.log ---"
if (Test-Path $err) { Get-Content $err -Tail 25 }