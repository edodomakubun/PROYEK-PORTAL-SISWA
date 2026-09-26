PRAGMA foreign_keys=OFF;

-- 1. Rename existing table
ALTER TABLE student_mutations RENAME TO student_mutations_old;

-- 2. Recreate table with 'cancelled' allowed in status CHECK constraint
CREATE TABLE student_mutations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    mutation_type TEXT NOT NULL CHECK (mutation_type IN ('pindah_sekolah', 'tidak_bersekolah')),
    mutation_date TEXT NOT NULL,
    reason TEXT NOT NULL,
    destination_school TEXT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    rejection_note TEXT NULL,
    reviewed_by TEXT NULL,
    reviewed_at DATETIME NULL,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 3. Copy data from old table to new table
INSERT INTO student_mutations (
    id, student_id, mutation_type, mutation_date, reason, destination_school,
    status, rejection_note, reviewed_by, reviewed_at, created_by, created_at
)
SELECT 
    id, student_id, mutation_type, mutation_date, reason, destination_school,
    status, rejection_note, reviewed_by, reviewed_at, created_by, created_at
FROM student_mutations_old;

-- 4. Drop temporary old table
DROP TABLE student_mutations_old;

-- 5. Recreate indexes
CREATE INDEX IF NOT EXISTS idx_student_mutations_student ON student_mutations(student_id);
CREATE INDEX IF NOT EXISTS idx_student_mutations_status ON student_mutations(status);

PRAGMA foreign_keys=ON;
