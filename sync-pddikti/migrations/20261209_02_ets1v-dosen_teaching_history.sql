-- dosen_teaching_history
-- depends: 

-- statement
CREATE TABLE dosen_teaching_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dosen_id VARCHAR(36) NOT NULL,
    semester VARCHAR(100) NOT NULL,
    course_code VARCHAR(100) NOT NULL,
    class_code VARCHAR(100) NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    pt_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dosen_id) REFERENCES dosen(id) ON DELETE CASCADE,
    UNIQUE KEY uq_lecturer_teaching (dosen_id, semester, course_code, class_code)
);
