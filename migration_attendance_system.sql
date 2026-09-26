-- Migration: Add Tables for Attendance (Absensi Siswa) and Teacher Subject Assignments

-- 1. Table: subjects (Mata Pelajaran)
CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Default Subjects untuk Sekolah Dasar
INSERT OR IGNORE INTO subjects (id, code, name, description) VALUES
(1, 'PA-BP', 'Pendidikan Agama dan Budi Pekerti', 'Mata Pelajaran Agama dan Budi Pekerti'),
(2, 'PPKN', 'Pendidikan Pancasila', 'Pendidikan Kewarganegaraan dan Pancasila'),
(3, 'BIN', 'Bahasa Indonesia', 'Bahasa dan Sastra Indonesia'),
(4, 'MTK', 'Matematika', 'Matematika dan Berhitung'),
(5, 'IPAS', 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', 'Sains dan Sosial Tematik'),
(6, 'PJOK', 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', 'Olahraga dan Kesehatan Jasmani'),
(7, 'SBK', 'Seni Budaya dan Prakarya', 'Kesenian dan Keterampilan'),
(8, 'BING', 'Bahasa Inggris', 'Bahasa Inggris Dasar'),
(9, 'MULOK', 'Muatan Lokal', 'Kearifan Lokal dan Budaya Daerah');

-- 2. Table: teacher_subject_assignments (Penugasan Guru Mata Pelajaran ke Kelas)
CREATE TABLE IF NOT EXISTS teacher_subject_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id TEXT NOT NULL,
    subject_id INTEGER NOT NULL,
    class_name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE(teacher_id, subject_id, class_name)
);

CREATE INDEX IF NOT EXISTS idx_tsa_teacher ON teacher_subject_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_tsa_subject ON teacher_subject_assignments(subject_id);
CREATE INDEX IF NOT EXISTS idx_tsa_class ON teacher_subject_assignments(class_name);

-- 3. Table: student_attendances (Data Rekaman Absensi Siswa)
CREATE TABLE IF NOT EXISTS student_attendances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    class_name TEXT NOT NULL,
    subject_id INTEGER NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('hadir', 'sakit', 'izin', 'alpa')),
    note TEXT NULL,
    recorded_by TEXT NOT NULL,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
    FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(student_id, date, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_attendances_date_class ON student_attendances(date, class_name);
CREATE INDEX IF NOT EXISTS idx_attendances_student ON student_attendances(student_id);
CREATE INDEX IF NOT EXISTS idx_attendances_date ON student_attendances(date);
