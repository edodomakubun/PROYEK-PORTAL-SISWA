import PizZip from 'pizzip';
import { DEFAULT_ATTENDANCE_XLSX_B64 } from './attendance-template-default';

export interface StudentAttendanceExportItem {
  id: number;
  nisn: string | null;
  nipd: string | null;
  name: string;
  gender: string | null;
}

export interface AttendanceRecordExportItem {
  student_id: number;
  date: string; // 'YYYY-MM-DD'
  status: string; // 'hadir' | 'sakit' | 'izin' | 'alpa'
  note?: string | null;
}

export interface AttendanceExcelParams {
  className: string;
  month: number; // 1 - 12
  year: number;
  subjectName?: string | null;
  teacherName?: string | null;
  teacherNip?: string | null;
  students: StudentAttendanceExportItem[];
  attendances: AttendanceRecordExportItem[];
  customTemplateB64?: string | null;
}

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Helper to get Excel column letter from 1-based column index (1 = A, 2 = B, ...)
function getColLetter(colIdx: number): string {
  let temp = colIdx;
  let letter = '';
  while (temp > 0) {
    const mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter;
}

/**
 * Generates Attendance Excel by directly modifying the worksheet XML inside the XLSX zip.
 * This preserves 100% of cell borders, styles, column widths, row heights, and print formatting!
 */
export function generateAttendanceExcel(params: AttendanceExcelParams): Uint8Array {
  const {
    className,
    month,
    year,
    subjectName,
    teacherName,
    teacherNip,
    students,
    attendances,
    customTemplateB64
  } = params;

  // Use custom template if provided by admin, otherwise use official default template
  const rawB64 = (customTemplateB64 && customTemplateB64.trim().length > 100)
    ? customTemplateB64.trim()
    : DEFAULT_ATTENDANCE_XLSX_B64;

  // Open the XLSX as a Zip file
  const zip = new PizZip(rawB64, { base64: true });

  // Locate worksheet1
  const sheetFile = zip.file('xl/worksheets/sheet1.xml');
  if (!sheetFile) {
    throw new Error('Worksheet sheet1.xml tidak ditemukan di dalam template.');
  }

  let xml = sheetFile.asText();

  // Helper to safely set a cell value while preserving its original style attribute (s="...")
  function setCell(ref: string, val: string | number | null | undefined, fallbackStyle: string = '8') {
    const isNum = typeof val === 'number';
    const valStr = val === null || val === undefined ? '' : String(val);

    // XML escape
    const escaped = valStr
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    const cellRegex = new RegExp('<c r=\x22' + ref + '\x22([^>]*?)(?:>(.*?)<\\/c>|\\/>)', 's');
    const m = xml.match(cellRegex);

    let styleAttr = ' s=\x22' + fallbackStyle + '\x22';
    if (m) {
      const existingAttrs = m[1];
      const sMatch = existingAttrs.match(/s=\x22(\d+)\x22/);
      if (sMatch) {
        styleAttr = ' s=\x22' + sMatch[1] + '\x22';
      }
    }

    let newCellXml = '';
    if (valStr === '') {
      // Empty cell preserving style attribute so borders are NOT lost!
      newCellXml = '<c r=\x22' + ref + '\x22' + styleAttr + '/>';
    } else if (isNum) {
      newCellXml = '<c r=\x22' + ref + '\x22' + styleAttr + '><v>' + escaped + '</v></c>';
    } else {
      newCellXml = '<c r=\x22' + ref + '\x22' + styleAttr + ' t=\x22inlineStr\x22><is><t>' + escaped + '</t></is></c>';
    }

    if (m) {
      xml = xml.replace(cellRegex, newCellXml);
    } else {
      // Insert cell into row if missing
      const rowNum = ref.match(/\d+/)?.[0] || '1';
      const rowRegex = new RegExp('(<row r=\x22' + rowNum + '\x22[^>]*>)(.*?)(<\\/row>)', 's');
      if (xml.match(rowRegex)) {
        xml = xml.replace(rowRegex, '$1$2' + newCellXml + '$3');
      }
    }
  }

  const monthName = MONTH_NAMES_ID[month - 1] || 'Bulan';
  const formattedClassName = className.toUpperCase().startsWith('KELAS')
    ? className.toUpperCase()
    : `KELAS ${className.toUpperCase()}`;

  // 1. Header Information
  setCell('B3', formattedClassName, '2');
  setCell('AP3', `${monthName.toUpperCase()} ${year}`, '2');

  // 2. Days in month
  const daysInMonth = new Date(year, month, 0).getDate();

  // 3. Map attendances
  const attendanceMap = new Map<number, Map<number, string>>();
  const daysWithAttendance = new Set<number>();

  for (const att of attendances) {
    if (!att.date) continue;
    const parts = att.date.split('-');
    if (parts.length >= 3) {
      const recYear = parseInt(parts[0], 10);
      const recMonth = parseInt(parts[1], 10);
      const recDay = parseInt(parts[2], 10);

      if (recYear === year && recMonth === month && recDay >= 1 && recDay <= 31) {
        if (!attendanceMap.has(att.student_id)) {
          attendanceMap.set(att.student_id, new Map());
        }
        attendanceMap.get(att.student_id)!.set(recDay, (att.status || 'hadir').toLowerCase());
        daysWithAttendance.add(recDay);
      }
    }
  }

  // 4. Fill Student Rows (Row 7 to Row 36)
  const dailyH = new Array(32).fill(0);
  const dailyS = new Array(32).fill(0);
  const dailyI = new Array(32).fill(0);
  const dailyA = new Array(32).fill(0);

  let grandTotalH = 0;
  let grandTotalS = 0;
  let grandTotalI = 0;
  let grandTotalA = 0;

  const maxSlots = 30;
  const studentCount = students.length;

  for (let idx = 0; idx < maxSlots; idx++) {
    const r = 7 + idx; // Excel row 7 to 36

    if (idx < studentCount) {
      const s = students[idx];
      const sGender = (s.gender || '').toLowerCase().includes('perempuan') ? 'P' : 'L';

      setCell(`A${r}`, idx + 1, '8');
      setCell(`B${r}`, s.nisn || '', '8');
      setCell(`C${r}`, s.nipd || '', '8');
      setCell(`D${r}`, s.name, '9');
      setCell(`E${r}`, sGender, '8');

      let studentH = 0;
      let studentS = 0;
      let studentI = 0;
      let studentA = 0;

      // Days 1 to 31 (Cols F to AJ, which is 6 to 36)
      for (let day = 1; day <= 31; day++) {
        const colLetter = getColLetter(5 + day); // 1->F(6), 31->AJ(36)
        const cellRef = `${colLetter}${r}`;

        if (day > daysInMonth) {
          setCell(cellRef, '-', '8');
        } else if (daysWithAttendance.has(day)) {
          const st = attendanceMap.get(s.id)?.get(day) || 'hadir';
          let code = 'H';
          if (st === 'sakit') {
            code = 'S';
            studentS++;
            dailyS[day]++;
          } else if (st === 'izin') {
            code = 'I';
            studentI++;
            dailyI[day]++;
          } else if (st === 'alpa') {
            code = 'A';
            studentA++;
            dailyA[day]++;
          } else {
            code = 'H';
            studentH++;
            dailyH[day]++;
          }
          setCell(cellRef, code, '8');
        } else {
          setCell(cellRef, '', '8');
        }
      }

      // Student summary
      setCell(`AL${r}`, studentH, '8');
      setCell(`AM${r}`, studentS, '8');
      setCell(`AN${r}`, studentI, '8');
      setCell(`AO${r}`, studentA, '8');
      setCell(`AP${r}`, studentS + studentI + studentA, '8');
      setCell(`AQ${r}`, '', '9');

      grandTotalH += studentH;
      grandTotalS += studentS;
      grandTotalI += studentI;
      grandTotalA += studentA;
    } else {
      // Empty row beyond students count: keep cell borders but clear values
      setCell(`A${r}`, '', '8');
      setCell(`B${r}`, '', '8');
      setCell(`C${r}`, '', '8');
      setCell(`D${r}`, '', '9');
      setCell(`E${r}`, '', '8');

      for (let day = 1; day <= 31; day++) {
        const colLetter = getColLetter(5 + day);
        setCell(`${colLetter}${r}`, '', '8');
      }
      setCell(`AL${r}`, '', '8');
      setCell(`AM${r}`, '', '8');
      setCell(`AN${r}`, '', '8');
      setCell(`AO${r}`, '', '8');
      setCell(`AP${r}`, '', '8');
      setCell(`AQ${r}`, '', '9');
    }
  }

  // 5. Daily Summary Rows (Rows 38 to 42)
  // Row 38: (H) HADIR
  for (let day = 1; day <= 31; day++) {
    const colLetter = getColLetter(5 + day);
    const cellRef = `${colLetter}38`;
    if (day <= daysInMonth && daysWithAttendance.has(day)) {
      setCell(cellRef, dailyH[day], '8');
    } else {
      setCell(cellRef, '', '8');
    }
  }
  setCell('AL38', grandTotalH, '8');

  // Row 39: (S) SAKIT
  for (let day = 1; day <= 31; day++) {
    const colLetter = getColLetter(5 + day);
    const cellRef = `${colLetter}39`;
    if (day <= daysInMonth && daysWithAttendance.has(day)) {
      setCell(cellRef, dailyS[day], '8');
    } else {
      setCell(cellRef, '', '8');
    }
  }
  setCell('AM39', grandTotalS, '8');

  // Row 40: (I) IZIN
  for (let day = 1; day <= 31; day++) {
    const colLetter = getColLetter(5 + day);
    const cellRef = `${colLetter}40`;
    if (day <= daysInMonth && daysWithAttendance.has(day)) {
      setCell(cellRef, dailyI[day], '8');
    } else {
      setCell(cellRef, '', '8');
    }
  }
  setCell('AN40', grandTotalI, '8');

  // Row 41: (A) ALPA
  for (let day = 1; day <= 31; day++) {
    const colLetter = getColLetter(5 + day);
    const cellRef = `${colLetter}41`;
    if (day <= daysInMonth && daysWithAttendance.has(day)) {
      setCell(cellRef, dailyA[day], '8');
    } else {
      setCell(cellRef, '', '8');
    }
  }
  setCell('AO41', grandTotalA, '8');

  // Row 42: JUMLAH S+I+A
  for (let day = 1; day <= 31; day++) {
    const colLetter = getColLetter(5 + day);
    const cellRef = `${colLetter}42`;
    if (day <= daysInMonth && daysWithAttendance.has(day)) {
      setCell(cellRef, dailyS[day] + dailyI[day] + dailyA[day], '8');
    } else {
      setCell(cellRef, '', '8');
    }
  }
  setCell('AP42', grandTotalS + grandTotalI + grandTotalA, '8');

  // 6. Presentase Absen (Rows 44 to 47)
  const effectiveDays = daysWithAttendance.size || 1;
  const totalPossible = studentCount * effectiveDays || 1;

  const pctH = ((grandTotalH / totalPossible) * 100).toFixed(1);
  const pctI = ((grandTotalI / totalPossible) * 100).toFixed(1);
  const pctS = ((grandTotalS / totalPossible) * 100).toFixed(1);
  const pctA = ((grandTotalA / totalPossible) * 100).toFixed(1);

  // Row 44: Hadir
  setCell('E44', grandTotalH, '10');
  setCell('G44', totalPossible, '10');
  setCell('I44', `${pctH} %`, '10');

  // Row 45: Izin
  setCell('E45', grandTotalI, '10');
  setCell('G45', totalPossible, '10');
  setCell('I45', `${pctI} %`, '10');

  // Row 46: Sakit
  setCell('E46', grandTotalS, '10');
  setCell('G46', totalPossible, '10');
  setCell('I46', `${pctS} %`, '10');

  // Row 47: Alpa
  setCell('E47', grandTotalA, '10');
  setCell('G47', totalPossible, '10');
  setCell('I47', `${pctA} %`, '10');

  // 7. Signatures (Rows 52 to 58)
  const today = new Date();
  const printDay = today.getDate();
  const printMonthName = MONTH_NAMES_ID[today.getMonth()];
  const printYear = today.getFullYear();

  // AC52: Tanggal Lelingluan
  setCell('AC52', `Lelingluan, ${printDay} ${printMonthName} ${printYear}`, '23');

  // AC53: Jabatan
  const roleLabel = subjectName 
    ? `Guru Mapel ${subjectName}` 
    : `Wali Kelas ${className.toUpperCase()}`;
  setCell('AC53', roleLabel, '23');

  // AC57: Nama Guru
  setCell('AC57', teacherName ? teacherName.toUpperCase() : 'NAMA GURU', '25');

  // AC58: NIP Guru
  setCell('AC58', teacherNip ? `NIP. ${teacherNip}` : 'NIP. -', '23');

  // Save modified XML back into the Zip file
  zip.file('xl/worksheets/sheet1.xml', xml);

  // Generate output binary Uint8Array
  const buffer = zip.generate({ type: 'uint8array' });
  return buffer;
}
