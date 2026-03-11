from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from database import engine, Base, SessionLocal
from routes import auth_routes, data_routes, analytics_routes, network_routes
import models
import asyncio
import json
import random
import time

Base.metadata.create_all(bind=engine)

app = FastAPI(title="FinSight Warehouse API")

@app.middleware("http")
async def log_requests(request, call_next):
    print(f"DEBUG: {request.method} {request.url} from {request.headers.get('origin')}")
    response = await call_next(request)
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(data_routes.router)
app.include_router(analytics_routes.router)
app.include_router(network_routes.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to FinSight API"}

# 1. System Monitoring Health
@app.get("/api/system/health")
def get_system_health():
    db = SessionLocal()
    try:
        # Simple health check metrics simulation
        recent_jobs = db.query(models.EtlJob).order_by(models.EtlJob.started_at.desc()).limit(10).all()
        success_rate = 100
        if recent_jobs:
            success_count = sum(1 for j in recent_jobs if j.status == 'completed')
            success_rate = (success_count / len(recent_jobs)) * 100
            
        staging_size = db.query(models.StagingTransaction).filter(models.StagingTransaction.status == 'pending').count()
        fact_size = db.query(models.FactTransaction).count()
        
        return {
            "status": "Healthy",
            "api_response_ms": random.randint(12, 45),
            "etl_success_rate": f"{success_rate:.1f}%",
            "pending_queue_size": staging_size,
            "warehouse_size": fact_size
        }
    finally:
        db.close()

# 2. Real-Time Risk Monitor via WebSocket
active_connections = []

@app.websocket("/ws/risk")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    db = SessionLocal()
    try:
        while True:
            # Attempt to pull a real high-risk transaction from the warehouse
            real_tx = db.query(models.FactTransaction).filter(models.FactTransaction.risk_score >= 5.0) \
                .order_by(func.random()).first()
            
            if real_tx:
                acc = db.query(models.DimAccount).filter(models.DimAccount.account_id == real_tx.account_key).first()
                tx_data = {
                    "id": real_tx.transaction_id,
                    "account": acc.original_account_id if acc else f"ACC-{real_tx.account_key}",
                    "amount": float(real_tx.transaction_amount),
                    "risk_score": float(real_tx.risk_score),
                    "type": real_tx.transaction_type,
                    "timestamp": real_tx.created_at.strftime("%H:%M:%S") if real_tx.created_at else time.strftime("%H:%M:%S")
                }
            else:
                # Fallback to simulation if warehouse is empty
                base_amount = random.uniform(5000, 500000)
                amount = float(round(float(base_amount), 2))
                
                risk = 1.0
                if amount > 200000:
                    risk = float(round(float(random.uniform(7.5, 9.8)), 2))
                elif amount > 50000:
                    risk = float(round(float(random.uniform(4.0, 7.0)), 2))
                    
                tx_data = {
                    "id": f"SIM-TX-{random.randint(1000,9999)}",
                    "account": f"SIM-ACC-{random.randint(1000,9999)}",
                    "amount": amount,
                    "risk_score": risk,
                    "type": random.choice(["Wire Transfer", "Online Purchase", "ATM Withdrawal", "ACH Deposit"]),
                    "timestamp": time.strftime("%H:%M:%S")
                }
            
            await websocket.send_text(json.dumps(tx_data))
            
            # Wait 3-6 seconds between pulses for a premium feel
            await asyncio.sleep(random.uniform(3.0, 6.0))
    except WebSocketDisconnect:
        active_connections.remove(websocket)
    finally:
        db.close()
