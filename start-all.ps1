Write-Host "Starting Story AI..." -ForegroundColor Cyan

# ML
Start-Process powershell -ArgumentList "-NoExit", "-Command", "
cd ml_service;
.\venv\Scripts\activate;
python app.py
"

# Backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "
cd backend;
mvn spring-boot:run
"

# Frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "
cd frontend;
npm run dev
"

# RAG
Start-Process powershell -ArgumentList "-NoExit", "-Command", "
cd rag;
uvicorn rag_api:app --reload --port 8001
"

# RAG2
Start-Process powershell -ArgumentList "-NoExit", "-Command", "
cd rag2.0;
python rag_api.py
"

Write-Host "All services started"