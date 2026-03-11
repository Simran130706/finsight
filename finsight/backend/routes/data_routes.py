from fastapi import APIRouter, Depends, UploadFile, File, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from typing import List
import pandas as pd
import io
import json

from database import get_db
import models
import auth
from etl_pipeline import run_etl_pipeline

router = APIRouter(prefix="/api/data", tags=["data"], dependencies=[Depends(auth.get_current_user)])

@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not (file.filename.endswith('.csv') or file.filename.endswith('.json')):
        raise HTTPException(status_code=400, detail="Only CSV and JSON files are supported.")
        
    contents = await file.read()
    
    try:
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        else:
            df = pd.read_json(io.BytesIO(contents))
            
        records = df.to_dict('records')
        count = 0
        
        for record in records:
            # Map standard columns, put rest in raw_data
            tx_id = str(record.get('transaction_id', f"TXN_{count}"))
            stg = models.StagingTransaction(
                transaction_id=tx_id,
                customer_id=str(record.get('customer_id', 'UNKNOWN')),
                account_id=str(record.get('account_id', 'UNKNOWN')),
                transaction_amount=record.get('transaction_amount', 0),
                transaction_time=pd.to_datetime(record.get('transaction_time')).to_pydatetime() if 'transaction_time' in record else pd.Timestamp.now().to_pydatetime(),
                location_id=str(record.get('location_id', 'UNKNOWN')),
                raw_data=record,
                status="pending"
            )
            db.add(stg)
            count += 1
            
        db.commit()
        
        return {
            "message": "Dataset uploaded successfully",
            "rows": count,
            "filename": file.filename
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/etl/run")
def trigger_etl(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    pending_count = db.query(models.StagingTransaction).filter(models.StagingTransaction.status == 'pending').count()
    if pending_count == 0:
        return {"message": "No pending data to process."}

    job = models.EtlJob(job_name="Manual Trigger", status="running")
    db.add(job)
    db.commit()
    db.refresh(job)
    
    background_tasks.add_task(run_etl_pipeline, db, job.job_id)
    
    return {"message": "ETL Pipeline started.", "job_id": job.job_id}

@router.get("/etl/status")
def get_etl_status(db: Session = Depends(get_db)):
    jobs = db.query(models.EtlJob).order_by(models.EtlJob.started_at.desc()).limit(10).all()
    return jobs

@router.get("/staging/preview")
def preview_staging(db: Session = Depends(get_db)):
    data = db.query(models.StagingTransaction).order_by(models.StagingTransaction.uploaded_at.desc()).limit(50).all()
    return data

@router.get("/quality")
def get_data_quality(db: Session = Depends(get_db)):
    jobs = db.query(models.EtlJob).filter(models.EtlJob.status == 'completed').order_by(models.EtlJob.completed_at.desc()).limit(1).first()
    
    if not jobs:
        return {
            "score": 100,
            "missing_values": 0,
            "duplicate_transactions": 0,
            "failed_records": 0
        }
    
    # Simple mocked quality score based on current run
    total_processed = max(jobs.records_processed, 1)
    failed_rate = jobs.records_failed / total_processed
    dupe_rate = jobs.duplicates_found / total_processed
    
    score = 100 - (failed_rate * 50) - (dupe_rate * 25)
    
    return {
        "score": max(min(round(score, 1), 100), 0),
        "missing_values": jobs.null_values_fixed,
        "duplicate_transactions": jobs.duplicates_found,
        "failed_records": jobs.records_failed
    }
