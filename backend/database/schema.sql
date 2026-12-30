-- AI-Powered Prep & Deploy Portal for Account-Ready Associates
-- Complete PostgreSQL Schema (15 normalized tables)

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'Associate' CHECK (role IN ('Admin', 'Associate', 'Trainer')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. accounts (Client Accounts)
CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description TEXT,
  min_assessment_pass_pct NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  min_mock_interview_pass_pct NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. account_skills
CREATE TABLE IF NOT EXISTS account_skills (
  id SERIAL PRIMARY KEY,
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  skill_name VARCHAR(100) NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  category VARCHAR(80) DEFAULT 'General',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_account_skill UNIQUE (account_id, skill_name)
);

-- 4. associate_profiles
CREATE TABLE IF NOT EXISTS associate_profiles (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  phone VARCHAR(30) DEFAULT '',
  department VARCHAR(100) DEFAULT 'Engineering',
  experience_level VARCHAR(30) NOT NULL DEFAULT 'Junior (1-2 yrs)'
    CHECK (experience_level IN ('Fresher', 'Junior (1-2 yrs)', 'Mid-Level (3-5 yrs)', 'Senior (5+ yrs)')),
  selected_account_id INT NULL REFERENCES accounts(id) ON DELETE SET NULL,
  bio TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. associate_skills
CREATE TABLE IF NOT EXISTS associate_skills (
  id SERIAL PRIMARY KEY,
  associate_id INT NOT NULL REFERENCES associate_profiles(id) ON DELETE CASCADE,
  skill_name VARCHAR(100) NOT NULL,
  proficiency VARCHAR(20) NOT NULL DEFAULT 'Beginner' CHECK (proficiency IN ('Beginner', 'Intermediate', 'Advanced')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_score NUMERIC(5,2) NULL,
  verified_at TIMESTAMP NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_associate_skill UNIQUE (associate_id, skill_name)
);

-- 6. learning_resources
CREATE TABLE IF NOT EXISTS learning_resources (
  id SERIAL PRIMARY KEY,
  skill_name VARCHAR(100) NOT NULL,
  topic_name VARCHAR(180) NOT NULL,
  description TEXT,
  revision_notes TEXT,
  resource_url VARCHAR(500),
  resource_type VARCHAR(30) NOT NULL DEFAULT 'Documentation' CHECK (resource_type IN ('YouTube', 'Documentation', 'Article')),
  estimated_minutes INT NOT NULL DEFAULT 30,
  created_by INT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. learning_progress
CREATE TABLE IF NOT EXISTS learning_progress (
  id SERIAL PRIMARY KEY,
  associate_id INT NOT NULL REFERENCES associate_profiles(id) ON DELETE CASCADE,
  resource_id INT NOT NULL REFERENCES learning_resources(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed')),
  completed_at TIMESTAMP NULL,
  CONSTRAINT uq_associate_resource UNIQUE (associate_id, resource_id)
);

-- 8. assessments
CREATE TABLE IF NOT EXISTS assessments (
  id SERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  category VARCHAR(100) NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 15,
  pass_percentage NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INT NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. questions
CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  assessment_id INT NULL REFERENCES assessments(id) ON DELETE SET NULL,
  category VARCHAR(100) NOT NULL,
  question_text TEXT NOT NULL,
  option_a VARCHAR(400) NOT NULL,
  option_b VARCHAR(400) NOT NULL,
  option_c VARCHAR(400) NOT NULL,
  option_d VARCHAR(400) NOT NULL,
  correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. assessment_attempts
CREATE TABLE IF NOT EXISTS assessment_attempts (
  id SERIAL PRIMARY KEY,
  associate_id INT NOT NULL REFERENCES associate_profiles(id) ON DELETE CASCADE,
  assessment_id INT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  total_questions INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  incorrect_answers INT NOT NULL DEFAULT 0,
  score_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP NULL
);

-- 11. assessment_answers
CREATE TABLE IF NOT EXISTS assessment_answers (
  id SERIAL PRIMARY KEY,
  attempt_id INT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id INT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option CHAR(1) NULL CHECK (selected_option IN ('A', 'B', 'C', 'D')),
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT uq_attempt_question UNIQUE (attempt_id, question_id)
);

-- 12. mock_interviews
CREATE TABLE IF NOT EXISTS mock_interviews (
  id SERIAL PRIMARY KEY,
  associate_id INT NOT NULL REFERENCES associate_profiles(id) ON DELETE CASCADE,
  trainer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id INT NULL REFERENCES accounts(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  scheduled_at TIMESTAMP NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 13. interview_questions
CREATE TABLE IF NOT EXISTS interview_questions (
  id SERIAL PRIMARY KEY,
  interview_id INT NOT NULL REFERENCES mock_interviews(id) ON DELETE CASCADE,
  skill_topic VARCHAR(100) NOT NULL,
  question_text TEXT NOT NULL,
  associate_answer TEXT,
  max_score INT NOT NULL DEFAULT 10,
  awarded_score NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  remarks TEXT
);

-- 14. interview_evaluations
CREATE TABLE IF NOT EXISTS interview_evaluations (
  id SERIAL PRIMARY KEY,
  interview_id INT NOT NULL UNIQUE REFERENCES mock_interviews(id) ON DELETE CASCADE,
  total_score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
  max_possible_score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
  percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  feedback TEXT,
  evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. readiness_reports
CREATE TABLE IF NOT EXISTS readiness_reports (
  id SERIAL PRIMARY KEY,
  associate_id INT NOT NULL UNIQUE REFERENCES associate_profiles(id) ON DELETE CASCADE,
  account_id INT NULL REFERENCES accounts(id) ON DELETE SET NULL,
  skill_completion_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  latest_assessment_pct NUMERIC(5,2) NULL,
  latest_interview_pct NUMERIC(5,2) NULL,
  readiness_status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
    CHECK (readiness_status IN ('READY', 'NEEDS IMPROVEMENT', 'PENDING')),
  areas_for_improvement TEXT,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
