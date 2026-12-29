-- ============================================================
-- QueueWise Seed Data
-- Run after schema is created (spring.jpa.hibernate.ddl-auto=update)
-- ============================================================

-- Admin user (password: admin123)
INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
VALUES ('Admin User', 'admin@queuewise.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LjXO0aHMFrq',
        'ADMIN', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- Regular test user (password: user123)
INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
VALUES ('John Doe', 'john@example.com',
        '$2a$10$8K1p/a0dL1LXMIgoEDFrwOfMQs93z1V3JU0Kn3XkjQ6FYTpnRmR1.',
        'USER', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
VALUES ('Jane Smith', 'jane@example.com',
        '$2a$10$8K1p/a0dL1LXMIgoEDFrwOfMQs93z1V3JU0Kn3XkjQ6FYTpnRmR1.',
        'USER', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- Sample queues
INSERT INTO queues (name, location, description, active_counters, status, current_token, last_token_issued, created_at, updated_at)
VALUES
('City Bank — Token Service', 'Ground Floor, Main Branch', 'Banking services including account opening, loans, and general queries.', 3, 'OPEN', 0, 0, NOW(), NOW()),
('Municipal Corporation Counter', 'Block B, Room 102', 'Property tax, water bill, and civic document services.', 2, 'OPEN', 0, 0, NOW(), NOW()),
('Government Hospital OPD', 'OPD Wing, Gate 1', 'Out-patient consultations. Please carry your prescription.', 4, 'OPEN', 0, 0, NOW(), NOW()),
('Passport Seva Kendra', 'Level 2, City Centre', 'Passport application and renewal services.', 5, 'OPEN', 0, 0, NOW(), NOW()),
('Electricity Board Office', 'Near City Park', 'Bill payments, new connections, and complaints.', 2, 'PAUSED', 0, 0, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Sample service_metrics (simulated historical data for predictions)
-- Queue 1 — Bank: busy 10 AM-2 PM
INSERT INTO service_metrics (queue_id, day_of_week, hour_slot, average_service_time, average_wait_time, sample_count, updated_at)
SELECT q.id, d.dow, h.hour, st.svc, st.svc * 3.5, 20, NOW()
FROM queues q
CROSS JOIN (VALUES (1),(2),(3),(4),(5),(6),(7)) AS d(dow)
CROSS JOIN (VALUES (9),(10),(11),(12),(13),(14),(15),(16)) AS h(hour)
CROSS JOIN (
    VALUES
    (9, 150.0),(10, 180.0),(11, 210.0),(12, 240.0),
    (13, 250.0),(14, 200.0),(15, 160.0),(16, 130.0)
) AS st(hr, svc)
WHERE q.name LIKE '%Bank%' AND h.hour = st.hr
ON CONFLICT (queue_id, day_of_week, hour_slot) DO NOTHING;
