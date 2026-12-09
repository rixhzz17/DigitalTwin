Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host "  Starting Digital Twin Platform Frontend (Vite / React)" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor DarkYellow

Set-Location "$PSScriptRoot\frontend"

Write-Host "`n[1/2] Verifying npm dependencies..." -ForegroundColor Cyan
npm install

Write-Host "`n[2/2] Launching Vite Dev Server at http://localhost:5173..." -ForegroundColor Green
npm run dev
