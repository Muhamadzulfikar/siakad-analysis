-- dosen_teaching_history
-- depends: 

-- statement
CREATE TABLE dosen_teaching_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dosen_dikti_id VARCHAR(100) NOT NULL,
    semester VARCHAR(100) NOT NULL,
    course_code VARCHAR(100) NOT NULL,
    class_code VARCHAR(100) NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    pt_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lecturer_teaching (dosen_dikti_id, semester, course_code, class_code)
);
