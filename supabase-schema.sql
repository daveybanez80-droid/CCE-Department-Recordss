-- ==========================================================================
-- CCE Department Records — Supabase Database Schema
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- ==========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================================================
-- STUDENTS TABLE
-- ==========================================================================
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    student_id TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    program TEXT NOT NULL,
    year_level INTEGER CHECK (year_level >= 1 AND year_level <= 5),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'on_leave')),
    student_type TEXT CHECK (student_type IN ('Regular', 'Irregular', 'Transferee', 'Graduating', 'Graduated', 'Probation / Re-admission')),
    enrollment_date DATE,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_students_email ON students(email);
CREATE INDEX idx_students_program ON students(program);
CREATE INDEX idx_students_status ON students(status);
CREATE INDEX idx_students_student_type ON students(student_type);
CREATE INDEX idx_students_year_level ON students(year_level);
CREATE INDEX idx_students_created_at ON students(created_at DESC);

-- Full-text search index
ALTER TABLE students ADD COLUMN search_vector TSVECTOR;
CREATE INDEX idx_students_search ON students USING GIN(search_vector);

-- Trigger to update search_vector
CREATE OR REPLACE FUNCTION update_students_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', COALESCE(NEW.full_name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.student_id, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.email, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.program, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_students_search_vector
    BEFORE INSERT OR UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_students_search_vector();

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================================================
-- INVENTORY TABLE
-- ==========================================================================
CREATE TABLE inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Equipment', 'Supplies', 'Furniture', 'Electronics', 'Software', 'Other')),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    min_threshold INTEGER NOT NULL DEFAULT 5 CHECK (min_threshold >= 0),
    location TEXT,
    unit TEXT,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_inventory_name ON inventory(name);
CREATE INDEX idx_inventory_category ON inventory(category);
CREATE INDEX idx_inventory_quantity ON inventory(quantity);
CREATE INDEX idx_inventory_location ON inventory(location);
CREATE INDEX idx_inventory_created_at ON inventory(created_at DESC);

-- Low stock view helper
CREATE INDEX idx_inventory_low_stock ON inventory(quantity, min_threshold) WHERE quantity <= min_threshold;

-- Full-text search index
ALTER TABLE inventory ADD COLUMN search_vector TSVECTOR;
CREATE INDEX idx_inventory_search ON inventory USING GIN(search_vector);

-- Trigger to update search_vector
CREATE OR REPLACE FUNCTION update_inventory_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.category, '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW.location, '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_inventory_search_vector
    BEFORE INSERT OR UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_inventory_search_vector();

CREATE TRIGGER trigger_update_inventory_updated_at
    BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================================================

-- Enable RLS
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- Policies: Allow authenticated users to read all
CREATE POLICY "Authenticated users can view students" ON students
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view inventory" ON inventory
    FOR SELECT TO authenticated USING (true);

-- Policies: Allow authenticated users to insert
CREATE POLICY "Authenticated users can insert students" ON students
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can insert inventory" ON inventory
    FOR INSERT TO authenticated WITH CHECK (true);

-- Policies: Allow authenticated users to update
CREATE POLICY "Authenticated users can update students" ON students
    FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can update inventory" ON inventory
    FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Policies: Allow authenticated users to delete
CREATE POLICY "Authenticated users can delete students" ON students
    FOR DELETE TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete inventory" ON inventory
    FOR DELETE TO authenticated USING (true);

-- ==========================================================================
-- STORAGE BUCKET FOR ORG CHART (optional)
-- ==========================================================================
-- Run this in Storage section or via SQL:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('assets', 'assets', true);
--
-- Then add policy:
-- CREATE POLICY "Public read access" ON storage.objects FOR SELECT USING (bucket_id = 'assets');
-- CREATE POLICY "Authenticated upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'assets');

-- ==========================================================================
-- SAMPLE DATA (Optional - for testing)
-- ==========================================================================

-- Sample students
INSERT INTO students (full_name, student_id, email, phone, program, year_level, status, enrollment_date, address) VALUES
    ('Maria Santos', 'STU-2024-001', 'maria.santos@university.edu', '+63 917 123 4567', 'Computer Science', 2, 'active', '2023-08-15', '123 Rizal St, Quezon City'),
    ('Juan Dela Cruz', 'STU-2024-002', 'juan.delacruz@university.edu', '+63 918 234 5678', 'Information Technology', 1, 'active', '2024-01-20', '456 Bonifacio Ave, Manila'),
    ('Ana Reyes', 'STU-2023-015', 'ana.reyes@university.edu', '+63 919 345 6789', 'Computer Engineering', 3, 'active', '2022-08-10', '789 Mabini St, Makati'),
    ('Carlos Garcia', 'STU-2022-008', 'carlos.garcia@university.edu', '+63 920 456 7890', 'Data Science', 4, 'active', '2021-08-12', '321 Luna Blvd, Pasig'),
    ('Sofia Martinez', 'STU-2021-022', 'sofia.martinez@university.edu', '+63 921 567 8901', 'Cybersecurity', 5, 'graduated', '2020-08-14', '654 Aquino Rd, Taguig')
ON CONFLICT (student_id) DO NOTHING;

-- Sample inventory
INSERT INTO inventory (name, category, quantity, min_threshold, location, unit, description) VALUES
    ('MacBook Pro 16"', 'Electronics', 10, 2, 'Room 101 - Lab A', 'pcs', 'Apple M3 Pro, 18GB RAM, 512GB SSD'),
    ('Dell UltraSharp 27"', 'Electronics', 15, 3, 'Room 101 - Lab A', 'pcs', '4K USB-C Monitor'),
    ('Whiteboard Markers', 'Supplies', 50, 10, 'Storage Cabinet B', 'boxes', 'Assorted colors, 12 pcs per box'),
    ('Ergonomic Office Chairs', 'Furniture', 20, 5, 'Room 202 - Faculty', 'pcs', 'Mesh back, adjustable lumbar'),
    ('Windows 11 Pro Licenses', 'Software', 30, 5, 'Digital', 'licenses', 'Volume license keys'),
    ('Arduino Uno R3 Kits', 'Equipment', 25, 5, 'Room 102 - Hardware Lab', 'kits', 'Starter kit with sensors'),
    ('Raspberry Pi 4 8GB', 'Equipment', 12, 3, 'Room 102 - Hardware Lab', 'pcs', 'Complete kit with case and power supply'),
    ('Network Cable Tester', 'Equipment', 3, 1, 'Room 103 - Network Lab', 'pcs', 'RJ45/RJ11 continuity tester'),
    ('Soldering Station', 'Equipment', 5, 1, 'Room 102 - Hardware Lab', 'pcs', 'Temperature controlled, 60W'),
    ('Multimeter Digital', 'Equipment', 8, 2, 'Room 102 - Hardware Lab', 'pcs', 'Auto-ranging, True RMS')
ON CONFLICT DO NOTHING;

-- ==========================================================================
-- VERIFICATION QUERIES
-- ==========================================================================
-- Run these to verify setup:
-- SELECT * FROM students ORDER BY created_at DESC LIMIT 5;
-- SELECT * FROM inventory ORDER BY created_at DESC LIMIT 5;
-- SELECT name, quantity, min_threshold, CASE WHEN quantity <= min_threshold THEN 'LOW' ELSE 'OK' END as status FROM inventory;
-- SELECT COUNT(*) as total_students FROM students;
-- SELECT COUNT(*) as total_inventory FROM inventory;