SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------
-- 1. Core Tables
-- -----------------------------------------------------------

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    username VARCHAR(255) UNIQUE NOT NULL,
    preferences TEXT,
    passwordhash VARCHAR(128),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    module VARCHAR(50) NOT NULL,      -- e.g., 'employee', 'payroll', 'machines'
    action VARCHAR(50) NOT NULL,      -- e.g., 'view', 'edit', 'approve', 'control'
    name VARCHAR(100) GENERATED ALWAYS AS (CONCAT(module, ':', action)) STORED UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Common Values table
CREATE TABLE IF NOT EXISTS common_values (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    value VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Department table
CREATE TABLE IF NOT EXISTS department (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) UNIQUE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Position table
CREATE TABLE IF NOT EXISTS `position` (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) UNIQUE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Machines table
CREATE TABLE IF NOT EXISTS machines (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ip VARCHAR(15) UNIQUE,
    location VARCHAR(255),
    current_status BOOLEAN DEFAULT 1,
    status BOOLEAN DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Widgets table
CREATE TABLE IF NOT EXISTS widgets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Section table
CREATE TABLE IF NOT EXISTS section (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    department_id INT NOT NULL,
    CONSTRAINT fk_section_department FOREIGN KEY (department_id) REFERENCES department(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- User-Permission junction table
CREATE TABLE IF NOT EXISTS user_permission (
    user_id INT NOT NULL,
    permission_id INT NOT NULL,
    PRIMARY KEY (user_id, permission_id),
    CONSTRAINT fk_user_permission_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_user_permission_permission FOREIGN KEY (permission_id) REFERENCES permissions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Salary table
CREATE TABLE IF NOT EXISTS salary (
    id INT PRIMARY KEY AUTO_INCREMENT,
    gross_salary DECIMAL(10,2),
    transport_allowance DECIMAL(10,2),
    house_allowance DECIMAL(10,2),
    daily_rate DECIMAL(8,2),
    rank VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Shift table
CREATE TABLE IF NOT EXISTS shift (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    one_in_time TIME,
    one_out_time TIME,
    two_in_time TIME,
    two_out_time TIME,
    three_in_time TIME,
    three_out_time TIME,
    four_in_time TIME,
    four_out_time TIME,
    five_in_time TIME,
    five_out_time TIME,
    six_in_time TIME,
    six_out_time TIME,
    seven_in_time TIME,
    seven_out_time TIME,
    gap INT,
    amount_of_date INT,
    remarks TEXT,
    created_by_user_id INT,
    approved_by_user_id INT,
    CONSTRAINT fk_shift_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_shift_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 2. Employee Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS employee (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    sex CHAR(1),
    phone VARCHAR(20),
    department_id INT,
    position_id INT,
    amount_leave_amount INT,
    registered_by_user_id INT,
    confirmed_by_user_id INT,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP NULL,
    terminated_by_user_id INT,
    birth_day DATE,
    birth_place VARCHAR(255),
    personal_interview TEXT,
    personal_email VARCHAR(255),
    permanent_address TEXT,
    employment_status VARCHAR(50),
    salary_id INT,
    shift_id INT,
    account_number VARCHAR(50),
    current_status BOOLEAN DEFAULT 1,
    job_title VARCHAR(100),
    tin_number VARCHAR(50),
    pension VARCHAR(50),
    CONSTRAINT fk_employee_dept FOREIGN KEY (department_id) REFERENCES department(id),
    CONSTRAINT fk_employee_pos FOREIGN KEY (position_id) REFERENCES `position`(id),
    CONSTRAINT fk_employee_salary FOREIGN KEY (salary_id) REFERENCES salary(id),
    CONSTRAINT fk_employee_shift FOREIGN KEY (shift_id) REFERENCES shift(id),
    CONSTRAINT fk_employee_creator FOREIGN KEY (registered_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_employee_confirmer FOREIGN KEY (confirmed_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 3. Leaves Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS leaves (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    leave_type VARCHAR(50),
    start_date DATE,
    end_date DATE,
    reason TEXT,
    requested_by_user_id INT,
    approved_by_user_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_leaves_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT fk_leaves_requester FOREIGN KEY (requested_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_leaves_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 4. Termination Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS termination (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    reason TEXT,
    type VARCHAR(50),
    date DATE,
    requested_by_user_id INT,
    approved_by_user_id INT,
    CONSTRAINT fk_termination_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT fk_termination_requester FOREIGN KEY (requested_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_termination_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 5. Change of Status Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS change_of_status (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    change_type VARCHAR(50) NOT NULL,
    date_effective DATE NOT NULL,
    old_salary DECIMAL(10,2),
    new_salary DECIMAL(10,2),
    old_position_id INT,
    new_position_id INT,
    old_department_id INT,
    new_department_id INT,
    reason TEXT,
    requested_by_user_id INT,
    approved_by_user_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cos_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT fk_cos_old_pos FOREIGN KEY (old_position_id) REFERENCES `position`(id),
    CONSTRAINT fk_cos_new_pos FOREIGN KEY (new_position_id) REFERENCES `position`(id),
    CONSTRAINT fk_cos_old_dept FOREIGN KEY (old_department_id) REFERENCES department(id),
    CONSTRAINT fk_cos_new_dept FOREIGN KEY (new_department_id) REFERENCES department(id),
    CONSTRAINT fk_cos_requester FOREIGN KEY (requested_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_cos_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 6. OT and OT Request Tables
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS ot (
    id INT PRIMARY KEY AUTO_INCREMENT,
    date DATE,
    in_time TIME,
    out_time TIME,
    request_id VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ot_request (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    ot_id INT NOT NULL,
    date DATE,
    in_time TIME,
    out_time TIME,
    requested_by_user_id INT,
    approved_by_user_id INT,
    CONSTRAINT fk_ot_request_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT fk_ot_request_ot FOREIGN KEY (ot_id) REFERENCES ot(id),
    CONSTRAINT fk_ot_request_requester FOREIGN KEY (requested_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_ot_request_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 7. Attendance Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    date_time DATETIME NOT NULL,
    employee_id INT NOT NULL,
    machine_id INT,
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT fk_attendance_machine FOREIGN KEY (machine_id) REFERENCES machines(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 8. Payroll Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS payroll (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    payroll_date DATE,
    period_year_month VARCHAR(7),
    payroll_year SMALLINT,
    payroll_month SMALLINT,
    days_per_month SMALLINT,
    basic_salary DECIMAL(10,2),
    transport_allowance DECIMAL(10,2),
    house_allowance DECIMAL(10,2),
    gross_salary DECIMAL(10,2),
    tax DECIMAL(10,2),
    office_loans DECIMAL(10,2),
    other_loans DECIMAL(10,2),
    pay_back DECIMAL(10,2),
    total_working_days SMALLINT,
    daily_rate_avg DECIMAL(8,2),
    net_salary DECIMAL(10,2),
    amount DECIMAL(10,2),
    total_deduction DECIMAL(10,2),
    net_pay DECIMAL(10,2),
    CONSTRAINT fk_payroll_employee FOREIGN KEY (employee_id) REFERENCES employee(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- -----------------------------------------------------------
-- 9. Session Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS session (
    id INT PRIMARY KEY AUTO_INCREMENT,
    session_id VARCHAR(255) UNIQUE NOT NULL,
    user_id INT,
    user_agent TEXT,
    cookie TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL,
    revoked BOOLEAN DEFAULT 0,
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 10. Setting Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS setting (
    id INT PRIMARY KEY AUTO_INCREMENT,
    page_name_link VARCHAR(255),
    setting VARCHAR(255) NOT NULL,
    value TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------
-- 11. Activity Log Table
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS activitylog (
    id INT PRIMARY KEY AUTO_INCREMENT,
    table_name VARCHAR(100),
    record_id INT,
    action VARCHAR(50),
    old_data JSON,
    new_data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;