import pandas as pd
from sqlalchemy.orm import Session
import models
from datetime import datetime
import json
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def run_etl_pipeline(db: Session, job_id: int):
    try:
        job = db.query(models.EtlJob).filter(models.EtlJob.job_id == job_id).first()
        if not job:
            return

        # EXTRACT
        staging_data = db.query(models.StagingTransaction).filter(models.StagingTransaction.status == 'pending').all()
        if not staging_data:
            job.status = 'completed'
            job.completed_at = datetime.now()
            job.error_message = 'No data to process'
            db.commit()
            return
            
        records_processed = len(staging_data)
        
        # Convert to pandas DataFrame for Transform
        data = []
        for row in staging_data:
            data.append({
                "id": row.id,
                "transaction_id": row.transaction_id,
                "customer_id": row.customer_id,
                "account_id": row.account_id,
                "transaction_amount": float(row.transaction_amount) if row.transaction_amount else 0.0,
                "transaction_time": row.transaction_time,
                "location_id": row.location_id,
                "raw_data": row.raw_data or {}
            })
        
        df = pd.DataFrame(data)

        # TRANSFORM
        # Data Cleaning, Normalizing, Categorization
        null_count = df.isnull().sum().sum()
        
        # Deduplication
        initial_len = len(df)
        df = df.drop_duplicates(subset=['transaction_id'])
        duplicates = initial_len - len(df)
        
        df['transaction_amount'] = pd.to_numeric(df['transaction_amount'], errors='coerce').fillna(0)
        df['transaction_time'] = pd.to_datetime(df['transaction_time'], errors='coerce')
        df = df.dropna(subset=['transaction_id', 'transaction_time'])
        
        records_failed = len(staging_data) - len(df)
        
        # Risk Scoring Engine (Realistic)
        # Rules:
        # Transaction > 200,000 -> +3
        # Transaction from new location (or 'UNKNOWN') -> +2
        # More than 5 transactions in 1 hour -> +2
        # Transaction during unusual hours (12 AM - 5 AM) -> +1
        
        # Calculate velocity (> 5 tx per hour)
        if not df.empty:
            df['hour'] = df['transaction_time'].dt.floor('h')
            tx_counts = df.groupby(['account_id', 'hour']).size().reset_index(name='tx_count')
            df = pd.merge(df, tx_counts, on=['account_id', 'hour'], how='left')
        else:
            df['tx_count'] = 0

        def calculate_risk_advanced(row):
            score = 0
            # Higher sensitivity for demo: Amount > 10,000 (Catch Wire transfers)
            if row['transaction_amount'] > 10000:
                score += 3
            # Unusual hours (keeping same rule)
            if pd.notna(row['transaction_time']) and 0 <= row['transaction_time'].hour <= 5:
                score += 3
            # International transactions (flag as +2)
            country = row['raw_data'].get('country', 'USA').upper()
            if country != 'USA':
                score += 2
            # High velocity
            if row.get('tx_count', 0) > 3:
                score += 2
            return min(float(score), 10.0)

        df['risk_score'] = df.apply(calculate_risk_advanced, axis=1)
        df['is_fraudulent'] = df['risk_score'] >= 6.0
        
        # Provide some dummy categorizations for dimensions if they don't exist
        
        # LOAD
        for _, row in df.iterrows():
            # dim_customers
            cust = db.query(models.DimCustomer).filter(models.DimCustomer.original_customer_id == str(row['customer_id'])).first()
            if not cust:
                cust_name = row['raw_data'].get('customer_name', f"Customer {row['customer_id']}")
                cust_segment = row['raw_data'].get('customer_segment', "Retail")
                cust = models.DimCustomer(
                    original_customer_id=str(row['customer_id']),
                    customer_name=cust_name,
                    customer_segment=cust_segment,
                    risk_profile='High' if row['risk_score'] > 5 else 'Low'
                )
                db.add(cust)
                db.flush()

            # dim_accounts
            acc = db.query(models.DimAccount).filter(models.DimAccount.original_account_id == str(row['account_id'])).first()
            if not acc:
                acc_type = row['raw_data'].get('account_type', "Checking")
                acc = models.DimAccount(
                    original_account_id=str(row['account_id']),
                    account_type=acc_type,
                    status='Active'
                )
                db.add(acc)
                db.flush()

            # dim_locations
            loc_id_str = str(row['location_id'])
            loc = db.query(models.DimLocation).filter(models.DimLocation.original_location_id == loc_id_str).first()
            if not loc:
                loc = models.DimLocation(
                    original_location_id=loc_id_str,
                    country=row['raw_data'].get('country', "USA"),
                    region=row['raw_data'].get('region', "North America"),
                    city=row['raw_data'].get('city', "New York")
                )
                db.add(loc)
                db.flush()

            # dim_time
            t = row['transaction_time']
            time_dim = db.query(models.DimTime).filter(models.DimTime.transaction_time == t).first()
            if not time_dim:
                time_dim = models.DimTime(
                    transaction_time=t,
                    day_of_week=t.weekday(),
                    day_of_month=t.day,
                    month=t.month,
                    quarter=(t.month - 1) // 3 + 1,
                    year=t.year,
                    is_weekend=t.weekday() >= 5
                )
                db.add(time_dim)
                db.flush()
                
            # fact_transactions
            fact = db.query(models.FactTransaction).filter(models.FactTransaction.transaction_id == str(row['transaction_id'])).first()
            if not fact:
                tx_type = row['raw_data'].get('transaction_type', "Transfer")
                fact = models.FactTransaction(
                    transaction_id=str(row['transaction_id']),
                    customer_key=cust.customer_id,
                    account_key=acc.account_id,
                    location_key=loc.location_id,
                    time_key=time_dim.time_id,
                    transaction_amount=row['transaction_amount'],
                    transaction_type=tx_type,
                    risk_score=row['risk_score'],
                    is_fraudulent=row['is_fraudulent']
                )
                db.add(fact)
                
            # Update staging status
            stg = db.query(models.StagingTransaction).filter(models.StagingTransaction.id == row['id']).first()
            if stg:
                stg.status = 'processed'

        job.status = 'completed'
        job.records_processed = records_processed
        job.records_failed = records_failed
        job.duplicates_found = duplicates
        job.null_values_fixed = int(null_count)
        job.completed_at = datetime.now()
        db.commit()

    except Exception as e:
        logger.error(f"ETL failed: {e}")
        db.rollback()
        if 'job' in locals() and job:
            job.status = 'failed'
            job.error_message = str(e)
            job.completed_at = datetime.now()
            db.commit()
