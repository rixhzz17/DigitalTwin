Write-Host "==========================================================" -ForegroundColor DarkYellow
Write-Host "  Starting Digital Twin Platform Backend (FastAPI / Uvicorn)" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor DarkYellow

Set-Location "$PSScriptRoot\backend"

Write-Host "`n[1/2] Verifying Python dependencies..." -ForegroundColor Cyan
pip install -r requirements.txt

Write-Host "`n[2/2] Launching Uvicorn Server at http://localhost:8000..." -ForegroundColor Green
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
