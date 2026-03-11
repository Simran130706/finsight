from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
import io
import csv

from database import get_db
import models
import auth

router = APIRouter(prefix="/api/analytics", tags=["analytics"])
#  dependencies=[Depends(auth.get_current_user)]

@router.get("/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_tx = db.query(models.FactTransaction).count()
    high_risk_tx = db.query(models.FactTransaction).filter(models.FactTransaction.is_fraudulent == True).count()
    total_datasets = db.query(models.EtlJob).filter(models.EtlJob.status == 'completed').count()
    
    avg_score = db.query(func.avg(models.FactTransaction.risk_score)).scalar() or 0.0
    
    return {
        "totalTransactions": total_tx,
        "alertsToday": high_risk_tx,
        "avgRiskScore": float(avg_score),
        "systemHealth": "99.9%"
    }

@router.get("/dashboard/charts")
def get_dashboard_charts(db: Session = Depends(get_db)):
    # Simple aggregations for charts
    
    # 1. Volume over time
    volume_over_time = db.query(
        models.DimTime.year.label("year"),
        models.DimTime.month.label("month"),
        func.sum(models.FactTransaction.transaction_amount).label("volume")
    ).join(models.FactTransaction, models.DimTime.time_id == models.FactTransaction.time_key) \
    .group_by(models.DimTime.year, models.DimTime.month).order_by(models.DimTime.year, models.DimTime.month).all()
    
    # 2. Region-based distribution
    region_dist = db.query(
        models.DimLocation.region,
        func.count(models.FactTransaction.fact_id).label("count")
    ).join(models.FactTransaction, models.DimLocation.location_id == models.FactTransaction.location_key) \
    .group_by(models.DimLocation.region).all()
    
    # 3. Customer Segments
    customer_segments = db.query(
        models.DimCustomer.customer_segment,
        func.count(models.DimCustomer.customer_id).label("count")
    ).group_by(models.DimCustomer.customer_segment).all()
    
    # 4. Risk Dist
    risk_dist = db.query(
        models.FactTransaction.risk_score,
        func.count(models.FactTransaction.fact_id).label("count")
    ).group_by(models.FactTransaction.risk_score).all()
    
    # 5. Recent Alerts (Threshold lowered to 3.0 for demo visibility)
    recent_alerts_query = db.query(models.FactTransaction) \
        .filter(models.FactTransaction.risk_score >= 3.0) \
        .order_by(models.FactTransaction.created_at.desc()).limit(4).all()
    recent_alerts = []
    for ra in recent_alerts_query:
         acc = db.query(models.DimAccount).filter(models.DimAccount.account_id == ra.account_key).first()
         loc = db.query(models.DimLocation).filter(models.DimLocation.location_id == ra.location_key).first()
         recent_alerts.append({
             "id": ra.transaction_id,
             "account": acc.original_account_id if acc else "UNKNOWN",
             "amount": f"₹{float(ra.transaction_amount):,.2f}",
             "location": loc.country if loc else "Unknown",
             "score": float(ra.risk_score)
         })
         
    # 6. Suspicious Accounts
    suspicious_accounts = []
    suspicious_query = db.query(
         models.FactTransaction.account_key,
         func.count(models.FactTransaction.fact_id).label('flags')
    ).filter(models.FactTransaction.risk_score >= 6.0).group_by(models.FactTransaction.account_key) \
     .order_by(func.count(models.FactTransaction.fact_id).desc()).limit(3).all()
     
    for sa in suspicious_query:
         acc = db.query(models.DimAccount).filter(models.DimAccount.account_id == sa.account_key).first()
         cust = db.query(models.DimCustomer).filter(models.DimCustomer.customer_id == acc.account_id).first() if acc else None
         suspicious_accounts.append({
             "id": acc.original_account_id if acc else f"ACC-{sa.account_key}",
             "owner": cust.customer_name if cust else "Unknown Entity",
             "flags": sa.flags,
             "status": "Frozen" if sa.flags >= 10 else "Under Review" if sa.flags >= 5 else "Monitored"
         })

    return {
        "volumeOverTime": [{"name": f"{t.month}/{t.year}", "volume": float(t.volume)} for t in volume_over_time],
        "regionDistribution": [{"name": r.region or 'Unknown', "value": r.count} for r in region_dist],
        "customerSegments": [{"name": c.customer_segment or 'Unknown', "value": c.count} for c in customer_segments],
        "riskDistribution": [{"name": f"Score {float(c.risk_score)}", "value": c.count} for c in risk_dist],
        "recentAlerts": recent_alerts,
        "suspiciousAccounts": suspicious_accounts
    }

@router.get("/reports/export")
def export_reports(type: str = "csv", db: Session = Depends(get_db)):
    # Export transactions report as CSV
    transactions = db.query(
        models.FactTransaction.transaction_id,
        models.FactTransaction.transaction_amount,
        models.FactTransaction.transaction_type,
        models.FactTransaction.risk_score,
        models.FactTransaction.is_fraudulent
    ).limit(500).all()
    
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(["Transaction ID", "Amount", "Type", "Risk Score", "Fraudulent"])
    
    for tx in transactions:
        writer.writerow([tx.transaction_id, tx.transaction_amount, tx.transaction_type, tx.risk_score, tx.is_fraudulent])
        
    response = StreamingResponse(iter([stream.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=transactions_report.csv"
    return response

class QueryBuilderRequest(BaseModel):
    metric: str # SUM, COUNT, AVG
    dimension: str # region, customer_segment, transaction_type
    
@router.post("/query-builder")
def build_custom_query(request: QueryBuilderRequest, db: Session = Depends(get_db)):
    base_query = db.query()
    
    metric_map = {
        "SUM": func.sum(models.FactTransaction.transaction_amount).label("value"),
        "COUNT": func.count(models.FactTransaction.fact_id).label("value"),
        "AVG": func.avg(models.FactTransaction.risk_score).label("value")
    }
    
    dimension_map = {
        "region": models.DimLocation.region,
        "customer_segment": models.DimCustomer.customer_segment,
        "transaction_type": models.FactTransaction.transaction_type
    }
    
    selected_metric = metric_map.get(request.metric, metric_map["COUNT"])
    
    # Provide a default dimension string explicitly to satisfy type checking
    dim_key = request.dimension if request.dimension in dimension_map else "transaction_type"
    selected_dimension = dimension_map[dim_key]
    
    query = db.query(selected_dimension.label("name"), selected_metric)
    
    if request.dimension == "region":
        query = query.join(models.FactTransaction, models.DimLocation.location_id == models.FactTransaction.location_key)
    elif request.dimension == "customer_segment":
        query = query.join(models.FactTransaction, models.DimCustomer.customer_id == models.FactTransaction.customer_key)
        
    results = query.group_by(selected_dimension).all()
    
    return {"data": [{"name": r.name or 'Unknown', "value": float(r.value)} for r in results]}

@router.get("/risk/monitoring")
def get_risk_monitoring_data(db: Session = Depends(get_db)):
    # Calculate real risk metrics from the warehouse
    critical_alerts = db.query(models.FactTransaction).filter(models.FactTransaction.risk_score >= 5.0).count()
    under_watch = db.query(models.FactTransaction).filter(models.FactTransaction.risk_score >= 3.0).count()
    avg_score = db.query(func.avg(models.FactTransaction.risk_score)).scalar() or 0.0
    
    # Identify the most suspicious accounts based on their highest risk transaction
    suspicious_accounts = []
    suspicious_query = db.query(
         models.FactTransaction.account_key,
         func.max(models.FactTransaction.risk_score).label('max_score'),
         func.count(models.FactTransaction.fact_id).label('flags')
    ).filter(models.FactTransaction.risk_score >= 3.0).group_by(models.FactTransaction.account_key) \
     .order_by(func.max(models.FactTransaction.risk_score).desc()).limit(10).all()
     
    for sa in suspicious_query:
         acc = db.query(models.DimAccount).filter(models.DimAccount.account_id == sa.account_key).first()
         # Customer relation is usually 1:1 with account in this simplified schema
         cust = db.query(models.DimCustomer).filter(models.DimCustomer.customer_id == sa.account_key).first() 
         
         suspicious_accounts.append({
             "id": acc.original_account_id if acc else f"ACC-{sa.account_key}",
             "name": cust.customer_name if cust else "Corporate Entity",
             "score": int(float(sa.max_score) * 10), # scale to 0-100 for UI bar
             "triggers": ["High Velocity", "High Amount"] if sa.max_score > 9 else ["Regional Anomaly"],
             "status": "Flagged" if sa.max_score > 9 else "Under Review"
         })
         
    return {
        "criticalAlerts": critical_alerts,
        "accountsUnderWatch": under_watch,
        "globalRiskIndex": round(float(avg_score), 1) if avg_score else 0.0,
        "suspiciousAccounts": suspicious_accounts
    }
