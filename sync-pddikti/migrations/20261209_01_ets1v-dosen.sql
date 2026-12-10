-- dosen
-- depends: 

-- statement
CREATE TABLE dosen (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dikti_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    nidn VARCHAR(255) NOT NULL,
    nuptk VARCHAR(255) NOT NULL,
    program_study VARCHAR(255) NULL,
    pt_name VARCHAR(255) NULL,
    pt_nickname VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);