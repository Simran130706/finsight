-- Schema for FinSight Warehouse
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE staging_transactions (
    id SERIAL PRIMARY KEY,
    transaction_id VARCHAR(255),
    customer_id VARCHAR(255),
    account_id VARCHAR(255),
    transaction_amount NUMERIC(15, 2),
    transaction_time TIMESTAMP,
    location_id VARCHAR(255),
    raw_data JSONB, -- Incase additional fields are provided
    status VARCHAR(50) DEFAULT 'pending', -- pending, processed, failed
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Dimension Tables
CREATE TABLE dim_customers (
    customer_id SERIAL PRIMARY KEY,
    original_customer_id VARCHAR(255) UNIQUE,
    customer_name VARCHAR(255),
    customer_segment VARCHAR(100),
    risk_profile VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE dim_accounts (
    account_id SERIAL PRIMARY KEY,
    original_account_id VARCHAR(255) UNIQUE,
    account_type VARCHAR(100),
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE dim_locations (
    location_id SERIAL PRIMARY KEY,
    original_location_id VARCHAR(255) UNIQUE,
    country VARCHAR(100),
    region VARCHAR(100),
    city VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE dim_time (
    time_id SERIAL PRIMARY KEY,
    transaction_time TIMESTAMP UNIQUE,
    day_of_week INT,
    day_of_month INT,
    month INT,
    quarter INT,
    year INT,
    is_weekend BOOLEAN
);

-- Fact Table
CREATE TABLE fact_transactions (
    fact_id SERIAL PRIMARY KEY,
    transaction_id VARCHAR(255) UNIQUE,
    customer_key INT REFERENCES dim_customers(customer_id),
    account_key INT REFERENCES dim_accounts(account_id),
    location_key INT REFERENCES dim_locations(location_id),
    time_key INT REFERENCES dim_time(time_id),
    transaction_amount NUMERIC(15, 2),
    transaction_type VARCHAR(100),
    risk_score NUMERIC(5, 2),
    is_fraudulent BOOLEAN,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE etl_jobs (
    job_id SERIAL PRIMARY KEY,
    job_name VARCHAR(255),
    status VARCHAR(50),
    records_processed INT DEFAULT 0,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT
);
