Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host "  DIGITAL TWIN INTELLIGENCE PLATFORM (ECE FINAL YEAR)" -ForegroundColor Yellow
Write-Host "  1-Click Startup for Windows & Google Antigravity IDE" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor DarkYellow

$root = $PSScriptRoot

Write-Host "`nLaunching Backend Server in separate terminal..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy Bypass", "-File `"$root\start_backend.ps1`""

Start-Sleep -Seconds 3

Write-Host "Launching Frontend Server in separate terminal..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy Bypass", "-File `"$root\start_frontend.ps1`""

Start-Sleep -Seconds 2

Write-Host "`nAll services triggered!" -ForegroundColor Green
Write-Host "  - Frontend URL: http://localhost:5173" -ForegroundColor White
Write-Host "  - Backend API:  http://localhost:8000" -ForegroundColor White
Write-Host "  - API Swagger:  http://localhost:8000/docs" -ForegroundColor White
