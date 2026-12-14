-- dosen
-- depends: 

-- statement
CREATE TABLE dosen (
    id VARCHAR(36) PRIMARY KEY,
    dikti_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NULL,
    program_study VARCHAR(255) NULL,
    pt_name VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);