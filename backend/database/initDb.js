const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function ensureDatabaseExists(dbName) {
  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const res = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (res.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName.replace(/"/g, '')}"`);
      console.log(`Database "${dbName}" created.`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }
}

async function initDatabase() {
  const dbName = process.env.DB_NAME || 'prep_deploy_portal';
  await ensureDatabaseExists(dbName);

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
  });

  await client.connect();
  try {
    console.log('Connected to PostgreSQL database. Running schema.sql...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schemaSql);
    console.log('PostgreSQL schema created successfully.');

    const { rows } = await client.query('SELECT COUNT(*)::int AS user_count FROM users');
    if (rows[0].user_count > 0) {
      console.log('Database already contains data. Skipping seed.');
      return;
    }

    console.log('Seeding initial data...');
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const trainerHash = await bcrypt.hash('Trainer@123', 10);
    const assocHash = await bcrypt.hash('Associate@123', 10);

    // 1. Users
    await client.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES
       ('Sarah Jenkins', 'admin@prepdeploy.com', $1, 'Admin'),
       ('Marcus Vance', 'trainer@prepdeploy.com', $2, 'Trainer'),
       ('Priya Nair', 'priya.trainer@prepdeploy.com', $3, 'Trainer'),
       ('Aarav Sharma', 'aarav@prepdeploy.com', $4, 'Associate'),
       ('Elena Rodriguez', 'elena@prepdeploy.com', $5, 'Associate'),
       ('Liam Chen', 'liam@prepdeploy.com', $6, 'Associate'),
       ('Neha Patel', 'neha@prepdeploy.com', $7, 'Associate')`,
      [adminHash, trainerHash, trainerHash, assocHash, assocHash, assocHash, assocHash]
    );

    // 2. Client Accounts
    await client.query(
      `INSERT INTO accounts (name, description, min_assessment_pass_pct, min_mock_interview_pass_pct, status) VALUES
       ('FinTech Core Banking', 'Enterprise Java & Microservices platform for real-time payment processing and ledger settlements.', 75.00, 75.00, 'Active'),
       ('Cloud E-Commerce Suite', 'High-throughput retail order management and RESTful API integration platform.', 70.00, 70.00, 'Active'),
       ('HealthCare Data Hub', 'HIPAA-compliant patient analytics and SQL-intensive reporting microservices.', 70.00, 75.00, 'Active'),
       ('Legacy ERP Modernization', 'Migration of monolithic enterprise modules to Spring Boot.', 65.00, 70.00, 'Inactive')`
    );

    // 3. Account Skills
    await client.query(
      `INSERT INTO account_skills (account_id, skill_name, is_mandatory, category) VALUES
       (1, 'Java', TRUE, 'Java'),
       (1, 'Spring Boot', TRUE, 'Spring Boot'),
       (1, 'REST API', TRUE, 'REST API'),
       (1, 'SQL', TRUE, 'SQL'),
       (1, 'Microservices', TRUE, 'Microservices'),
       (1, 'Docker', FALSE, 'DevOps'),
       (2, 'Java', TRUE, 'Java'),
       (2, 'Spring Boot', TRUE, 'Spring Boot'),
       (2, 'REST API', TRUE, 'REST API'),
       (2, 'SQL', FALSE, 'SQL'),
       (2, 'Microservices', FALSE, 'Microservices'),
       (3, 'SQL', TRUE, 'SQL'),
       (3, 'Java', TRUE, 'Java'),
       (3, 'REST API', TRUE, 'REST API'),
       (3, 'Spring Boot', FALSE, 'Spring Boot')`
    );

    // 4. Associate Profiles
    await client.query(
      `INSERT INTO associate_profiles (user_id, phone, department, experience_level, selected_account_id, bio) VALUES
       (4, '+1-555-0101', 'Backend Engineering', 'Junior (1-2 yrs)', 1, 'Focused on Java backend systems and distributed APIs.'),
       (5, '+1-555-0102', 'Cloud & Integration', 'Mid-Level (3-5 yrs)', 1, 'Full-stack Java developer preparing for FinTech Core Banking.'),
       (6, '+1-555-0103', 'Platform Engineering', 'Fresher', 2, 'Computer science graduate upskilling in Spring Boot and REST APIs.'),
       (7, '+1-555-0104', 'Data & APIs', 'Junior (1-2 yrs)', 3, 'Backend developer with strong SQL and Java foundations.')`
    );

    // 5. Associate Skills
    await client.query(
      `INSERT INTO associate_skills (associate_id, skill_name, proficiency, is_verified, verified_score, verified_at) VALUES
       (1, 'Java', 'Intermediate', TRUE, 80.00, NOW()),
       (1, 'SQL', 'Intermediate', TRUE, 80.00, NOW()),
       (1, 'REST API', 'Beginner', FALSE, NULL, NULL),
       (2, 'Java', 'Advanced', TRUE, 90.00, NOW()),
       (2, 'Spring Boot', 'Advanced', TRUE, 85.00, NOW()),
       (2, 'REST API', 'Advanced', TRUE, 90.00, NOW()),
       (2, 'SQL', 'Intermediate', TRUE, 80.00, NOW()),
       (2, 'Microservices', 'Intermediate', TRUE, 80.00, NOW()),
       (3, 'Java', 'Beginner', FALSE, NULL, NULL),
       (3, 'SQL', 'Beginner', FALSE, NULL, NULL),
       (4, 'SQL', 'Advanced', TRUE, 95.00, NOW()),
       (4, 'Java', 'Intermediate', TRUE, 80.00, NOW()),
       (4, 'REST API', 'Intermediate', FALSE, NULL, NULL)`
    );

    // 6. Learning Resources
    await client.query(
      `INSERT INTO learning_resources (skill_name, topic_name, description, revision_notes, resource_url, resource_type, estimated_minutes, created_by) VALUES
       ('Java', 'Java 17+ Streams, Lambdas & Concurrency', 'Master functional programming with Stream API, Optional, CompletableFuture, and thread-safe collections.', 'Key points: 1) Streams are lazy and single-use. 2) Use ConcurrentHashMap over synchronizedMap. 3) Prefer try-with-resources for AutoCloseable.', 'https://docs.oracle.com/en/java/javase/17/docs/api/', 'Documentation', 45, 1),
       ('Java', 'JVM Memory Model & Garbage Collection', 'Understand Heap, Stack, Metaspace, G1GC, and diagnosing memory leaks.', 'Remember: Young Gen (Eden + Survivor) vs Old Gen. Use -Xmx/-Xms flags wisely.', 'https://www.youtube.com/watch?v=4y1b4y1b4y1', 'YouTube', 35, 1),
       ('Spring Boot', 'Spring Boot Auto-Configuration & DI', 'Deep dive into @SpringBootApplication, IoC container, Bean lifecycle, and application.yml profiles.', 'Constructor injection is preferred over field @Autowired for testability and immutability.', 'https://spring.io/guides/gs/spring-boot/', 'Documentation', 50, 1),
       ('Spring Boot', 'Spring Data JPA & Transaction Management', 'Learn JpaRepository, @Transactional propagation/isolation, and avoiding N+1 query problems.', 'Use JOIN FETCH or @EntityGraph to prevent N+1 queries. Keep @Transactional at the Service layer.', 'https://docs.spring.io/spring-data/jpa/reference/', 'Documentation', 60, 1),
       ('REST API', 'RESTful API Design & HTTP Semantics', 'Best practices for resource naming, idempotency, status codes (200, 201, 204, 400, 401, 403, 404, 409, 500), and pagination.', 'GET/PUT/DELETE are idempotent; POST is not. Always return consistent error payloads.', 'https://restfulapi.net/', 'Article', 30, 1),
       ('REST API', 'JWT Authentication & Spring Security', 'Stateless authentication, filter chains, CORS configuration, and role-based access control.', 'Never store sensitive data in JWT payload; validate signature and expiration on every request.', 'https://www.youtube.com/watch?v=7Q17ubqLfaM', 'YouTube', 45, 1),
       ('SQL', 'Advanced SQL Joins, Window Functions & Indexing', 'Master INNER/LEFT/CROSS joins, CTEs, ROW_NUMBER/RANK, and B-Tree index optimization.', 'Avoid SELECT * in production; use EXPLAIN ANALYZE to inspect query execution plans.', 'https://use-the-index-luke.com/', 'Article', 55, 1),
       ('SQL', 'ACID Transactions & Normalization', 'Understand 1NF, 2NF, 3NF, isolation levels (Read Committed, Repeatable Read, Serializable), and deadlocks.', 'Prevent deadlocks by acquiring locks in a consistent order across transactions.', 'https://www.postgresql.org/docs/current/mvcc.html', 'Documentation', 40, 1),
       ('Microservices', 'Microservices Architecture & Service Discovery', 'Learn bounded contexts, API Gateway, Eureka/Consul discovery, and Config Server patterns.', 'Design around business capabilities; each service owns its own database.', 'https://microservices.io/patterns/microservices.html', 'Article', 50, 1),
       ('Microservices', 'Resilience4j Circuit Breaker & Event-Driven Messaging', 'Implement Circuit Breaker, Retry, Rate Limiter, and asynchronous messaging with Kafka/RabbitMQ.', 'Circuit Breaker states: CLOSED -> OPEN -> HALF_OPEN. Always define fallback methods.', 'https://resilience4j.readme.io/docs', 'Documentation', 45, 1)`
    );

    // 7. Learning Progress
    await client.query(
      `INSERT INTO learning_progress (associate_id, resource_id, status, completed_at) VALUES
       (1, 1, 'Completed', NOW()),
       (1, 7, 'Completed', NOW()),
       (2, 1, 'Completed', NOW()),
       (2, 3, 'Completed', NOW()),
       (2, 5, 'Completed', NOW()),
       (2, 7, 'Completed', NOW()),
       (2, 9, 'Completed', NOW())`
    );

    // 8. Assessments
    await client.query(
      `INSERT INTO assessments (title, description, category, duration_minutes, pass_percentage, is_active, created_by) VALUES
       ('Java Core & Concurrency Assessment', 'Evaluates OOP, Collections, Streams, Exceptions, and Multithreading in Java.', 'Java', 15, 70.00, TRUE, 1),
       ('Spring Boot & JPA Mastery', 'Covers Dependency Injection, Spring MVC, Data JPA, and Transactions.', 'Spring Boot', 15, 70.00, TRUE, 1),
       ('REST API Design & Security', 'Tests HTTP methods, status codes, versioning, and JWT security.', 'REST API', 12, 70.00, TRUE, 1),
       ('SQL Querying & Optimization', 'Evaluates Joins, Aggregations, Indexing, and ACID transactions.', 'SQL', 15, 70.00, TRUE, 1),
       ('Microservices & Distributed Systems', 'Covers API Gateway, Circuit Breakers, Saga pattern, and Messaging.', 'Microservices', 15, 70.00, TRUE, 1)`
    );

    // 9. Questions
    await client.query(
      `INSERT INTO questions (assessment_id, category, question_text, option_a, option_b, option_c, option_d, correct_option) VALUES
       (1, 'Java', 'Which collection class provides thread-safe operations without locking the entire map?', 'HashMap', 'Hashtable', 'ConcurrentHashMap', 'TreeMap', 'C'),
       (1, 'Java', 'What is the return type of a Java Stream terminal operation like collect()?', 'Stream', 'The collected result container (e.g., List, Set, Map)', 'Optional', 'void', 'B'),
       (1, 'Java', 'Which keyword prevents a method from being overridden in a subclass?', 'static', 'private', 'final', 'abstract', 'C'),
       (1, 'Java', 'In Java, which interface must be implemented to use an object in a try-with-resources block?', 'Serializable', 'AutoCloseable', 'Cloneable', 'Comparable', 'B'),
       (1, 'Java', 'What does the volatile keyword guarantee in Java multithreading?', 'Atomicity of compound operations', 'Visibility of changes across threads', 'Mutual exclusion like synchronized', 'Deadlock prevention', 'B'),
       (2, 'Spring Boot', 'Which annotation combines @Configuration, @EnableAutoConfiguration, and @ComponentScan?', '@SpringBootConfiguration', '@RestController', '@SpringBootApplication', '@EnableWebMvc', 'C'),
       (2, 'Spring Boot', 'Which dependency injection type is recommended by the Spring team for mandatory dependencies?', 'Field injection', 'Setter injection', 'Constructor injection', 'Static injection', 'C'),
       (2, 'Spring Boot', 'What is the default scope of a Spring Bean?', 'Prototype', 'Request', 'Session', 'Singleton', 'D'),
       (2, 'Spring Boot', 'Which annotation is used to handle exceptions globally across all @RestController classes?', '@ExceptionHandler', '@ControllerAdvice / @RestControllerAdvice', '@ResponseStatus', '@Transactional', 'B'),
       (2, 'Spring Boot', 'In Spring Data JPA, which annotation helps prevent N+1 query problems by fetching associations eagerly in one query?', '@EntityGraph', '@Transient', '@GeneratedValue', '@Column', 'A'),
       (3, 'REST API', 'Which HTTP status code is most appropriate when a new resource is successfully created via POST?', '200 OK', '201 Created', '204 No Content', '202 Accepted', 'B'),
       (3, 'REST API', 'Which set of HTTP methods are all considered idempotent?', 'GET, POST, PUT', 'GET, PUT, DELETE', 'POST, PATCH, DELETE', 'POST, PUT, OPTIONS', 'B'),
       (3, 'REST API', 'Which HTTP status code indicates the client is authenticated but lacks permission to access the resource?', '401 Unauthorized', '400 Bad Request', '403 Forbidden', '404 Not Found', 'C'),
       (3, 'REST API', 'Where should a JWT bearer token typically be sent in an HTTP API request?', 'URL query string', 'Authorization header as Bearer <token>', 'Cookie without HttpOnly', 'Request body of GET', 'B'),
       (3, 'REST API', 'What does HTTP 204 No Content indicate?', 'Server error occurred', 'Request succeeded and there is no response body', 'Resource moved permanently', 'Rate limit exceeded', 'B'),
       (4, 'SQL', 'Which SQL clause is used to filter groups created by GROUP BY?', 'WHERE', 'HAVING', 'ORDER BY', 'DISTINCT', 'B'),
       (4, 'SQL', 'Which JOIN returns all rows from the left table and matched rows from the right table (NULL if no match)?', 'INNER JOIN', 'RIGHT JOIN', 'LEFT JOIN', 'CROSS JOIN', 'C'),
       (4, 'SQL', 'What does the I in ACID stand for?', 'Integrity', 'Isolation', 'Indexing', 'Immutability', 'B'),
       (4, 'SQL', 'Which data structure is most commonly used by relational databases for standard indexes?', 'Hash Table only', 'B-Tree / B+Tree', 'Linked List', 'Stack', 'B'),
       (4, 'SQL', 'Which SQL window function assigns a unique sequential integer to rows within a partition?', 'RANK()', 'DENSE_RANK()', 'ROW_NUMBER()', 'SUM()', 'C'),
       (5, 'Microservices', 'What is the primary purpose of the Circuit Breaker pattern in microservices?', 'Encrypt database passwords', 'Prevent cascading failures when a downstream service is failing', 'Balance CPU load across threads', 'Compile Java bytecode faster', 'B'),
       (5, 'Microservices', 'Which pattern is commonly used to manage distributed transactions across multiple microservices?', 'Singleton Pattern', 'Saga Pattern', 'Factory Pattern', 'Adapter Pattern', 'B'),
       (5, 'Microservices', 'What role does an API Gateway play in a microservices architecture?', 'Stores all microservice tables in one DB', 'Provides a single entry point for routing, auth, and rate limiting', 'Replaces unit testing', 'Compiles frontend React code', 'B'),
       (5, 'Microservices', 'In microservices, the Database-per-Service pattern ensures:', 'All services share one schema', 'Loose coupling and independent deployability of services', 'No network calls are ever needed', 'SQL joins work across services directly', 'B'),
       (5, 'Microservices', 'When a Circuit Breaker is in the OPEN state, what happens to incoming requests?', 'They are forwarded normally', 'They fail fast without calling the failing service', 'They are queued indefinitely', 'The server restarts automatically', 'B')`
    );

    // 10. Assessment Attempts
    await client.query(
      `INSERT INTO assessment_attempts (associate_id, assessment_id, total_questions, correct_answers, incorrect_answers, score_percentage, passed, submitted_at) VALUES
       (1, 1, 5, 4, 1, 80.00, TRUE, NOW()),
       (1, 4, 5, 4, 1, 80.00, TRUE, NOW()),
       (2, 1, 5, 5, 0, 100.00, TRUE, NOW()),
       (2, 2, 5, 4, 1, 80.00, TRUE, NOW()),
       (2, 5, 5, 4, 1, 80.00, TRUE, NOW()),
       (4, 4, 5, 5, 0, 100.00, TRUE, NOW())`
    );

    // 11. Mock Interviews
    await client.query(
      `INSERT INTO mock_interviews (associate_id, trainer_id, account_id, title, scheduled_at, status) VALUES
       (2, 2, 1, 'FinTech Core Banking Technical Round 1', NOW() - INTERVAL '2 days', 'Completed'),
       (1, 2, 1, 'FinTech Core Banking Readiness Check', NOW() + INTERVAL '2 days', 'Scheduled'),
       (4, 3, 3, 'HealthCare Data Hub SQL & API Evaluation', NOW() - INTERVAL '1 day', 'Completed')`
    );

    // 12. Interview Questions
    await client.query(
      `INSERT INTO interview_questions (interview_id, skill_topic, question_text, associate_answer, max_score, awarded_score, remarks) VALUES
       (1, 'Java', 'Explain ConcurrentHashMap internal locking in Java 8+.', 'Uses CAS and synchronized blocks on individual bin nodes rather than segment locks.', 10, 9.00, 'Accurate and concise.'),
       (1, 'Spring Boot', 'How do you handle distributed transactions or rollbacks in Spring Boot?', 'Use @Transactional for local DB and Saga pattern for cross-service.', 10, 8.50, 'Good practical understanding.'),
       (1, 'Microservices', 'How does Resilience4j Circuit Breaker transition between states?', 'Closed -> Open on failure threshold -> Half-Open after wait duration.', 10, 8.50, 'Clear explanation.'),
       (3, 'SQL', 'How would you optimize a slow reporting query joining 4 large tables?', 'Check EXPLAIN plan, add composite indexes on join/filter columns, avoid SELECT *.', 10, 9.00, 'Strong indexing knowledge.'),
       (3, 'REST API', 'Explain idempotency in PUT vs POST.', 'PUT replaces resource state so repeating has same effect; POST creates new resources.', 10, 8.00, 'Solid answer.')`
    );

    // 13. Interview Evaluations
    await client.query(
      `INSERT INTO interview_evaluations (interview_id, total_score, max_possible_score, percentage, passed, feedback) VALUES
       (1, 26.00, 30.00, 86.67, TRUE, 'Elena demonstrated strong command over Java concurrency, Spring Boot, and Microservices resilience. Ready for FinTech Core Banking deployment.'),
       (3, 17.00, 20.00, 85.00, TRUE, 'Neha has excellent SQL optimization skills. Needs to complete REST API verification assessment.')`
    );

    // 14. Readiness Reports
    await client.query(
      `INSERT INTO readiness_reports (associate_id, account_id, skill_completion_pct, latest_assessment_pct, latest_interview_pct, readiness_status, areas_for_improvement) VALUES
       (1, 1, 40.00, 80.00, NULL, 'PENDING', 'Verify REST API, Spring Boot, and Microservices skills; Complete scheduled Mock Interview'),
       (2, 1, 100.00, 80.00, 86.67, 'READY', 'None - All account requirements met'),
       (3, 2, 0.00, NULL, NULL, 'PENDING', 'Verify Java, Spring Boot, REST API skills; Complete technical assessment and mock interview'),
       (4, 3, 66.67, 100.00, 85.00, 'NEEDS IMPROVEMENT', 'Verify REST API skill to reach 100% mandatory skill completion')`
    );

    console.log('Seed data inserted successfully!');
    console.log('Demo Accounts:');
    console.log('  Admin:     admin@prepdeploy.com / Admin@123');
    console.log('  Trainer:   trainer@prepdeploy.com / Trainer@123');
    console.log('  Associate: aarav@prepdeploy.com / Associate@123 (PENDING)');
    console.log('  Associate: elena@prepdeploy.com / Associate@123 (READY)');
  } finally {
    await client.end();
  }
}

initDatabase().catch((err) => {
  console.error('PostgreSQL initialization failed:', err.message || err);
  process.exit(1);
});
