import { Subject, TeacherSubjectAssignment, User } from '../types';
import { DEFAULT_AVATAR } from './helpers';

export function renderAttendancePage(
  user: User,
  classesList: string[],
  subjects: Subject[],
  assignedClasses: string[],
  assignedSubjects: Subject[],
  isHomeroomTeacher: boolean,
  homeroomClass: string | null,
  teachersList: any[],
  allAssignments: TeacherSubjectAssignment[],
  flash: string = ''
): string {
  const isAdmin = user.role === 'admin';
  const isGuru = user.role === 'guru';

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const MONTH_NAMES_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const flashAlert = flash
    ? `<div class="alert alert-success alert-dismissible fade show rounded-4 shadow-sm border-0 py-3 mb-4" role="alert" style="background: linear-gradient(135deg, #10b98118 0%, #05966910 100%); border-left: 4px solid #10b981 !important;">
        <i class="bi bi-check-circle-fill me-2 fs-5 text-success"></i> ${flash}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
       </div>`
    : '';

  // Options for classes available to this user
  let availableClasses: string[] = [];
  if (isAdmin) {
    availableClasses = classesList;
  } else {
    const classSet = new Set<string>();
    if (homeroomClass) classSet.add(homeroomClass);
    assignedClasses.forEach(c => {
      if (c === 'SEMUA_KELAS') {
        classesList.forEach(cl => classSet.add(cl));
      } else {
        classSet.add(c);
      }
    });
    availableClasses = Array.from(classSet);
    if (availableClasses.length === 0) {
      availableClasses = classesList; // fallback
    }
  }

  // Options for subjects available to this user
  let availableSubjects: Subject[] = [];
  if (isAdmin) {
    availableSubjects = subjects;
  } else {
    availableSubjects = assignedSubjects;
  }

  // Teacher badge description
  let teacherRoleDesc = '';
  if (isAdmin) {
    teacherRoleDesc = '<span class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-3 py-1.5"><i class="bi bi-shield-check me-1"></i> Admin (Akses Penuh Semua Kelas & Mapel)</span>';
  } else if (isHomeroomTeacher && availableSubjects.length > 0) {
    teacherRoleDesc = `<span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1.5 me-1"><i class="bi bi-house-door-fill me-1"></i> Wali Kelas: ${homeroomClass}</span>
      <span class="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-3 py-1.5"><i class="bi bi-book-half me-1"></i> Guru Mapel (${availableSubjects.length} Mapel)</span>`;
  } else if (isHomeroomTeacher) {
    teacherRoleDesc = `<span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1.5"><i class="bi bi-house-door-fill me-1"></i> Wali Kelas: ${homeroomClass}</span>`;
  } else if (availableSubjects.length > 0) {
    teacherRoleDesc = `<span class="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-3 py-1.5"><i class="bi bi-book-half me-1"></i> Guru Mata Pelajaran (${availableSubjects.map(s => s.name).join(', ')})</span>`;
  } else {
    teacherRoleDesc = `<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle rounded-pill px-3 py-1.5"><i class="bi bi-person me-1"></i> Guru (Belum ada kelas/mapel khusus)</span>`;
  }

  return `
  ${flashAlert}

  <style>
    /* Absensi Styling & Modern Glassmorphism */
    .attendance-hero {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 50%, #1e1b4b 100%);
      border-radius: 24px;
      padding: 1.75rem 2rem;
      color: #fff;
      margin-bottom: 1.75rem;
      position: relative;
      overflow: hidden;
      box-shadow: 0 10px 30px -10px rgba(15, 23, 42, 0.3);
    }
    .attendance-hero::before {
      content: '';
      position: absolute;
      top: -50%;
      right: -10%;
      width: 320px;
      height: 320px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, rgba(99, 102, 241, 0) 70%);
      border-radius: 50%;
      pointer-events: none;
    }
    .scanner-viewport-card {
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid rgba(226, 232, 240, 0.8);
      background: #ffffff;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
      position: relative;
    }
    #reader {
      width: 100%;
      border-radius: 16px;
      overflow: hidden;
      border: none !important;
      background: #0f172a;
    }
    #reader video {
      border-radius: 16px !important;
      object-fit: cover !important;
    }
    .scan-laser-box {
      position: relative;
    }
    .scan-laser-line {
      position: absolute;
      top: 0;
      left: 5%;
      width: 90%;
      height: 3px;
      background: linear-gradient(90deg, transparent, #38bdf8, #818cf8, transparent);
      box-shadow: 0 0 15px #38bdf8;
      border-radius: 50%;
      animation: scanLaser 2.2s ease-in-out infinite;
      z-index: 10;
      pointer-events: none;
      display: none;
    }
    @keyframes scanLaser {
      0% { top: 10%; opacity: 0; }
      15% { opacity: 1; }
      50% { top: 90%; opacity: 1; }
      85% { opacity: 1; }
      100% { top: 10%; opacity: 0; }
    }
    .badge-status-pill {
      font-size: 0.82rem;
      padding: 0.35rem 0.75rem;
      border-radius: 50rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .stat-badge-hadir { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
    .stat-badge-sakit { background: #fef9c3; color: #a16207; border: 1px solid #fef08a; }
    .stat-badge-izin { background: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; }
    .stat-badge-alpa { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }

    /* Interactive Status Switcher inside Table */
    .btn-status-group {
      display: inline-flex;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 50rem;
      border: 1px solid #e2e8f0;
      gap: 2px;
    }
    .btn-status-pill {
      border: none;
      background: transparent;
      padding: 0.28rem 0.65rem;
      font-size: 0.78rem;
      font-weight: 700;
      border-radius: 50rem;
      color: #64748b;
      transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .btn-status-pill:hover {
      color: #0f172a;
      background: rgba(255,255,255,0.7);
    }
    .btn-status-pill.active-hadir {
      background: #10b981;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(16, 185, 129, 0.35);
    }
    .btn-status-pill.active-sakit {
      background: #f59e0b;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
    }
    .btn-status-pill.active-izin {
      background: #3b82f6;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.35);
    }
    .btn-status-pill.active-alpa {
      background: #ef4444;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(239, 68, 68, 0.35);
    }

    /* Row Scan Highlight Animation */
    .row-scan-success {
      animation: scanHighlight 2s ease-out forwards;
    }
    @keyframes scanHighlight {
      0% { background-color: #bbf7d0 !important; transform: scale(1.01); }
      70% { background-color: #dcfce7 !important; transform: scale(1); }
      100% { background-color: transparent !important; }
    }

    .student-pop-card {
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      animation: popCardIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes popCardIn {
      0% { opacity: 0; transform: scale(0.92) translateY(8px); }
      100% { opacity: 1; transform: scale(1) translateY(0); }
    }

    .nav-tabs .nav-link {
      font-weight: 600;
      color: #64748b;
      border: none;
      padding: 0.85rem 1.35rem;
      border-radius: 12px 12px 0 0;
    }
    .nav-tabs .nav-link.active {
      color: #3b82f6;
      background: #ffffff;
      border-bottom: 3px solid #3b82f6;
    }
  </style>

  <!-- HTML5 QR Code CDN Library -->
  <script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>

  <!-- Header Banner -->
  <div class="attendance-hero">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
      <div>
        <div class="d-flex align-items-center gap-2 mb-2">
          <span class="fs-4">📋</span>
          <h3 class="fw-bold mb-0 text-white">Presensi & Absensi Siswa</h3>
        </div>
        <p class="text-white-50 mb-2" style="font-size: 0.95rem;">
          Daftar seluruh siswa otomatis ditampilkan dan default Hadir. Gunakan pemindai QR kartu atau klik tombol status untuk menandai Sakit, Izin, atau Alpa.
        </p>
        <div class="d-flex flex-wrap align-items-center gap-2">
          ${teacherRoleDesc}
        </div>
      </div>
      <div class="text-end">
        <div class="small text-white-50">Waktu Server / Lokal:</div>
        <div class="fw-bold fs-5 text-white" id="liveClockDisplay">--:--:--</div>
        <div class="small text-white-50" id="liveDateDisplay">--</div>
      </div>
    </div>
  </div>

  <!-- Main Tabs Navigation -->
  <ul class="nav nav-tabs border-bottom mb-4 bg-white rounded-top-4 px-3 pt-2 shadow-xs" id="attendanceTabs" role="tablist">
    <li class="nav-item" role="presentation">
      <button class="nav-link active d-inline-flex align-items-center gap-2" id="scan-tab" data-bs-toggle="tab" data-bs-target="#scan-pane" type="button" role="tab">
        <i class="bi bi-people-fill text-primary"></i> Daftar Absensi Kelas
      </button>
    </li>
    <li class="nav-item" role="presentation">
      <button class="nav-link d-inline-flex align-items-center gap-2" id="report-tab" data-bs-toggle="tab" data-bs-target="#report-pane" type="button" role="tab" onclick="loadAttendanceReport()">
        <i class="bi bi-calendar2-check text-success"></i> Rekap & Riwayat Kehadiran
      </button>
    </li>
    ${isAdmin ? `
    <li class="nav-item" role="presentation">
      <button class="nav-link d-inline-flex align-items-center gap-2" id="settings-tab" data-bs-toggle="tab" data-bs-target="#settings-pane" type="button" role="tab">
        <i class="bi bi-person-video3 text-indigo"></i> Atur Guru Mapel & Kelas
      </button>
    </li>
    ` : ''}
  </ul>

  <div class="tab-content" id="attendanceTabContent">
    <!-- ========================================== -->
    <!-- TAB 1: DAFTAR ABSENSI KELAS & SCANNER     -->
    <!-- ========================================== -->
    <div class="tab-pane fade show active" id="scan-pane" role="tabpanel">
      <!-- Control Bar: Tanggal, Kelas, Mapel & Aksi Massal -->
      <div class="card border-0 shadow-sm rounded-4 mb-4">
        <div class="card-body p-3 p-md-4">
          <div class="row g-3 align-items-end">
            <!-- Pilihan Tanggal -->
            <div class="col-12 col-md-3">
              <label class="form-label small fw-bold text-secondary mb-1">
                <i class="bi bi-calendar-event me-1"></i> Tanggal Absensi
              </label>
              <input type="date" id="scanDate" class="form-control rounded-3 fw-semibold" value="${todayStr}">
            </div>

            <!-- Pilihan Kelas -->
            <div class="col-12 col-md-3">
              <label class="form-label small fw-bold text-secondary mb-1">
                <i class="bi bi-house-door me-1"></i> Target Kelas
              </label>
              <select id="scanClass" class="form-select rounded-3 fw-bold text-dark">
                ${availableClasses.map(c => `
                  <option value="${c}" ${homeroomClass === c ? 'selected' : ''}>Kelas ${c}</option>
                `).join('')}
              </select>
            </div>

            <!-- Pilihan Mata Pelajaran -->
            <div class="col-12 col-md-3">
              <label class="form-label small fw-bold text-secondary mb-1">
                <i class="bi bi-book me-1"></i> Sesi / Mata Pelajaran
              </label>
              <select id="scanSubject" class="form-select rounded-3 fw-semibold">
                <option value="">Absensi Umum / Guru Kelas (Harian)</option>
                ${availableSubjects.map(s => `
                  <option value="${s.id}">[${s.code}] ${s.name}</option>
                `).join('')}
              </select>
            </div>

            <!-- Action Buttons: Scanner Toggle & Simpan Massal -->
            <div class="col-12 col-md-3 d-flex gap-2">
              <button type="button" class="btn btn-outline-primary rounded-3 w-50 fw-bold d-inline-flex align-items-center justify-content-center gap-1.5 text-nowrap" id="btnToggleCamera" onclick="toggleCameraPanel()">
                <i class="bi bi-camera-fill"></i> <span id="btnToggleCameraText">Scan QR</span>
              </button>
              <button type="button" class="btn btn-success rounded-3 w-50 fw-bold d-inline-flex align-items-center justify-content-center gap-1.5 text-nowrap shadow-xs" onclick="confirmAllHadir()" title="Pastikan seluruh siswa berstatus Hadir">
                <i class="bi bi-check-all fs-5"></i> Semua Hadir
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Collapsible QR Code Scanner Card (Opens on Click) -->
      <div class="card border-0 shadow-sm rounded-4 mb-4 d-none scanner-viewport-card" id="cameraPanelCard">
        <div class="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
          <h6 class="fw-bold mb-0 text-dark d-inline-flex align-items-center gap-2">
            <i class="bi bi-qr-code-scan text-primary"></i> Pemindai QR Kartu Siswa
          </h6>
          <div class="d-flex align-items-center gap-2">
            <span id="cameraStatusBadge" class="badge bg-secondary-subtle text-secondary rounded-pill px-3 py-1">Kamera Siap</span>
            <button type="button" class="btn-close" onclick="toggleCameraPanel()" aria-label="Close"></button>
          </div>
        </div>
        <div class="card-body p-3 p-md-4">
          <div class="row g-4 align-items-center">
            <!-- Viewport Kamera -->
            <div class="col-12 col-md-6 col-lg-5">
              <div class="scan-laser-box position-relative">
                <div id="reader" style="min-height: 250px; display: flex; align-items: center; justify-content: center;">
                  <div class="text-center text-white-50 p-4">
                    <i class="bi bi-camera fs-1 mb-2 d-block"></i>
                    <span>Klik tombol Nyalakan Kamera untuk mulai memindai.</span>
                  </div>
                </div>
                <div class="scan-laser-line" id="scanLaserLine"></div>
              </div>
              <div class="d-flex gap-2 mt-3 justify-content-center">
                <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-bold" id="btnStartCamera" onclick="startQRScanner()">
                  <i class="bi bi-play-circle-fill me-1"></i> Mulai Kamera
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3 fw-semibold d-none" id="btnStopCamera" onclick="stopQRScanner()">
                  <i class="bi bi-stop-circle me-1"></i> Matikan Kamera
                </button>
                <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-semibold d-none" id="btnSwitchCamera" onclick="switchCamera()">
                  <i class="bi bi-arrow-repeat me-1"></i> Balik Kamera
                </button>
              </div>
            </div>

            <!-- Feedback Pemindaian Terakhir -->
            <div class="col-12 col-md-6 col-lg-7">
              <div class="p-3 bg-light rounded-4 border h-100 d-flex flex-column justify-content-center" id="lastScanFeedbackBox">
                <div class="text-center py-4 text-muted">
                  <i class="bi bi-person-bounding-box fs-1 opacity-25 mb-2 d-block"></i>
                  <div class="fw-semibold">Siap Memindai Kartu Siswa</div>
                  <small>Dekatkan QR Code pada kartu siswa ke arah kamera untuk verifikasi kehadiran.</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Ringkasan Statistik Kehadiran Kelas -->
      <div class="row g-3 mb-4" id="attendanceSummaryRow">
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-4 bg-white shadow-xs border text-center stat-badge-hadir">
            <div class="small fw-semibold text-secondary">Hadir</div>
            <div class="fs-4 fw-bold text-success" id="statHadirCount">0</div>
            <small class="text-muted" id="statHadirPercent">100%</small>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-4 bg-white shadow-xs border text-center stat-badge-sakit">
            <div class="small fw-semibold text-secondary">Sakit</div>
            <div class="fs-4 fw-bold text-warning" id="statSakitCount">0</div>
            <small class="text-muted">Izin Medis</small>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-4 bg-white shadow-xs border text-center stat-badge-izin">
            <div class="small fw-semibold text-secondary">Izin</div>
            <div class="fs-4 fw-bold text-primary" id="statIzinCount">0</div>
            <small class="text-muted">Keperluan Penting</small>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-4 bg-white shadow-xs border text-center stat-badge-alpa">
            <div class="small fw-semibold text-secondary">Alpa</div>
            <div class="fs-4 fw-bold text-danger" id="statAlpaCount">0</div>
            <small class="text-muted">Tanpa Keterangan</small>
          </div>
        </div>
      </div>

      <!-- TABEL DAFTAR SISWA KELAS (OTOMATIS HADIR) -->
      <div class="card border-0 shadow-sm rounded-4">
        <div class="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2">
            <h5 class="fw-bold mb-0 text-dark" id="classRosterTitle">
              <i class="bi bi-card-checklist text-primary me-2"></i>Daftar Siswa Kelas
            </h5>
            <span class="badge bg-primary rounded-pill px-3 py-1" id="totalStudentsBadge">0 Siswa</span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-bold" onclick="saveAllAttendances()">
              <i class="bi bi-cloud-arrow-up-fill me-1"></i> Simpan Absensi Kelas
            </button>
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-2.5" onclick="fetchClassRoster()" title="Muat Ulang Daftar">
              <i class="bi bi-arrow-clockwise"></i>
            </button>
          </div>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" id="rosterTable">
              <thead class="table-light border-bottom">
                <tr>
                  <th class="text-center" width="5%">No</th>
                  <th width="30%">Data Siswa</th>
                  <th class="text-center" width="35%">Status Kehadiran</th>
                  <th width="20%">Catatan / Alasan</th>
                  <th class="text-center" width="10%">Status</th>
                </tr>
              </thead>
              <tbody id="rosterTableBody">
                <tr>
                  <td colspan="5" class="text-center py-5 text-muted">
                    <div class="spinner-border spinner-border-sm text-primary me-2"></div>
                    Memuat daftar siswa kelas...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================== -->
    <!-- TAB 2: REKAP & RIWAYAT KEHADIRAN          -->
    <!-- ========================================== -->
    <div class="tab-pane fade" id="report-pane" role="tabpanel">
      <div class="card border-0 shadow-sm rounded-4 mb-4">
        <div class="card-body p-3 p-md-4">
          <div class="row g-3 align-items-end">
            <div class="col-12 col-md-3">
              <label class="form-label small fw-bold text-secondary mb-1">Kelas</label>
              <select id="reportClass" class="form-select rounded-3">
                ${availableClasses.map(c => `<option value="${c}" ${!isAdmin && homeroomClass === c ? 'selected' : ''}>Kelas ${c}</option>`).join('')}
              </select>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label small fw-bold text-secondary mb-1">Bulan</label>
              <select id="reportMonth" class="form-select rounded-3">
                ${MONTH_NAMES_ID.map((m, idx) => `<option value="${idx + 1}" ${idx + 1 === currentMonth ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label small fw-bold text-secondary mb-1">Tahun</label>
              <select id="reportYear" class="form-select rounded-3">
                ${[currentYear - 1, currentYear, currentYear + 1].map(y => `<option value="${y}" ${y === currentYear ? 'selected' : ''}>${y}</option>`).join('')}
              </select>
            </div>
            <div class="col-12 col-md-3">
              <label class="form-label small fw-bold text-secondary mb-1">Mata Pelajaran</label>
              <select id="reportSubject" class="form-select rounded-3">
                ${isHomeroomTeacher || isAdmin ? `
                  <option value="">Semua Mapel & Harian</option>
                  <option value="__harian__">Khusus Absensi Guru Kelas (Harian)</option>
                ` : ''}
                ${availableSubjects.map(s => `<option value="${s.id}">[${s.code}] ${s.name}</option>`).join('')}
              </select>
            </div>
            <div class="col-12 col-md-2 d-flex gap-2">
              <button type="button" class="btn btn-primary rounded-3 w-100 fw-bold shadow-sm" onclick="loadAttendanceReport()" title="Tampilkan Rekapan Absensi">
                <i class="bi bi-filter me-1"></i> Filter
              </button>
              <button type="button" class="btn btn-success rounded-3 px-3 fw-bold shadow-sm d-flex align-items-center justify-content-center" id="btnDownloadExcel" onclick="downloadAttendanceExcel()" title="Langsung Unduh Template Excel Resmi">
                <i class="bi bi-file-earmark-excel-fill me-1"></i> Cetak
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Report Table Card -->
      <div class="card border-0 shadow-sm rounded-4">
        <div class="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex align-items-center gap-2">
            <h5 class="fw-bold mb-0 text-dark">
              <i class="bi bi-table text-primary me-2"></i>Tabel Rekapitulasi Kehadiran
            </h5>
            <span class="badge bg-primary rounded-pill px-3 py-1.5" id="reportTotalBadge">0 Catatan</span>
          </div>
          <button type="button" class="btn btn-sm btn-success rounded-pill px-3 py-1.5 fw-bold shadow-sm d-flex align-items-center gap-1.5" onclick="downloadAttendanceExcel()" title="Langsung Unduh Template Excel Resmi">
            <i class="bi bi-file-earmark-excel-fill"></i> Unduh File Excel (.xlsx)
          </button>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" id="reportTable">
              <thead class="table-light border-bottom">
                <tr>
                  <th class="text-center" width="5%">No</th>
                  <th width="12%">Tanggal</th>
                  <th width="10%">Kelas</th>
                  <th width="20%">Nama Siswa</th>
                  <th width="15%">Mata Pelajaran</th>
                  <th class="text-center" width="10%">Status</th>
                  <th width="15%">Diabsen Oleh</th>
                  <th class="text-center" width="13%">Aksi</th>
                </tr>
              </thead>
              <tbody id="reportTableBody">
                <tr>
                  <td colspan="8" class="text-center py-4 text-muted">
                    Pilih filter dan klik tombol "Filter" untuk memuat rekap kehadiran.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    ${isAdmin ? `
    <!-- ========================================== -->
    <!-- TAB 3: PENGATURAN GURU MAPEL (KHUSUS ADMIN)-->
    <!-- ========================================== -->
    <div class="tab-pane fade" id="settings-pane" role="tabpanel">
      <div class="row g-4 mb-4">
        <!-- Form Penugasan Guru Mapel -->
        <div class="col-12 col-lg-5">
          <div class="card border-0 shadow-sm rounded-4">
            <div class="card-header bg-white border-bottom py-3">
              <h6 class="fw-bold mb-0 text-dark">
                <i class="bi bi-person-plus-fill text-primary me-2"></i>Tugaskan Guru Mata Pelajaran
              </h6>
            </div>
            <div class="card-body p-4">
              <form id="assignTeacherSubjectForm" onsubmit="handleAssignTeacher(event)">
                <div class="mb-3">
                  <label class="form-label small fw-bold text-secondary">Pilih Guru</label>
                  <select name="teacher_id" id="assignTeacherSelect" class="form-select rounded-3" required>
                    <option value="">-- Pilih Guru --</option>
                    ${teachersList.map(t => `
                      <option value="${t.id}">${t.full_name || t.id} (${t.id})</option>
                    `).join('')}
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-bold text-secondary">Pilih Mata Pelajaran</label>
                  <select name="subject_id" id="assignSubjectSelect" class="form-select rounded-3" required>
                    <option value="">-- Pilih Mata Pelajaran --</option>
                    ${subjects.map(s => `
                      <option value="${s.id}">[${s.code}] ${s.name}</option>
                    `).join('')}
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-bold text-secondary">Pilih Kelas yang Diajar</label>
                  <div class="p-3 bg-light rounded-3 border">
                    <div class="form-check mb-2">
                      <input class="form-check-input" type="checkbox" id="checkSemuaKelas" value="SEMUA_KELAS" onchange="toggleAllClassesCheckbox(this)">
                      <label class="form-check-label fw-bold text-primary" for="checkSemuaKelas">
                        Semua Kelas (Kelas 1 s/d Kelas 6)
                      </label>
                    </div>
                    <hr class="my-2">
                    <div class="row g-2">
                      ${classesList.map(c => `
                        <div class="col-6">
                          <div class="form-check">
                            <input class="form-check-input class-checkbox" type="checkbox" name="classes" value="${c}" id="chk_${c}">
                            <label class="form-check-label fw-semibold" for="chk_${c}">Kelas ${c}</label>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                </div>

                <button type="submit" class="btn btn-primary rounded-pill w-100 fw-bold py-2.5 shadow-sm" id="btnSubmitAssign">
                  <i class="bi bi-save me-1"></i> Simpan Penugasan Mapel
                </button>
              </form>
            </div>
          </div>

          <!-- Tambah Master Mata Pelajaran Baru -->
          <div class="card border-0 shadow-sm rounded-4 mt-4">
            <div class="card-header bg-white border-bottom py-3">
              <h6 class="fw-bold mb-0 text-dark">
                <i class="bi bi-plus-circle text-success me-2"></i>Tambah Master Mata Pelajaran
              </h6>
            </div>
            <div class="card-body p-4">
              <form id="addSubjectForm" onsubmit="handleAddSubject(event)">
                <div class="mb-2">
                  <label class="form-label small fw-bold text-secondary">Kode Mapel (Singkat)</label>
                  <input type="text" name="code" class="form-control rounded-3" placeholder="Contoh: PAI, PJOK, MTK..." required>
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-bold text-secondary">Nama Lengkap Mata Pelajaran</label>
                  <input type="text" name="name" class="form-control rounded-3" placeholder="Contoh: Pendidikan Jasmani dan Olahraga" required>
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-bold text-secondary">Keterangan (Opsional)</label>
                  <input type="text" name="description" class="form-control rounded-3" placeholder="Deskripsi singkat...">
                </div>
                <button type="submit" class="btn btn-success rounded-pill w-100 fw-bold py-2 shadow-sm">
                  <i class="bi bi-plus-lg me-1"></i> Tambah Mata Pelajaran
                </button>
              </form>
            </div>
          </div>

          <!-- Pengaturan Template Excel Rekap Absensi -->
          <div class="card border-0 shadow-sm rounded-4 mt-4">
            <div class="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h6 class="fw-bold mb-0 text-dark">
                <i class="bi bi-file-earmark-spreadsheet text-success me-2"></i>Template Excel Absensi Siswa
              </h6>
              <a href="/api/admin/attendance-template" class="btn btn-sm btn-outline-success rounded-pill px-3 fw-bold shadow-sm" title="Unduh template Excel yang sedang aktif">
                <i class="bi bi-download me-1"></i> Unduh Template
              </a>
            </div>
            <div class="card-body p-4">
              <p class="small text-muted mb-3">
                Admin dapat mengunggah file template Excel (<strong>.xlsx</strong>) baru. Rekap absensi yang dicetak/diunduh akan langsung dimasukkan ke dalam template ini dengan format garis, font, dan tata letak yang tetap rapi dan presisi.
              </p>
              <form id="uploadAttendanceTemplateForm" onsubmit="handleUploadAttendanceTemplate(event)">
                <div class="mb-3">
                  <label class="form-label small fw-bold text-secondary">Pilih File Template Baru (.xlsx)</label>
                  <input type="file" name="file" id="templateFileInput" class="form-control rounded-3" accept=".xlsx" required>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <button type="submit" class="btn btn-success rounded-pill flex-grow-1 fw-bold py-2 shadow-sm" id="btnUploadTpl">
                    <i class="bi bi-cloud-arrow-up-fill me-1"></i> Simpan & Pasang Template
                  </button>
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-3 fw-bold" onclick="handleResetAttendanceTemplate()" title="Kembalikan ke template resmi bawaan sistem">
                    <i class="bi bi-arrow-counterclockwise me-1"></i> Reset Bawaan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- Tabel Penugasan Guru Mapel yang Aktif -->
        <div class="col-12 col-lg-7">
          <div class="card border-0 shadow-sm rounded-4 h-100">
            <div class="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
              <h6 class="fw-bold mb-0 text-dark">
                <i class="bi bi-card-checklist text-indigo me-2"></i>Daftar Guru Mata Pelajaran & Kelas yang Diampu
              </h6>
              <span class="badge bg-indigo-subtle text-indigo rounded-pill px-3 py-1">${allAssignments.length} Penugasan</span>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light border-bottom">
                    <tr>
                      <th class="text-center" width="5%">No</th>
                      <th width="25%">Nama Guru</th>
                      <th width="30%">Mata Pelajaran</th>
                      <th width="25%">Kelas Diampu</th>
                      <th class="text-center" width="15%">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${allAssignments.length === 0 ? `
                      <tr>
                        <td colspan="5" class="text-center py-4 text-muted">
                          Belum ada penugasan guru mata pelajaran. Tambahkan melalui form di samping.
                        </td>
                      </tr>
                    ` : allAssignments.map((a, i) => `
                      <tr>
                        <td class="text-center text-secondary">${i + 1}</td>
                        <td>
                          <div class="fw-bold text-dark">${a.teacher_name || a.teacher_id}</div>
                          <small class="text-muted">ID: ${a.teacher_id}</small>
                        </td>
                        <td>
                          <span class="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-2.5 py-1">
                            ${a.subject_code || 'MAPEL'}
                          </span>
                          <span class="fw-semibold ms-1">${a.subject_name}</span>
                        </td>
                        <td>
                          ${a.class_name === 'SEMUA_KELAS' ? `
                            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1">
                              <i class="bi bi-globe me-1"></i> Semua Kelas
                            </span>
                          ` : `
                            <span class="badge bg-light text-dark border rounded-pill px-2.5 py-1">
                              Kelas ${a.class_name}
                            </span>
                          `}
                        </td>
                        <td class="text-center">
                          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1" onclick="deleteAssignment(${a.id})" title="Hapus Penugasan">
                            <i class="bi bi-trash"></i> Hapus
                          </button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ` : ''}
  </div>

  <!-- Client-side Logic Script for Roster Auto-Hadir, QR Scanner, and Live Auto-Save -->
  <script>
    let html5QrCode = null;
    let isScanning = false;
    let currentCameraIndex = 0;
    let availableCameras = [];
    let audioCtx = null;
    let isSubmitting = false;

    // Cache of current class roster
    let currentRoster = [];

    // Synthesized Web Audio API Chime (Pleasant double chime for Success, Buzz for error)
    function playAudioTone(isSuccess) {
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (isSuccess) {
          // Success: Ascending bells (880Hz -> 1320Hz)
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(1320, now + 0.1);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        } else {
          // Error tone: Lower warning beep (260Hz)
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(260, now);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        }
      } catch (e) {
        console.warn('Audio tone not supported:', e);
      }
    }

    // Live Clock Update
    function updateClock() {
      const now = new Date();
      const clockEl = document.getElementById('liveClockDisplay');
      const dateEl = document.getElementById('liveDateDisplay');
      if (clockEl) {
        clockEl.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      if (dateEl) {
        dateEl.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
      }
    }
    setInterval(updateClock, 1000);
    updateClock();

    // Toggle Camera Viewport Panel
    function toggleCameraPanel() {
      const panel = document.getElementById('cameraPanelCard');
      const btnText = document.getElementById('btnToggleCameraText');
      if (panel.classList.contains('d-none')) {
        panel.classList.remove('d-none');
        btnText.textContent = 'Tutup QR';
        startQRScanner();
      } else {
        panel.classList.add('d-none');
        btnText.textContent = 'Scan QR';
        stopQRScanner();
      }
    }

    // Start Scanner
    async function startQRScanner() {
      const laser = document.getElementById('scanLaserLine');
      const btnStart = document.getElementById('btnStartCamera');
      const btnStop = document.getElementById('btnStopCamera');
      const btnSwitch = document.getElementById('btnSwitchCamera');
      const badge = document.getElementById('cameraStatusBadge');

      try {
        if (!html5QrCode) {
          html5QrCode = new Html5Qrcode("reader");
        }

        const devices = await Html5Qrcode.getCameras();
        if (!devices || devices.length === 0) {
          alert('Tidak ditemukan kamera pada perangkat ini.');
          return;
        }

        availableCameras = devices;
        let selectedCamId = availableCameras[0].id;
        const backCam = availableCameras.find(c => /back|rear|environment/i.test(c.label));
        if (backCam) {
          selectedCamId = backCam.id;
        }

        const config = {
          fps: 12,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        };

        await html5QrCode.start(
          selectedCamId,
          config,
          onScanSuccess,
          () => {}
        );

        isScanning = true;
        btnStart.classList.add('d-none');
        btnStop.classList.remove('d-none');
        if (availableCameras.length > 1) {
          btnSwitch.classList.remove('d-none');
        }
        if (laser) laser.style.display = 'block';
        if (badge) {
          badge.className = 'badge bg-success-subtle text-success rounded-pill px-3 py-1';
          badge.textContent = 'Kamera Aktif';
        }
      } catch (err) {
        console.error('Camera start error:', err);
        alert('Gagal mengakses kamera: ' + (err?.message || err));
      }
    }

    async function stopQRScanner() {
      if (html5QrCode && isScanning) {
        try {
          await html5QrCode.stop();
        } catch (e) {
          console.warn('Stop error:', e);
        }
      }
      isScanning = false;
      const laser = document.getElementById('scanLaserLine');
      const btnStart = document.getElementById('btnStartCamera');
      const btnStop = document.getElementById('btnStopCamera');
      const btnSwitch = document.getElementById('btnSwitchCamera');
      const badge = document.getElementById('cameraStatusBadge');

      if (laser) laser.style.display = 'none';
      btnStart.classList.remove('d-none');
      btnStop.classList.add('d-none');
      btnSwitch.classList.add('d-none');
      if (badge) {
        badge.className = 'badge bg-secondary-subtle text-secondary rounded-pill px-3 py-1';
        badge.textContent = 'Kamera Nonaktif';
      }
    }

    async function switchCamera() {
      if (availableCameras.length < 2 || !isScanning) return;
      currentCameraIndex = (currentCameraIndex + 1) % availableCameras.length;
      await stopQRScanner();
      try {
        if (!html5QrCode) html5QrCode = new Html5Qrcode("reader");
        const config = { fps: 12, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 };
        await html5QrCode.start(
          availableCameras[currentCameraIndex].id,
          config,
          onScanSuccess,
          () => {}
        );
        isScanning = true;
        document.getElementById('btnStartCamera').classList.add('d-none');
        document.getElementById('btnStopCamera').classList.remove('d-none');
        document.getElementById('btnSwitchCamera').classList.remove('d-none');
        document.getElementById('scanLaserLine').style.display = 'block';
      } catch (err) {
        console.error('Switch camera error:', err);
      }
    }

    // Scan handler with debouncing
    let lastScannedPayload = '';
    let lastScanTime = 0;

    async function onScanSuccess(decodedText) {
      const now = Date.now();
      if (decodedText === lastScannedPayload && (now - lastScanTime) < 2500) {
        return;
      }
      lastScannedPayload = decodedText;
      lastScanTime = now;

      let studentId = null;
      try {
        const parsed = JSON.parse(decodedText);
        studentId = parsed.id || parsed.student_id;
      } catch (e) {
        const match = decodedText.match(/id[:\\s=]*(\\d+)/i) || decodedText.match(/^(\\d+)$/);
        if (match) studentId = parseInt(match[1], 10);
      }

      if (!studentId) {
        playAudioTone(false);
        renderScanFeedback(false, 'Format QR Code tidak dikenali.');
        return;
      }

      await handleStudentScanned(studentId);
    }

    async function handleStudentScanned(studentId) {
      const selectedClass = document.getElementById('scanClass').value;
      const selectedSubject = document.getElementById('scanSubject').value || null;
      const selectedDate = document.getElementById('scanDate').value;

      try {
        const res = await fetch('/api/attendance/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            student_id: studentId,
            class_name: selectedClass,
            subject_id: selectedSubject,
            date: selectedDate,
            status: 'hadir'
          })
        });
        const result = await res.json();
        playAudioTone(result.success);

        if (result.success) {
          renderScanFeedback(true, result.message, result.student);
          
          // Update status in local roster & UI immediately
          const student = currentRoster.find(s => s.student_id === studentId);
          if (student) {
            student.status = 'hadir';
            student.is_saved = 1;
            student.recorded_at = new Date().toLocaleTimeString('id-ID');
            renderRosterRow(student);
            updateSummaryCounts();
            
            // Highlight row
            const rowEl = document.getElementById('row_student_' + studentId);
            if (rowEl) {
              rowEl.classList.remove('row-scan-success');
              void rowEl.offsetWidth; // trigger reflow
              rowEl.classList.add('row-scan-success');
              rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          } else {
            // Student not in current class view, reload
            fetchClassRoster();
          }
        } else {
          renderScanFeedback(false, result.message);
        }
      } catch (err) {
        playAudioTone(false);
        renderScanFeedback(false, 'Gagal memproses scan: ' + err.message);
      }
    }

    function renderScanFeedback(isSuccess, message, student = null) {
      const box = document.getElementById('lastScanFeedbackBox');
      const timeStr = new Date().toLocaleTimeString('id-ID');

      if (!isSuccess) {
        box.innerHTML = \`
          <div class="alert alert-danger border-0 rounded-4 p-3 mb-0 student-pop-card" style="background: #fef2f2; border-left: 4px solid #ef4444 !important;">
            <div class="d-flex align-items-center justify-content-between mb-1">
              <strong class="text-danger"><i class="bi bi-x-circle-fill me-1"></i> Scan Gagal</strong>
              <small class="text-muted">\${timeStr}</small>
            </div>
            <div class="small text-danger">\${message}</div>
          </div>
        \`;
        return;
      }

      const photoHtml = student?.photo_url 
        ? \`<img src="\${student.photo_url}" class="rounded-circle border" style="width: 48px; height: 48px; object-fit: cover;">\` 
        : \`<div class="rounded-circle bg-success-subtle text-success fw-bold d-flex align-items-center justify-content-center border" style="width: 48px; height: 48px; font-size: 1.25rem;">👤</div>\`;

      box.innerHTML = \`
        <div class="p-3 bg-white rounded-4 border student-pop-card shadow-xs">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <span class="badge bg-success text-white rounded-pill px-3 py-1 fw-bold">
              <i class="bi bi-check-circle-fill me-1"></i> Hadir Terverifikasi QR
            </span>
            <small class="text-muted">\${timeStr}</small>
          </div>
          <div class="d-flex align-items-center gap-3">
            \${photoHtml}
            <div>
              <h6 class="fw-bold text-dark mb-0">\${student?.name || 'Siswa'}</h6>
              <small class="text-secondary">NISN: \${student?.nisn || '-'} &bull; Kelas \${student?.class_name || '-'}</small>
            </div>
          </div>
        </div>
      \`;
    }

    // ==========================================
    // CLASS ROSTER WITH DEFAULT HADIR LOGIC
    // ==========================================
    async function fetchClassRoster() {
      const cls = document.getElementById('scanClass').value;
      const sub = document.getElementById('scanSubject').value || '';
      const dt = document.getElementById('scanDate').value;
      const tbody = document.getElementById('rosterTableBody');
      const titleEl = document.getElementById('classRosterTitle');
      const badgeEl = document.getElementById('totalStudentsBadge');

      if (titleEl) titleEl.innerHTML = \`<i class="bi bi-card-checklist text-primary me-2"></i>Daftar Absensi Kelas \${cls}\`;

      tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div> Memuat daftar siswa Kelas ' + cls + '...</td></tr>';

      try {
        const q = new URLSearchParams({ class_name: cls, subject_id: sub, date: dt });
        const res = await fetch('/api/attendance/class-students?' + q.toString());
        const json = await res.json();

        if (!json.success) {
          tbody.innerHTML = \`<tr><td colspan="5" class="text-center py-4 text-danger fw-semibold"><i class="bi bi-exclamation-triangle-fill me-2"></i>\${json.message}</td></tr>\`;
          return;
        }

        currentRoster = json.data || [];
        badgeEl.textContent = currentRoster.length + ' Siswa';

        if (currentRoster.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted">Tidak ada siswa aktif terdaftar di Kelas ' + cls + '.</td></tr>';
          updateSummaryCounts();
          return;
        }

        tbody.innerHTML = currentRoster.map((s, idx) => getRosterRowHtml(s, idx + 1)).join('');
        updateSummaryCounts();
      } catch (err) {
        console.error('Fetch class roster error:', err);
        tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-danger">Gagal memuat data siswa: ' + err.message + '</td></tr>';
      }
    }

    function getRosterRowHtml(s, no) {
      const status = s.status || 'hadir';
      const isSaved = s.is_saved === 1;

      const photoHtml = s.photo_url 
        ? \`<img src="\${s.photo_url}" class="rounded-circle border" style="width: 36px; height: 36px; object-fit: cover;">\` 
        : \`<div class="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center border" style="width: 36px; height: 36px; font-size: 0.9rem;">👤</div>\`;

      return \`
        <tr id="row_student_\${s.student_id}">
          <td class="text-center text-secondary fw-semibold">\${no}</td>
          <td>
            <div class="d-flex align-items-center gap-2.5">
              \${photoHtml}
              <div>
                <div class="fw-bold text-dark mb-0">\${s.student_name}</div>
                <small class="text-muted">NISN: \${s.nisn || '-'} &bull; \${s.gender === 'Perempuan' ? 'P' : 'L'}</small>
              </div>
            </div>
          </td>
          <td class="text-center">
            <div class="btn-status-group">
              <button type="button" class="btn-status-pill \${status === 'hadir' ? 'active-hadir' : ''}" onclick="changeStudentStatus(\${s.student_id}, 'hadir')">
                <i class="bi bi-check-lg"></i> Hadir
              </button>
              <button type="button" class="btn-status-pill \${status === 'sakit' ? 'active-sakit' : ''}" onclick="changeStudentStatus(\${s.student_id}, 'sakit')">
                <i class="bi bi-bandaid"></i> Sakit
              </button>
              <button type="button" class="btn-status-pill \${status === 'izin' ? 'active-izin' : ''}" onclick="changeStudentStatus(\${s.student_id}, 'izin')">
                <i class="bi bi-envelope"></i> Izin
              </button>
              <button type="button" class="btn-status-pill \${status === 'alpa' ? 'active-alpa' : ''}" onclick="changeStudentStatus(\${s.student_id}, 'alpa')">
                <i class="bi bi-x-lg"></i> Alpa
              </button>
            </div>
          </td>
          <td>
            <input type="text" class="form-control form-control-sm bg-light rounded-pill px-3" 
                   id="note_student_\${s.student_id}" 
                   value="\${s.note || ''}" 
                   placeholder="Catatan..." 
                   onblur="onStudentNoteBlur(\${s.student_id})">
          </td>
          <td class="text-center" id="saved_status_\${s.student_id}">
            \${isSaved 
              ? '<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1 small"><i class="bi bi-check-circle-fill me-1"></i>Tersimpan</span>'
              : '<span class="badge bg-light text-secondary border rounded-pill px-2.5 py-1 small">Default Hadir</span>'}
          </td>
        </tr>
      \`;
    }

    function renderRosterRow(s) {
      const row = document.getElementById('row_student_' + s.student_id);
      if (!row) return;

      const idx = currentRoster.findIndex(item => item.student_id === s.student_id) + 1;
      row.outerHTML = getRosterRowHtml(s, idx);
    }

    // When status button is clicked on a row
    async function changeStudentStatus(studentId, newStatus) {
      const student = currentRoster.find(s => s.student_id === studentId);
      if (!student) return;

      student.status = newStatus;
      student.is_saved = 1;
      renderRosterRow(student);
      updateSummaryCounts();

      // Auto-save to server
      const selectedClass = document.getElementById('scanClass').value;
      const selectedSubject = document.getElementById('scanSubject').value || null;
      const selectedDate = document.getElementById('scanDate').value;
      const noteVal = document.getElementById('note_student_' + studentId)?.value || '';

      try {
        await fetch('/api/attendance/update-single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            student_id: studentId,
            class_name: selectedClass,
            subject_id: selectedSubject,
            date: selectedDate,
            status: newStatus,
            note: noteVal
          })
        });
      } catch (err) {
        console.warn('Auto save error:', err);
      }
    }

    function onStudentNoteBlur(studentId) {
      const student = currentRoster.find(s => s.student_id === studentId);
      if (!student) return;

      const input = document.getElementById('note_student_' + studentId);
      const val = input ? input.value.trim() : '';
      if (val !== (student.note || '')) {
        student.note = val;
        changeStudentStatus(studentId, student.status || 'hadir');
      }
    }

    // Set all students to Hadir with 1 click
    function confirmAllHadir() {
      currentRoster.forEach(s => {
        s.status = 'hadir';
      });
      const cls = document.getElementById('scanClass').value;
      const tbody = document.getElementById('rosterTableBody');
      tbody.innerHTML = currentRoster.map((s, idx) => getRosterRowHtml(s, idx + 1)).join('');
      updateSummaryCounts();
      saveAllAttendances();
    }

    // Batch save all attendances to database
    async function saveAllAttendances() {
      if (currentRoster.length === 0) return;

      const cls = document.getElementById('scanClass').value;
      const sub = document.getElementById('scanSubject').value || null;
      const dt = document.getElementById('scanDate').value;

      const items = currentRoster.map(s => ({
        student_id: s.student_id,
        status: s.status || 'hadir',
        note: document.getElementById('note_student_' + s.student_id)?.value || s.note || null
      }));

      try {
        const res = await fetch('/api/attendance/bulk-save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            class_name: cls,
            subject_id: sub,
            date: dt,
            items: items
          })
        });
        const json = await res.json();
        if (json.success) {
          playAudioTone(true);
          currentRoster.forEach(s => s.is_saved = 1);
          const tbody = document.getElementById('rosterTableBody');
          tbody.innerHTML = currentRoster.map((s, idx) => getRosterRowHtml(s, idx + 1)).join('');
          alert('Berhasil! Seluruh absensi Kelas ' + cls + ' telah tersimpan di database.');
        } else {
          alert('Gagal menyimpan absensi: ' + json.message);
        }
      } catch (err) {
        alert('Terjadi kesalahan koneksi: ' + err.message);
      }
    }

    function updateSummaryCounts() {
      let h = 0, s = 0, i = 0, a = 0;
      currentRoster.forEach(st => {
        const stat = st.status || 'hadir';
        if (stat === 'hadir') h++;
        else if (stat === 'sakit') s++;
        else if (stat === 'izin') i++;
        else if (stat === 'alpa') a++;
      });

      const total = currentRoster.length;
      document.getElementById('statHadirCount').textContent = h;
      document.getElementById('statSakitCount').textContent = s;
      document.getElementById('statIzinCount').textContent = i;
      document.getElementById('statAlpaCount').textContent = a;

      const percent = total > 0 ? Math.round((h / total) * 100) : 0;
      document.getElementById('statHadirPercent').textContent = percent + '% Kehadiran';
    }

    // Change Class / Subject / Date listener
    document.addEventListener('DOMContentLoaded', () => {
      const clsEl = document.getElementById('scanClass');
      const subEl = document.getElementById('scanSubject');
      const dtEl = document.getElementById('scanDate');

      if (clsEl) clsEl.addEventListener('change', fetchClassRoster);
      if (subEl) subEl.addEventListener('change', fetchClassRoster);
      if (dtEl) dtEl.addEventListener('change', fetchClassRoster);

      fetchClassRoster();
    });

    // ==========================================
    // REKAP & REPORT LOGIC
    // ==========================================
    function downloadAttendanceExcel() {
      const cls = document.getElementById('reportClass').value;
      if (!cls) {
        alert('Silakan pilih salah satu Kelas terlebih dahulu untuk mengunduh rekap absensi.');
        return;
      }
      const month = document.getElementById('reportMonth').value;
      const year = document.getElementById('reportYear').value;
      const sub = document.getElementById('reportSubject').value;

      const btn = document.getElementById('btnDownloadExcel');
      if (btn) {
        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Mengunduh...';
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = origHtml;
        }, 3000);
      }

      const q = new URLSearchParams({
        class_name: cls,
        month: month,
        year: year,
        subject_id: sub
      });
      window.location.href = '/api/attendance/export-excel?' + q.toString();
    }

    async function loadAttendanceReport() {
      const cls = document.getElementById('reportClass').value;
      const month = parseInt(document.getElementById('reportMonth').value, 10);
      const year = parseInt(document.getElementById('reportYear').value, 10);
      const sub = document.getElementById('reportSubject').value;
      const tbody = document.getElementById('reportTableBody');
      const totalBadge = document.getElementById('reportTotalBadge');

      tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div> Memuat data rekap...</td></tr>';

      try {
        const daysInMonth = new Date(year, month, 0).getDate();
        const startDate = \`\${year}-\${String(month).padStart(2, '0')}-01\`;
        const endDate = \`\${year}-\${String(month).padStart(2, '0')}-\${String(daysInMonth).padStart(2, '0')}\`;

        const q = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          class_name: cls,
          subject_id: sub
        });
        const res = await fetch('/api/attendance/report?' + q.toString());
        const json = await res.json();
        const records = json.data || [];

        totalBadge.textContent = records.length + ' Catatan';

        if (records.length === 0) {
          tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-muted">Tidak ditemukan data absensi pada bulan dan filter ini.</td></tr>';
          return;
        }

        tbody.innerHTML = records.map((r, i) => \`
          <tr>
            <td class="text-center text-secondary">\${i + 1}</td>
            <td class="fw-semibold">\${r.date}</td>
            <td><span class="badge bg-light text-dark border">Kelas \${r.class_name}</span></td>
            <td>
              <div class="fw-bold text-dark">\${r.student_name}</div>
              <small class="text-muted">NISN: \${r.nisn || '-'}</small>
            </td>
            <td>\${r.subject_name ? '<span class="badge bg-info-subtle text-info border">' + r.subject_name + '</span>' : '<span class="badge bg-secondary-subtle text-secondary">Guru Kelas</span>'}</td>
            <td class="text-center">\${getStatusBadgeHtml(r.status)}</td>
            <td><small class="text-muted">\${r.recorder_name || r.recorded_by}</small></td>
            <td class="text-center">
              <button class="btn btn-sm btn-outline-danger rounded-pill px-2 py-0.5" onclick="deleteAttendanceRecord(\${r.id}); setTimeout(loadAttendanceReport, 500);" title="Hapus rekaman">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>
        \`).join('');
      } catch (err) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-danger">Gagal memuat rekap: ' + err.message + '</td></tr>';
      }
    }

    function getStatusBadgeHtml(status) {
      if (status === 'hadir') return '<span class="badge-status-pill stat-badge-hadir"><i class="bi bi-check2"></i> Hadir</span>';
      if (status === 'sakit') return '<span class="badge-status-pill stat-badge-sakit"><i class="bi bi-bandaid"></i> Sakit</span>';
      if (status === 'izin') return '<span class="badge-status-pill stat-badge-izin"><i class="bi bi-envelope"></i> Izin</span>';
      return '<span class="badge-status-pill stat-badge-alpa"><i class="bi bi-x"></i> Alpa</span>';
    }

    async function deleteAttendanceRecord(id) {
      if (!confirm('Hapus rekaman absensi siswa ini?')) return;
      try {
        const res = await fetch('/api/attendance/' + id, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          fetchClassRoster();
        } else {
          alert('Gagal menghapus: ' + json.message);
        }
      } catch (err) {
        alert('Gagal menghapus: ' + err.message);
      }
    }

    // ==========================================
    // ADMIN TEACHER ASSIGNMENT LOGIC
    // ==========================================
    function toggleAllClassesCheckbox(mainCheckbox) {
      document.querySelectorAll('.class-checkbox').forEach(cb => {
        cb.checked = mainCheckbox.checked;
        cb.disabled = mainCheckbox.checked;
      });
    }

    async function handleAssignTeacher(e) {
      e.preventDefault();
      const form = e.target;
      const teacherId = form.teacher_id.value;
      const subjectId = form.subject_id.value;
      const isAll = document.getElementById('checkSemuaKelas')?.checked;

      let classes = [];
      if (isAll) {
        classes = ['SEMUA_KELAS'];
      } else {
        document.querySelectorAll('.class-checkbox:checked').forEach(cb => {
          classes.push(cb.value);
        });
      }

      if (classes.length === 0) {
        alert('Pilih minimal satu kelas atau centang "Semua Kelas".');
        return;
      }

      const btn = document.getElementById('btnSubmitAssign');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Menyimpan...';
      btn.disabled = true;

      try {
        const res = await fetch('/api/admin/teacher-assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            teacher_id: teacherId,
            subject_id: parseInt(subjectId, 10),
            classes: classes
          })
        });
        const json = await res.json();
        if (json.success) {
          alert('Penugasan guru mata pelajaran berhasil disimpan.');
          window.location.reload();
        } else {
          alert('Gagal menyimpan: ' + json.message);
        }
      } catch (err) {
        alert('Terjadi kesalahan: ' + err.message);
      } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    }

    async function deleteAssignment(id) {
      if (!confirm('Hapus penugasan guru mapel ini?')) return;
      try {
        const res = await fetch('/api/admin/teacher-assignments/' + id, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          window.location.reload();
        } else {
          alert('Gagal menghapus: ' + json.message);
        }
      } catch (err) {
        alert('Gagal menghapus: ' + err.message);
      }
    }

    async function handleAddSubject(e) {
      e.preventDefault();
      const form = e.target;
      const code = form.code.value.trim().toUpperCase();
      const name = form.name.value.trim();
      const description = form.description.value.trim();

      try {
        const res = await fetch('/api/admin/subjects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, name, description })
        });
        const json = await res.json();
        if (json.success) {
          alert('Mata pelajaran berhasil ditambahkan.');
          window.location.reload();
        } else {
          alert('Gagal: ' + json.message);
        }
      } catch (err) {
        alert('Terjadi kesalahan: ' + err.message);
      }
    }

    async function handleUploadAttendanceTemplate(e) {
      e.preventDefault();
      const form = e.target;
      const fileInput = document.getElementById('templateFileInput');
      if (!fileInput.files || fileInput.files.length === 0) {
        alert('Pilih file template .xlsx terlebih dahulu.');
        return;
      }

      const btn = document.getElementById('btnUploadTpl');
      const orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Mengunggah...';

      const formData = new FormData();
      formData.append('file', fileInput.files[0]);

      try {
        const res = await fetch('/api/admin/attendance-template', {
          method: 'POST',
          body: formData
        });
        const json = await res.json();
        if (json.success) {
          alert('Template berhasil diunggah! Rekap absensi sekarang akan dicetak menggunakan template baru ini.');
          form.reset();
        } else {
          alert('Gagal mengunggah template: ' + json.message);
        }
      } catch (err) {
        alert('Terjadi kesalahan saat mengunggah: ' + err.message);
      } finally {
        btn.disabled = false;
        btn.innerHTML = orig;
      }
    }

    async function handleResetAttendanceTemplate() {
      if (!confirm('Kembalikan template absensi ke template resmi bawaan sistem?')) return;
      try {
        const res = await fetch('/api/admin/attendance-template/reset', { method: 'POST' });
        const json = await res.json();
        if (json.success) {
          alert('Template berhasil dikembalikan ke bawaan sistem.');
        } else {
          alert('Gagal mereset: ' + json.message);
        }
      } catch (err) {
        alert('Gagal mereset: ' + err.message);
      }
    }
  </script>
  `;
}
