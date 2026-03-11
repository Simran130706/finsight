from sqlalchemy import Column, Integer, String, Numeric, DateTime, Boolean, ForeignKey, JSON
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="Analyst")  # Admin, Analyst, Risk Officer
    created_at = Column(DateTime, default=func.now())

class StagingTransaction(Base):
    __tablename__ = "staging_transactions"
    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String)
    customer_id = Column(String)
    account_id = Column(String)
    transaction_amount = Column(Numeric(15, 2))
    transaction_time = Column(DateTime)
    location_id = Column(String)
    raw_data = Column(JSON)
    status = Column(String, default="pending")
    uploaded_at = Column(DateTime, default=func.now())

class DimCustomer(Base):
    __tablename__ = "dim_customers"
    customer_id = Column(Integer, primary_key=True, index=True)
    original_customer_id = Column(String, unique=True)
    customer_name = Column(String)
    customer_segment = Column(String)
    risk_profile = Column(String)

class DimAccount(Base):
    __tablename__ = "dim_accounts"
    account_id = Column(Integer, primary_key=True, index=True)
    original_account_id = Column(String, unique=True)
    account_type = Column(String)
    status = Column(String)

class DimLocation(Base):
    __tablename__ = "dim_locations"
    location_id = Column(Integer, primary_key=True, index=True)
    original_location_id = Column(String, unique=True)
    country = Column(String)
    region = Column(String)
    city = Column(String)

class DimTime(Base):
    __tablename__ = "dim_time"
    time_id = Column(Integer, primary_key=True, index=True)
    transaction_time = Column(DateTime, unique=True)
    day_of_week = Column(Integer)
    day_of_month = Column(Integer)
    month = Column(Integer)
    quarter = Column(Integer)
    year = Column(Integer)
    is_weekend = Column(Boolean)

class FactTransaction(Base):
    __tablename__ = "fact_transactions"
    fact_id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String, unique=True)
    customer_key = Column(Integer, ForeignKey("dim_customers.customer_id"))
    account_key = Column(Integer, ForeignKey("dim_accounts.account_id"))
    location_key = Column(Integer, ForeignKey("dim_locations.location_id"))
    time_key = Column(Integer, ForeignKey("dim_time.time_id"))
    transaction_amount = Column(Numeric(15, 2))
    transaction_type = Column(String)
    risk_score = Column(Numeric(5, 2))
    is_fraudulent = Column(Boolean)
    created_at = Column(DateTime, default=func.now())

class EtlJob(Base):
    __tablename__ = "etl_jobs"
    job_id = Column(Integer, primary_key=True, index=True)
    job_name = Column(String)
    status = Column(String)
    records_processed = Column(Integer, default=0)
    records_failed = Column(Integer, default=0)
    duplicates_found = Column(Integer, default=0)
    null_values_fixed = Column(Integer, default=0)
    started_at = Column(DateTime, default=func.now())
    completed_at = Column(DateTime)
    error_message = Column(String)
