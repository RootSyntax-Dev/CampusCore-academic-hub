(() => {
  const CampusCore = (window.CampusCore = window.CampusCore || {});
  const COLLEGES_KEY = "campuscore_colleges_v3";
  const AUTH_USERS_KEY = "campuscore_users_v3";
  const AUTH_SESSION_KEY = "campuscore_session_v3";
  const PREFS_KEY = "campuscore_prefs_v3";
  const THEME_KEY = "campuscore_theme_v1";
  const FRESH_RESET_FLAG = "campuscore_v3_clean_reset_done";

  const GUEST_SESSION = {
    id: "guest",
    collegeCode: "",
    collegeName: "",
    role: "guest",
    name: "Guest Visitor",
    email: "",
    department: "",
  };

  function normalizeCollegeCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "-")
      .replace(/[^A-Z0-9_-]/g, "");
  }

  function hashPassword(password, salt = "cc2") {
    const input = `${salt}:${String(password || "")}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (c + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return `cc2$${salt}$${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
  }

  function verifyPassword(password, storedHash) {
    const raw = String(storedHash || "");
    if (raw.startsWith("cc2$")) {
      const parts = raw.split("$");
      const salt = parts[1] || "cc2";
      return hashPassword(password, salt) === raw;
    }
    return raw === String(password || "");
  }

  function getTodayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  class Store {
    constructor() {
      this.colleges = [];
      this.branches = [];
      this.students = [];
      this.users = [];
      this.session = { ...GUEST_SESSION };
      this.adminSupervisor = null;
      this.auditLog = [];
      this.notices = [];
      this.rules = [];
      this.settings = { ...CampusCore.Data.DEFAULT_SETTINGS };
      this.lastError = "";
      this.selectedIds = new Set();
      this.attendanceLog = {};
      this.listeners = new Set();
      this.state = {
        activeView: "overview",
        viewMode: "table",
        sidebarCollapsed: false,
        theme: "dark",
        filters: {
          search: "",
          branch: "",
          course: "",
          status: "",
          batch: "",
          sort: "id-asc",
        },
        noticeFilters: {
          search: "",
          priority: "",
          audience: "",
        },
        pagination: {
          page: 1,
          pageSize: 10,
        },
        attendanceFilters: {
          date: getTodayIso(),
          branch: "",
          batch: "",
        },
        feeFilters: {
          branch: "",
          feeStatus: "",
          semester: "",
        },
        auditFilters: {
          search: "",
          action: "",
        },
      };
    }

    init() {
      this.#purgeLegacyGlobalStorage();
      this.colleges = this.#loadColleges();
      this.users = this.#loadUsers();
      // Remove any orphaned college record that has no registered users
      const activeCodes = new Set(this.users.map((u) => u.collegeCode));
      this.colleges = this.colleges.filter((c) => activeCodes.has(c.code));
      this.session = this.#loadSession();

      if (this.session.role !== "guest" && this.session.collegeCode) {
        this.#loadCollegeData(this.session.collegeCode);
        this.state.activeView = this.#defaultViewForRole(this.session.role);
      } else {
        this.session = { ...GUEST_SESSION };
        this.#resetTenantMemory();
      }

      this.#loadPrefs();
      this.#applyTheme(this.state.theme);
      this.#persistColleges();
      this.#persistUsers();
      this.#notify();
    }

    #purgeLegacyGlobalStorage() {
      try {
        if (localStorage.getItem(FRESH_RESET_FLAG) === "1") return;
        const explicitOld = [
          "campuscore_students_v1",
          "campuscore_prefs_v1",
          "campuscore_daily_att_v1",
          "campuscore_attendance_log_v1",
          "campuscore_branches_v1",
          "campuscore_users_v1",
          "campuscore_session_v1",
          "campuscore_audit_log_v1",
          "campuscore_notices_v1",
          "campuscore_settings_v1",
          "campuscore_colleges_v2",
          "campuscore_users_v2",
          "campuscore_session_v2",
          "campuscore_prefs_v2",
          "campuscore_v2_fresh_reset_done",
          "edupulse_students_v1",
          "edupulse_prefs_v1",
        ];
        explicitOld.forEach((k) => {
          localStorage.removeItem(k);
        });
        if (typeof localStorage.length === "number" && typeof localStorage.key === "function") {
          const allKeys = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k) allKeys.push(k);
          }
          allKeys.forEach((k) => {
            if (
              k !== THEME_KEY &&
              !k.startsWith("campuscore_v3_") &&
              !k.startsWith("campuscore_tenant_v3_") &&
              k !== COLLEGES_KEY &&
              k !== AUTH_USERS_KEY &&
              k !== AUTH_SESSION_KEY &&
              k !== PREFS_KEY &&
              (k.startsWith("campuscore_") || k.startsWith("edupulse_"))
            ) {
              localStorage.removeItem(k);
            }
          });
        }
        localStorage.setItem(FRESH_RESET_FLAG, "1");
      } catch {
        // Ignore storage errors silently
      }
    }

    normalizeCollegeCode(raw) {
      return normalizeCollegeCode(raw);
    }

    #tenantKey(suffix, collegeCode = this.session?.collegeCode) {
      const code = normalizeCollegeCode(collegeCode);
      if (!code) return null;
      return `campuscore_tenant_v3_${code}_${suffix}`;
    }

    #resetTenantMemory(collegeName = "") {
      this.branches = CampusCore.Data.DEFAULT_BRANCHES.map((b) => ({ ...b }));
      CampusCore.Data.setBranches(this.branches);
      this.settings = {
        ...CampusCore.Data.DEFAULT_SETTINGS,
        campusName: collegeName || CampusCore.Data.DEFAULT_SETTINGS.campusName,
      };
      this.attendanceLog = {};
      this.auditLog = [];
      this.notices = [];
      this.rules = (CampusCore.Data.DEFAULT_CAMPUS_RULES || []).map((r) => ({ ...r }));
      this.students = [];
      this.selectedIds.clear();
    }

    #loadCollegeData(collegeCode) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      if (!cleanCode) {
        this.#resetTenantMemory();
        return;
      }
      const college = this.colleges.find((c) => c.code === cleanCode);
      this.branches = this.#loadBranches(cleanCode);
      CampusCore.Data.setBranches(this.branches);
      this.settings = this.#loadSettings(cleanCode, college?.name || "");
      this.attendanceLog = this.#loadAttendanceLog(cleanCode);
      this.auditLog = this.#loadAuditLog(cleanCode);
      this.notices = this.#loadNotices(cleanCode);
      this.rules = this.#loadRules(cleanCode);
      this.students = this.#loadStudents(cleanCode);
      this.#recomputeAttendanceFromLog();
      this.selectedIds.clear();
      this.#persistBranches(cleanCode);
      this.#persistSettings(cleanCode);
      this.#persistAttendanceLog(cleanCode);
      this.#persistAuditLog(cleanCode);
      this.#persistNotices(cleanCode);
      this.#persistRules(cleanCode);
      this.#persistStudents(cleanCode);
      const hasStudentLogins = this.users.some(
        (u) => u.collegeCode === cleanCode && u.role === "student"
      );
      if (!hasStudentLogins && this.students.length > 0) {
        this.#ensureStudentAccountsForCollege(cleanCode, this.students, {
          collegeName: college?.name || cleanCode,
        });
      }
    }

    getColleges() {
      return this.colleges.map((c) => ({ code: c.code, name: c.name }));
    }

    getBranchesForCollegeCode(collegeCode) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      if (!cleanCode) return CampusCore.Data.DEFAULT_BRANCHES.map((b) => ({ ...b }));
      return this.#loadBranches(cleanCode);
    }

    #loadColleges() {
      try {
        const raw = localStorage.getItem(COLLEGES_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const byCode = new Map();
        parsed.forEach((item) => {
          const code = normalizeCollegeCode(item?.code);
          const name = String(item?.name || "").trim();
          if (!code || !name) return;
          byCode.set(code, {
            code,
            name,
            adminEmail: String(item.adminEmail || "").trim(),
            createdAt: String(item.createdAt || new Date().toISOString()),
          });
        });
        return Array.from(byCode.values());
      } catch {
        return [];
      }
    }

    #persistColleges() {
      try {
        localStorage.setItem(COLLEGES_KEY, JSON.stringify(this.colleges));
      } catch {
        // Ignore storage errors silently
      }
    }

    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }

    #notify() {
      this.listeners.forEach((fn) => fn(this.getSnapshot()));
    }

    getPermissions() {
      const role = this.session?.role || "guest";
      const dept = this.session?.department || "";
      const isAdmin = role === "admin";
      const isTeacher = role === "teacher";
      const isStudent = role === "student";
      const isStaff = isAdmin || isTeacher;
      return {
        role,
        department: dept,
        isGuest: role === "guest",
        isStudent,
        isTeacher,
        isAdmin,
        isStaff,
        canViewSensitive: isStaff,
        canViewAdminPortal: isAdmin,
        canViewTeacherPortal: isTeacher,
        canViewStudentPortal: isStudent,
        canViewDirectory: !isStudent,
        canViewAttendanceRegister: isStaff,
        canViewFeeRecords: isAdmin,
        canAddStudent: isAdmin,
        canArchiveStudent: isAdmin,
        canDeleteStudent: isAdmin,
        canEditFees: isAdmin,
        canAddBranch: isAdmin,
        canRemoveBranch: isAdmin,
        canManageBatches: isAdmin,
        canManageAccounts: isAdmin,
        canViewOverview: isAdmin,
        canViewDepartments: isAdmin,
        canExportData: isStaff,
        canImportJson: isAdmin,
        canResetDemo: false,
        canViewAuditLog: isAdmin,
        canManageInstitutionSettings: isAdmin,
        canManageCampusRules: isAdmin,
        canManagePortalsPreview: isAdmin || Boolean(this.adminSupervisor),
        canAccessUserPortals: isAdmin,
        canViewCampusRules: role !== "guest",
        canPostNotice: isStaff,
        canPrintRecord: isStaff || isStudent,
        canEditSelfProfile: role !== "guest",
      };
    }

    getLinkedStudent() {
      if (this.session?.role !== "student") return null;
      const email = String(this.session.email || "").trim().toLowerCase();
      const roll = String(this.session.rollNo || "").trim().toLowerCase();
      return (
        this.students.find(
          (s) =>
            (email && String(s.email || "").trim().toLowerCase() === email) ||
            (roll && String(s.rollNo || "").trim().toLowerCase() === roll)
        ) || null
      );
    }

    canDeleteNotice(notice) {
      if (!notice) return false;
      const perms = this.getPermissions();
      if (perms.isAdmin) return true;
      return perms.isTeacher && notice.postedBy === this.session?.name;
    }

    canEditStudentRecord(student) {
      if (!student) return false;
      const role = this.session?.role || "guest";
      if (role === "admin") return true;
      if (role === "teacher") {
        const dept = this.session?.department || "All";
        return dept === "All" || student.branch === dept;
      }
      return false;
    }

    canRestoreStudent(student) {
      return Boolean(student && student.status === "Archived" && this.canEditStudentRecord(student));
    }

    canMarkStudentAttendance(student) {
      return this.canEditStudentRecord(student);
    }

    getSnapshot() {
      const selectedDate = this.state.attendanceFilters.date || getTodayIso();
      const filteredStudents = this.getFilteredStudents();
      const pageSize = [10, 25, 50].includes(Number(this.state.pagination.pageSize))
        ? Number(this.state.pagination.pageSize)
        : 10;
      const totalItems = filteredStudents.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      const page = Math.min(
        Math.max(1, Number(this.state.pagination.page) || 1),
        totalPages
      );
      this.state.pagination.page = page;
      const startIdx = (page - 1) * pageSize;
      const endIdx = Math.min(totalItems, startIdx + pageSize);
      const paginatedStudents = filteredStudents.slice(startIdx, endIdx);

      return {
        ...this.state,
        branches: this.branches,
        settings: { ...this.settings },
        students: this.students,
        filteredStudents,
        paginatedStudents,
        pagination: {
          page,
          pageSize,
          totalPages,
          totalItems,
          startItem: totalItems === 0 ? 0 : startIdx + 1,
          endItem: endIdx,
        },
        notices: this.notices,
        filteredNotices: this.getFilteredNotices(),
        rules: this.rules,
        attendanceStudents: this.getAttendanceStudents(),
        attendanceDates: this.getAttendanceRegisterDates(7),
        allAttendanceDates: this.getAttendanceRegisterDates(60),
        feeStudents: this.getFeeStudents(),
        linkedStudent: this.getLinkedStudent(),
        accountsDirectory:
          this.getPermissions().isAdmin && this.session?.collegeCode
            ? this.users
                .filter((u) => u.collegeCode === this.session.collegeCode)
                .map((u) => ({
                  id: u.id,
                  collegeCode: u.collegeCode,
                  collegeName: u.collegeName,
                  name: u.name,
                  email: u.email,
                  role: u.role,
                  department: u.department,
                  rollNo: u.rollNo || "",
                  employeeId: u.employeeId || "",
                  portalPassword: u.portalPassword || "",
                  isBlocked: Boolean(u.isBlocked),
                  blockedAt: u.blockedAt || "",
                }))
            : [],
        auditLog: this.auditLog,
        filteredAuditLog: this.getFilteredAuditLog(),
        attendanceLog: this.attendanceLog,
        dailyAttendance: {
          date: selectedDate,
          marks: this.attendanceLog[selectedDate] || {},
        },
        selectedIds: Array.from(this.selectedIds),
        collegesCount: this.colleges.length,
        auth: {
          session: { ...this.session },
          permissions: this.getPermissions(),
          usersCount: this.users.length,
          collegesCount: this.colleges.length,
          isAdminPreview: Boolean(this.adminSupervisor),
          adminSupervisor: this.adminSupervisor ? { ...this.adminSupervisor } : null,
        },
      };
    }

    #normalizeStudent(raw, fallbackId) {
      const id = Number(raw.id) || fallbackId;
      const cgpaNum = Number(raw.cgpa);
      const validStatus = CampusCore.Data.STATUSES.includes(raw.status)
        ? raw.status
        : "Active";
      const validSemester = CampusCore.Data.SEMESTERS.includes(raw.semester)
        ? raw.semester
        : "Sem 4";
      const validFeeStatus = CampusCore.Data.FEE_STATUSES.includes(raw.feeStatus)
        ? raw.feeStatus
        : "Paid";

      const heldRaw = Number(raw.classesHeld);
      const attNumRaw = Number(raw.attendance);
      const attClamped = Number.isFinite(attNumRaw)
        ? Math.min(100, Math.max(0, Math.round(attNumRaw)))
        : 85;

      const classesHeld =
        Number.isFinite(heldRaw) && heldRaw > 0 ? Math.round(heldRaw) : 50;
      const attendedRaw = Number(raw.classesAttended);
      const classesAttended =
        Number.isFinite(attendedRaw) && attendedRaw >= 0
          ? Math.min(classesHeld, Math.round(attendedRaw))
          : Math.round((attClamped / 100) * classesHeld);

      const attendance =
        Number.isFinite(heldRaw) && heldRaw > 0 && Number.isFinite(attendedRaw)
          ? Math.round((classesAttended / classesHeld) * 100)
          : attClamped;

      const baseHeldRaw = Number(raw.baseClassesHeld);
      const baseAttRaw = Number(raw.baseClassesAttended);
      const baseClassesHeld =
        Number.isFinite(baseHeldRaw) && baseHeldRaw >= 0
          ? Math.round(baseHeldRaw)
          : classesHeld;
      const baseClassesAttended =
        Number.isFinite(baseAttRaw) && baseAttRaw >= 0
          ? Math.min(baseClassesHeld, Math.round(baseAttRaw))
          : classesAttended;

      const validRelation = CampusCore.Data.GUARDIAN_RELATIONS.includes(
        raw.guardianRelation
      )
        ? raw.guardianRelation
        : "Guardian";
      const prevStatusValid = ["Active", "On Leave", "Graduated"].includes(
        raw.previousStatus
      )
        ? raw.previousStatus
        : validStatus !== "Archived"
          ? validStatus
          : "Active";

      const courseClean = String(raw.course || "B.Tech").trim();
      const defaultFeeByCourse =
        courseClean === "M.Tech" || courseClean === "PhD"
          ? 95000
          : courseClean === "B.Sc" || courseClean === "M.Sc"
            ? 65000
            : CampusCore.Data.DEFAULT_TOTAL_FEE || 85000;
      const totalFeeRaw = Number(raw.totalFee);
      const totalFee =
        Number.isFinite(totalFeeRaw) && totalFeeRaw > 0
          ? Math.round(totalFeeRaw)
          : defaultFeeByCourse;

      const paidRaw = Number(raw.paidAmount);
      let paidAmount;
      if (Number.isFinite(paidRaw) && paidRaw >= 0) {
        paidAmount = Math.min(totalFee, Math.round(paidRaw));
      } else if (validFeeStatus === "Paid") {
        paidAmount = totalFee;
      } else if (validFeeStatus === "Partial") {
        paidAmount = Math.round(totalFee * 0.5);
      } else {
        paidAmount = 0;
      }

      const balanceDue = Math.max(0, totalFee - paidAmount);
      const derivedFeeStatus =
        paidAmount >= totalFee ? "Paid" : paidAmount > 0 ? "Partial" : "Pending";
      const validPaymentMode = CampusCore.Data.PAYMENT_MODES.includes(
        raw.paymentMode
      )
        ? raw.paymentMode
        : paidAmount > 0
          ? "UPI"
          : "";

      return {
        id,
        admissionNo:
          String(raw.admissionNo || "").trim() ||
          `ADM-2026-${String(id).padStart(3, "0")}`,
        rollNo:
          String(raw.rollNo || "").trim() ||
          CampusCore.Data.generateRollNo(raw.branch, raw.batch, []),
        name: String(raw.name || "").trim(),
        email: String(raw.email || "").trim(),
        mobile: String(raw.mobile || "").trim(),
        guardianName: String(raw.guardianName || "").trim(),
        guardianRelation: validRelation,
        guardianPhone: String(raw.guardianPhone || "").trim(),
        branch: String(raw.branch || "Computer Science").trim(),
        course: courseClean,
        batch: String(raw.batch || "").trim(),
        semester: validSemester,
        photo: typeof raw.photo === "string" ? raw.photo : "",
        cgpa: Number.isFinite(cgpaNum)
          ? Math.min(10, Math.max(0, Number(cgpaNum.toFixed(2))))
          : 8.0,
        attendance,
        classesHeld,
        classesAttended,
        baseClassesHeld,
        baseClassesAttended,
        status: validStatus,
        previousStatus: prevStatusValid,
        archivedAt: raw.archivedAt ? String(raw.archivedAt) : null,
        archivedBy: raw.archivedBy ? String(raw.archivedBy) : null,
        totalFee,
        paidAmount,
        balanceDue,
        feeStatus: derivedFeeStatus,
        lastReceiptNo:
          String(raw.lastReceiptNo || "").trim() ||
          (paidAmount > 0 ? `REC-2026-${100 + id}` : ""),
        paymentMode: validPaymentMode,
        lastPaymentDate: raw.lastPaymentDate ? String(raw.lastPaymentDate) : "",
        lastPaymentAmount: Number(raw.lastPaymentAmount) || paidAmount,
        lastPaymentNote: raw.lastPaymentNote ? String(raw.lastPaymentNote) : "",
        dob: String(raw.dob || "").trim(),
        gender: CampusCore.Data.GENDERS.includes(raw.gender)
          ? raw.gender
          : "Prefer not to say",
        bloodGroup: CampusCore.Data.BLOOD_GROUPS.includes(raw.bloodGroup)
          ? raw.bloodGroup
          : "",
        category: CampusCore.Data.CATEGORIES.includes(raw.category)
          ? raw.category
          : "General",
        address: String(raw.address || "").trim(),
        admissionDate: String(raw.admissionDate || "").trim(),
        hostelStatus: String(raw.hostelStatus || "Day Scholar").trim() || "Day Scholar",
        scholarship: String(raw.scholarship || "None").trim() || "None",
        backlogs: Number.isFinite(Number(raw.backlogs))
          ? Math.min(20, Math.max(0, Math.round(Number(raw.backlogs))))
          : 0,
        remarks: String(raw.remarks || "").trim(),
      };
    }

    #loadSettings(collegeCode = this.session?.collegeCode, fallbackCollegeName = "") {
      const defaults = {
        ...CampusCore.Data.DEFAULT_SETTINGS,
        campusName: fallbackCollegeName || CampusCore.Data.DEFAULT_SETTINGS.campusName,
      };
      const key = this.#tenantKey("settings", collegeCode);
      if (!key) return defaults;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return defaults;
        const minAtt = Number(parsed.minAttendancePct);
        const defFee = Number(parsed.defaultTotalFee);
        return {
          campusName:
            String(parsed.campusName || "").trim() || defaults.campusName,
          academicYear:
            String(parsed.academicYear || "").trim() || defaults.academicYear,
          minAttendancePct:
            Number.isFinite(minAtt) && minAtt >= 50 && minAtt <= 95
              ? Math.round(minAtt)
              : defaults.minAttendancePct,
          defaultTotalFee:
            Number.isFinite(defFee) && defFee >= 1000 && defFee <= 1000000
              ? Math.round(defFee)
              : defaults.defaultTotalFee,
          compactMode: Boolean(parsed.compactMode),
        };
      } catch {
        return defaults;
      }
    }

    #persistSettings(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("settings", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.settings));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    updateDisplaySetting({ compactMode }) {
      if (typeof compactMode === "boolean") {
        this.settings = { ...this.settings, compactMode };
        this.#persistSettings();
        this.#notify();
      }
    }

    updateInstitutionSettings({ campusName, academicYear, minAttendancePct, defaultTotalFee }) {
      if (!this.getPermissions().canManageInstitutionSettings) {
        return { ok: false, error: "Only Admins can update institution settings." };
      }
      const cleanName = String(campusName || "").trim();
      const cleanYear = String(academicYear || "").trim();
      const minAtt = Math.round(Number(minAttendancePct));
      const defFee = Math.round(Number(defaultTotalFee));

      if (cleanName.length < 3) {
        return { ok: false, error: "Institution name must be at least 3 characters." };
      }
      if (cleanYear.length < 4) {
        return { ok: false, error: "Enter a valid academic year (e.g. 2026–27)." };
      }
      if (!Number.isFinite(minAtt) || minAtt < 50 || minAtt > 95) {
        return { ok: false, error: "Minimum attendance % must be between 50 and 95." };
      }
      if (!Number.isFinite(defFee) || defFee < 1000 || defFee > 1000000) {
        return { ok: false, error: "Default semester fee must be between ₹1,000 and ₹10,00,000." };
      }

      this.settings = {
        ...this.settings,
        campusName: cleanName,
        academicYear: cleanYear,
        minAttendancePct: minAtt,
        defaultTotalFee: defFee,
      };
      if (this.session?.collegeCode) {
        this.session = { ...this.session, collegeName: cleanName };
        this.colleges = this.colleges.map((c) =>
          c.code === this.session.collegeCode ? { ...c, name: cleanName } : c
        );
        this.#persistColleges();
        this.#persistSession();
      }
      this.#recordAudit(
        "Settings Updated",
        cleanName,
        `Year ${cleanYear} · Min Att ${minAtt}% · Default Fee ₹${defFee.toLocaleString("en-IN")}`
      );
      this.#persistSettings();
      this.#notify();
      return { ok: true, settings: { ...this.settings } };
    }

    resetSettings() {
      const college = this.colleges.find((c) => c.code === this.session?.collegeCode);
      this.settings = {
        ...CampusCore.Data.DEFAULT_SETTINGS,
        campusName: college?.name || CampusCore.Data.DEFAULT_SETTINGS.campusName,
      };
      this.#persistSettings();
      this.#notify();
      return { ...this.settings };
    }

    #loadAuditLog(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("audit_log", collegeCode);
      if (!key) return [];
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.slice(0, 250);
      } catch {
        return [];
      }
    }

    #persistAuditLog(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("audit_log", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.auditLog));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #recordAudit(action, target, details = "") {
      const entry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorName: this.session?.name || "System",
        actorRole: this.session?.role || "guest",
        action,
        target: String(target || "System"),
        details: String(details || ""),
      };
      this.auditLog = [entry, ...this.auditLog].slice(0, 250);
      this.#persistAuditLog();
    }

    #loadNotices(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("notices", collegeCode);
      if (!key) return [];
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.map((n, idx) => ({
          id: String(n.id || `ntc-${idx + 1}`),
          title: String(n.title || "").trim(),
          body: String(n.body || "").trim(),
          audience: String(n.audience || "All Campus").trim(),
          priority: n.priority === "Urgent" ? "Urgent" : "Normal",
          date: String(n.date || getTodayIso()).slice(0, 10),
          postedBy: String(n.postedBy || "Administration").trim(),
          postedRole: n.postedRole === "teacher" ? "teacher" : "admin",
        }));
      } catch {
        return [];
      }
    }

    #persistNotices(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("notices", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.notices));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    getFilteredNotices() {
      const { search, priority, audience } = this.state.noticeFilters || {
        search: "",
        priority: "",
        audience: "",
      };
      const q = String(search || "").trim().toLowerCase();
      return [...this.notices]
        .filter((n) => {
          if (priority && n.priority !== priority) return false;
          if (audience && n.audience !== audience) return false;
          if (!q) return true;
          return (
            n.title.toLowerCase().includes(q) ||
            n.body.toLowerCase().includes(q) ||
            n.audience.toLowerCase().includes(q) ||
            n.postedBy.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => {
          if (a.priority === "Urgent" && b.priority !== "Urgent") return -1;
          if (a.priority !== "Urgent" && b.priority === "Urgent") return 1;
          return String(b.date || "").localeCompare(String(a.date || ""));
        });
    }

    setNoticeFilter(key, value) {
      this.state.noticeFilters = {
        ...this.state.noticeFilters,
        [key]: value,
      };
      this.#notify();
    }

    clearNoticeFilters() {
      this.state.noticeFilters = {
        search: "",
        priority: "",
        audience: "",
      };
      this.#notify();
    }

    addNotice({ title, body = "", audience = "All Campus", priority = "Normal", date = "" }) {
      if (!this.getPermissions().canPostNotice) {
        return { ok: false, error: "Sign in as Teacher or Admin to post notices." };
      }
      const cleanTitle = String(title || "").trim();
      if (cleanTitle.length < 3) {
        return { ok: false, error: "Notice title must be at least 3 characters." };
      }
      const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))
        ? date
        : getTodayIso();
      const created = {
        id: `ntc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: cleanTitle,
        body: String(body || "").trim(),
        audience: String(audience || "All Campus").trim() || "All Campus",
        priority: priority === "Urgent" ? "Urgent" : "Normal",
        date: cleanDate,
        postedBy: this.session?.name || "Staff",
        postedRole: this.session?.role === "teacher" ? "teacher" : "admin",
      };
      this.notices = [created, ...this.notices].slice(0, 50);
      this.#recordAudit(
        "Notice Posted",
        created.title,
        `${created.priority} · ${created.audience} (${created.date})`
      );
      this.#persistNotices();
      this.#notify();
      return { ok: true, notice: created };
    }

    deleteNotice(id) {
      const target = this.notices.find((n) => n.id === String(id));
      if (!target || !this.canDeleteNotice(target)) return null;
      this.notices = this.notices.filter((n) => n.id !== target.id);
      this.#recordAudit("Notice Removed", target.title, target.audience);
      this.#persistNotices();
      this.#notify();
      return target;
    }

    #loadBranches(collegeCode = this.session?.collegeCode) {
      const defaults = CampusCore.Data.DEFAULT_BRANCHES.map((b) => ({ ...b }));
      const key = this.#tenantKey("branches", collegeCode);
      if (!key) return defaults;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) return defaults;
        const seen = new Set();
        const valid = [];
        parsed.forEach((item) => {
          const name = String(item?.name || "").trim();
          const code = String(item?.code || "").trim().toUpperCase();
          if (!name || !code || seen.has(name.toLowerCase())) return;
          seen.add(name.toLowerCase());
          const preset = CampusCore.Data.getColorPreset(item.hex || item.color);
          valid.push({
            name,
            shortName:
              String(item.shortName || "").trim() ||
              (name.length > 14 ? `${name.slice(0, 12)}…` : name),
            code,
            color: item.color || preset.hex,
            hex: item.hex || preset.hex,
            pillClass: item.pillClass || preset.pillClass,
            gradient: item.gradient || preset.gradient,
            custom: Boolean(item.custom),
          });
        });
        return valid.length > 0 ? valid : defaults;
      } catch {
        return defaults;
      }
    }

    #persistBranches(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("branches", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.branches));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #loadUsers() {
      try {
        const raw = localStorage.getItem(AUTH_USERS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const byScopedKey = new Map();
        parsed.forEach((item) => {
          const collegeCode = normalizeCollegeCode(item?.collegeCode);
          const email = String(item?.email || "").trim().toLowerCase();
          const passHash = String(item?.passwordHash || item?.password || "");
          if (!collegeCode || !email || !item?.name || !passHash) return;
          const role =
            item.role === "admin"
              ? "admin"
              : item.role === "student"
                ? "student"
                : "teacher";
          const scopedKey = `${collegeCode}::${email}`;
          byScopedKey.set(scopedKey, {
            id: String(item.id || `usr-${Date.now()}`),
            collegeCode,
            collegeName:
              String(item.collegeName || "").trim() ||
              this.colleges.find((c) => c.code === collegeCode)?.name ||
              collegeCode,
            name: String(item.name).trim(),
            email: String(item.email).trim(),
            passwordHash: passHash,
            portalPassword: String(item.portalPassword || ""),
            role,
            department:
              role === "admin"
                ? "All"
                : role === "student"
                  ? String(item.department || "").trim()
                  : String(item.department || "Computer Science").trim(),
            rollNo: String(item.rollNo || "").trim(),
            phone: String(item.phone || "").trim(),
            designation: String(item.designation || "").trim(),
            qualification: String(item.qualification || "").trim(),
            specialization: String(item.specialization || "").trim(),
            officeHours: String(item.officeHours || "").trim(),
            employeeId: String(item.employeeId || "").trim(),
            officeLocation: String(item.officeLocation || "").trim(),
            supportEmail: String(item.supportEmail || "").trim(),
            responsibilities: String(item.responsibilities || "").trim(),
            photo: typeof item.photo === "string" ? item.photo : "",
            isBlocked: Boolean(item.isBlocked),
            blockedAt: String(item.blockedAt || "").trim(),
            autoProvisioned: Boolean(item.autoProvisioned),
          });
        });
        return Array.from(byScopedKey.values());
      } catch {
        return [];
      }
    }

    #persistUsers() {
      try {
        localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(this.users));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #loadSession() {
      try {
        const raw = localStorage.getItem(AUTH_SESSION_KEY);
        if (!raw) return { ...GUEST_SESSION };
        const parsed = JSON.parse(raw);
        const collegeCode = normalizeCollegeCode(parsed?.collegeCode);
        if (
          !parsed ||
          !collegeCode ||
          !["admin", "teacher", "student"].includes(parsed.role)
        ) {
          return { ...GUEST_SESSION };
        }
        if (parsed.adminSupervisorId) {
          const sup = this.users.find(
            (u) =>
              u.id === String(parsed.adminSupervisorId) &&
              u.collegeCode === collegeCode &&
              u.role === "admin"
          );
          if (sup && !sup.isBlocked) {
            this.adminSupervisor = {
              id: sup.id,
              collegeCode: sup.collegeCode,
              collegeName:
                this.colleges.find((c) => c.code === sup.collegeCode)?.name ||
                sup.collegeName ||
                sup.collegeCode,
              role: "admin",
              name: sup.name,
              email: sup.email,
              department: "All",
              rollNo: "",
              phone: String(sup.phone || ""),
              designation: String(sup.designation || ""),
              qualification: String(sup.qualification || ""),
              specialization: String(sup.specialization || ""),
              officeHours: String(sup.officeHours || ""),
              employeeId: String(sup.employeeId || ""),
              officeLocation: String(sup.officeLocation || ""),
              supportEmail: String(sup.supportEmail || ""),
              responsibilities: String(sup.responsibilities || ""),
              photo: typeof sup.photo === "string" ? sup.photo : "",
            };
          }
        }
        const registeredUser = this.users.find(
          (u) => u.id === String(parsed.id || "") && u.collegeCode === collegeCode
        );
        if (!registeredUser || registeredUser.isBlocked) {
          if (this.adminSupervisor && parsed.role === "student" && parsed.name && !registeredUser?.isBlocked) {
            return {
              id: String(parsed.id || "preview-student"),
              collegeCode,
              collegeName: this.adminSupervisor.collegeName,
              role: "student",
              name: String(parsed.name),
              email: String(parsed.email || ""),
              department: String(parsed.department || ""),
              rollNo: String(parsed.rollNo || ""),
            };
          }
          this.adminSupervisor = null;
          return { ...GUEST_SESSION };
        }
        return {
          id: registeredUser.id,
          collegeCode: registeredUser.collegeCode,
          collegeName:
            this.colleges.find((c) => c.code === registeredUser.collegeCode)?.name ||
            registeredUser.collegeName ||
            registeredUser.collegeCode,
          role: registeredUser.role,
          name: registeredUser.name,
          email: registeredUser.email,
          department:
            registeredUser.role === "admin"
              ? "All"
              : String(
                  registeredUser.department ||
                    (registeredUser.role === "teacher" ? "Computer Science" : "")
                ),
          rollNo: String(registeredUser.rollNo || ""),
          phone: String(registeredUser.phone || ""),
          designation: String(registeredUser.designation || ""),
          qualification: String(registeredUser.qualification || ""),
          specialization: String(registeredUser.specialization || ""),
          officeHours: String(registeredUser.officeHours || ""),
          employeeId: String(registeredUser.employeeId || ""),
          officeLocation: String(registeredUser.officeLocation || ""),
          supportEmail: String(registeredUser.supportEmail || ""),
          responsibilities: String(registeredUser.responsibilities || ""),
          photo: typeof registeredUser.photo === "string" ? registeredUser.photo : "",
        };
      } catch {
        this.adminSupervisor = null;
        return { ...GUEST_SESSION };
      }
    }

    #persistSession() {
      try {
        if (this.session.role === "guest" || !this.session.collegeCode) {
          localStorage.removeItem(AUTH_SESSION_KEY);
        } else {
          localStorage.setItem(
            AUTH_SESSION_KEY,
            JSON.stringify({
              ...this.session,
              adminSupervisorId: this.adminSupervisor?.id || "",
            })
          );
        }
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #defaultViewForRole(role) {
      if (role === "admin") return "admin-panel";
      if (role === "teacher") return "teacher-panel";
      if (role === "student") return "student-portal";
      return "overview";
    }

    login({ collegeCode, email, password, expectedRole = "" }) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      const cleanIdent = String(email || "").trim().toLowerCase();
      const rawPass = String(password || "");
      if (!cleanCode || cleanCode.length < 2) {
        return { ok: false, error: "Please enter your College Code (e.g. NIT-2026)." };
      }
      if (!cleanIdent || !rawPass) {
        return { ok: false, error: "Please enter both email/roll no and password." };
      }
      const college = this.colleges.find((c) => c.code === cleanCode);
      if (!college) {
        return {
          ok: false,
          error: `No college registered under code "${cleanCode}". Register your College as Admin first or check the code.`,
        };
      }
      const match = this.users.find(
        (u) =>
          u.collegeCode === cleanCode &&
          (u.email.toLowerCase() === cleanIdent ||
            (u.rollNo && u.rollNo.toLowerCase() === cleanIdent) ||
            (u.employeeId && u.employeeId.toLowerCase() === cleanIdent)) &&
          verifyPassword(rawPass, u.passwordHash)
      );
      if (!match) {
        return {
          ok: false,
          error: `Invalid credentials for college "${cleanCode}".`,
        };
      }
      if (match.isBlocked) {
        return {
          ok: false,
          error:
            "Your portal account has been blocked by the College Administrator. Contact Admin to restore access.",
        };
      }
      if (!match.portalPassword) {
        this.users = this.users.map((u) =>
          u.id === match.id ? { ...u, portalPassword: rawPass } : u
        );
        this.#persistUsers();
      }
      if (
        expectedRole &&
        ["admin", "teacher", "student"].includes(expectedRole) &&
        match.role !== expectedRole
      ) {
        const label =
          match.role === "admin"
            ? "Admin"
            : match.role === "teacher"
              ? "Teacher"
              : "Student";
        return {
          ok: false,
          error: `This account is registered under the ${label} portal. Select ${label} above to sign in.`,
        };
      }
      this.adminSupervisor = null;
      this.session = {
        id: match.id,
        collegeCode: match.collegeCode,
        collegeName: college.name || match.collegeName || match.collegeCode,
        role: match.role,
        name: match.name,
        email: match.email,
        department:
          match.role === "admin"
            ? "All"
            : match.department || (match.role === "teacher" ? "Computer Science" : ""),
        rollNo: match.rollNo || "",
        phone: String(match.phone || ""),
        designation: String(match.designation || ""),
        qualification: String(match.qualification || ""),
        specialization: String(match.specialization || ""),
        officeHours: String(match.officeHours || ""),
        employeeId: String(match.employeeId || ""),
        officeLocation: String(match.officeLocation || ""),
        supportEmail: String(match.supportEmail || ""),
        responsibilities: String(match.responsibilities || ""),
        photo: typeof match.photo === "string" ? match.photo : "",
      };
      this.clearFilters({ includeSearch: true, notify: false });
      this.#loadCollegeData(this.session.collegeCode);
      this.state.activeView = this.#defaultViewForRole(this.session.role);
      this.#persistSession();
      this.#notify();
      return { ok: true, session: { ...this.session } };
    }

    signUp({
      collegeCode,
      collegeName = "",
      name,
      email,
      password,
      role,
      department,
      rollNo = "",
    }) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      const cleanCollegeName = String(collegeName || "").trim();
      const cleanName = String(name || "").trim();
      const cleanEmail = String(email || "").trim();
      const cleanRoll = String(rollNo || "").trim();
      const rawPass = String(password || "");
      const validRole =
        role === "admin" ? "admin" : role === "student" ? "student" : "teacher";
      const validDept =
        validRole === "admin"
          ? "All"
          : validRole === "student"
            ? String(department || "").trim()
            : String(department || "Computer Science").trim();

      if (!/^[A-Z0-9][A-Z0-9_-]{1,15}$/.test(cleanCode)) {
        return {
          ok: false,
          error: "College Code must be 2–16 letters, numbers, hyphens, or underscores (e.g. NIT-01).",
        };
      }
      if (cleanName.length < 2) {
        return { ok: false, error: "Full name must be at least 2 characters." };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (rawPass.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }

      const existingCollege = this.colleges.find((c) => c.code === cleanCode);
      const hasAdminInCollege = this.users.some(
        (u) => u.collegeCode === cleanCode && u.role === "admin"
      );

      let resolvedCollegeName = existingCollege?.name || cleanCollegeName;

      if (validRole === "admin") {
        if (existingCollege || hasAdminInCollege) {
          return {
            ok: false,
            error: `College Code "${cleanCode}" is already registered. For security, another admin cannot self-register here—ask your College Admin to add you from inside Admin Console.`,
          };
        }
        if (cleanCollegeName.length < 3) {
          return {
            ok: false,
            error: "Please enter your Institution / College Name (at least 3 characters).",
          };
        }
        resolvedCollegeName = cleanCollegeName;
      } else {
        if (!existingCollege) {
          return {
            ok: false,
            error: `College Code "${cleanCode}" is not registered yet. Ask your College Admin to create your college portal first.`,
          };
        }
        resolvedCollegeName = existingCollege.name;
      }

      const emailClaimTarget = this.users.find(
        (u) =>
          u.collegeCode === cleanCode &&
          u.email.toLowerCase() === cleanEmail.toLowerCase()
      );
      if (
        emailClaimTarget &&
        !(validRole === "student" && emailClaimTarget.role === "student" && emailClaimTarget.autoProvisioned && !emailClaimTarget.isBlocked)
      ) {
        return {
          ok: false,
          error: `An account with this email already exists in college "${cleanCode}".`,
        };
      }

      const rollClaimTarget =
        validRole === "student" && cleanRoll
          ? this.users.find(
              (u) =>
                u.collegeCode === cleanCode &&
                u.role === "student" &&
                u.rollNo &&
                u.rollNo.toLowerCase() === cleanRoll.toLowerCase()
            )
          : null;
      if (
        rollClaimTarget &&
        !(rollClaimTarget.autoProvisioned && !rollClaimTarget.isBlocked)
      ) {
        return {
          ok: false,
          error: `Roll No "${cleanRoll}" is already linked to a Student account in "${cleanCode}".`,
        };
      }

      const claimableStudent =
        validRole === "student" ? emailClaimTarget || rollClaimTarget : null;
      if (claimableStudent && emailClaimTarget && rollClaimTarget && emailClaimTarget.id !== rollClaimTarget.id) {
        return {
          ok: false,
          error: `Email and Roll No match different student records in "${cleanCode}".`,
        };
      }

      if (validRole === "admin" && !existingCollege) {
        this.colleges = [
          ...this.colleges,
          {
            code: cleanCode,
            name: resolvedCollegeName,
            adminEmail: cleanEmail,
            createdAt: new Date().toISOString(),
          },
        ];
      }

      const salt = `${cleanCode.toLowerCase()}-${Date.now().toString(36)}`;
      const created = claimableStudent
        ? {
            ...claimableStudent,
            collegeName: resolvedCollegeName,
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(rawPass, salt),
            portalPassword: rawPass,
            department: validDept || claimableStudent.department,
            rollNo: cleanRoll || claimableStudent.rollNo,
            autoProvisioned: false,
          }
        : {
            id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            collegeCode: cleanCode,
            collegeName: resolvedCollegeName,
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(rawPass, salt),
            portalPassword: rawPass,
            role: validRole,
            department: validDept,
            rollNo: validRole === "student" ? cleanRoll : "",
            phone: "",
            designation: "",
            qualification: "",
            specialization: "",
            officeHours: "",
            employeeId: "",
            officeLocation: "",
            supportEmail: "",
            responsibilities: "",
            photo: "",
            isBlocked: false,
            blockedAt: "",
            autoProvisioned: false,
          };
      this.users = claimableStudent
        ? this.users.map((u) => (u.id === created.id ? created : u))
        : [...this.users, created];
      this.adminSupervisor = null;
      this.session = {
        id: created.id,
        collegeCode: created.collegeCode,
        collegeName: resolvedCollegeName,
        role: created.role,
        name: created.name,
        email: created.email,
        department: created.department,
        rollNo: created.rollNo,
        phone: "",
        designation: "",
        qualification: "",
        specialization: "",
        officeHours: "",
        employeeId: "",
        officeLocation: "",
        supportEmail: "",
        responsibilities: "",
        photo: "",
      };
      this.#persistColleges();
      this.#persistUsers();
      this.#persistSession();
      this.clearFilters({ includeSearch: true, notify: false });
      this.#loadCollegeData(this.session.collegeCode);
      this.state.activeView = this.#defaultViewForRole(this.session.role);
      this.#notify();
      return { ok: true, session: { ...this.session } };
    }

    createAccountByAdmin({ name, email, password, role, department, rollNo = "" }) {
      if (!this.getPermissions().canManageAccounts || !this.session?.collegeCode) {
        return { ok: false, error: "Only a signed-in College Admin can create accounts." };
      }
      const cleanCode = this.session.collegeCode;
      const cleanCollegeName = this.session.collegeName || cleanCode;
      const cleanName = String(name || "").trim();
      const cleanEmail = String(email || "").trim();
      const cleanRoll = String(rollNo || "").trim();
      const rawPass = String(password || "");
      const validRole =
        role === "admin" ? "admin" : role === "student" ? "student" : "teacher";
      const validDept =
        validRole === "admin"
          ? "All"
          : validRole === "student"
            ? String(department || "").trim()
            : String(department || "Computer Science").trim();

      if (cleanName.length < 2) {
        return { ok: false, error: "Full name must be at least 2 characters." };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (rawPass.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }
      const emailConflict = this.users.find(
        (u) =>
          u.collegeCode === cleanCode &&
          u.email.toLowerCase() === cleanEmail.toLowerCase()
      );
      if (
        emailConflict &&
        !(validRole === "student" && emailConflict.role === "student" && emailConflict.autoProvisioned)
      ) {
        return {
          ok: false,
          error: `An account with this email already exists in "${cleanCode}".`,
        };
      }

      const rollConflict =
        validRole === "student" && cleanRoll
          ? this.users.find(
              (u) =>
                u.collegeCode === cleanCode &&
                u.role === "student" &&
                u.rollNo &&
                u.rollNo.toLowerCase() === cleanRoll.toLowerCase()
            )
          : null;
      if (rollConflict && !rollConflict.autoProvisioned) {
        return {
          ok: false,
          error: `Roll No "${cleanRoll}" is already linked to another Student account in "${cleanCode}".`,
        };
      }

      const claimableAdminTarget =
        validRole === "student" ? emailConflict || rollConflict : null;
      if (claimableAdminTarget && emailConflict && rollConflict && emailConflict.id !== rollConflict.id) {
        return {
          ok: false,
          error: `Email and Roll No match different student records in "${cleanCode}".`,
        };
      }

      const salt = `${cleanCode.toLowerCase()}-${Date.now().toString(36)}`;
      const created = claimableAdminTarget
        ? {
            ...claimableAdminTarget,
            collegeName: cleanCollegeName,
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(rawPass, salt),
            portalPassword: rawPass,
            department: validDept || claimableAdminTarget.department,
            rollNo: cleanRoll || claimableAdminTarget.rollNo,
            autoProvisioned: false,
          }
        : {
            id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            collegeCode: cleanCode,
            collegeName: cleanCollegeName,
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(rawPass, salt),
            portalPassword: rawPass,
            role: validRole,
            department: validDept,
            rollNo: validRole === "student" ? cleanRoll : "",
            phone: "",
            designation: "",
            qualification: "",
            specialization: "",
            officeHours: "",
            employeeId: "",
            officeLocation: "",
            supportEmail: "",
            responsibilities: "",
            photo: "",
            isBlocked: false,
            blockedAt: "",
            autoProvisioned: false,
          };
      this.users = claimableAdminTarget
        ? this.users.map((u) => (u.id === created.id ? created : u))
        : [...this.users, created];
      this.#recordAudit(
        "Account Created",
        `${created.name} (${created.role.toUpperCase()})`,
        `${cleanCode} · ${created.email}`
      );
      this.#persistUsers();
      this.#notify();
      return {
        ok: true,
        account: {
          id: created.id,
          collegeCode: created.collegeCode,
          collegeName: created.collegeName,
          name: created.name,
          email: created.email,
          role: created.role,
          department: created.department,
          rollNo: created.rollNo,
        },
      };
    }

    resetUserPasswordByAdmin(userId, newPassword) {
      if (!this.getPermissions().isAdmin || !this.session?.collegeCode) {
        return { ok: false, error: "Only Admins can update portal passwords." };
      }
      const cleanPass = String(newPassword || "");
      if (cleanPass.length < 6) {
        return { ok: false, error: "New password must be at least 6 characters." };
      }
      const target = this.users.find(
        (u) =>
          u.id === String(userId) &&
          u.collegeCode === this.session.collegeCode
      );
      if (!target) {
        return { ok: false, error: "Account not found in your college." };
      }
      const salt = `${this.session.collegeCode.toLowerCase()}-${Date.now().toString(36)}`;
      const nextHash = hashPassword(cleanPass, salt);
      this.users = this.users.map((u) =>
        u.id === target.id
          ? { ...u, passwordHash: nextHash, portalPassword: cleanPass, autoProvisioned: false }
          : u
      );
      this.#recordAudit(
        "Password Updated",
        `${target.name} (${target.role.toUpperCase()})`,
        `${target.collegeCode} · ${target.email}`
      );
      this.#persistUsers();
      this.#notify();
      return {
        ok: true,
        user: { id: target.id, name: target.name, email: target.email, portalPassword: cleanPass },
      };
    }

    resetPasswordSelf({
      collegeCode,
      expectedRole = "",
      identifier,
      verifyName,
      newPassword,
    }) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      const cleanIdent = String(identifier || "").trim().toLowerCase();
      const normName = String(verifyName || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
      const rawPass = String(newPassword || "");

      if (!cleanCode || cleanCode.length < 2) {
        return { ok: false, error: "Please enter your College Code (e.g. NIT-2026)." };
      }
      if (!cleanIdent) {
        return { ok: false, error: "Please enter your registered Email, Roll No, or Employee ID." };
      }
      if (!normName || normName.length < 2) {
        return { ok: false, error: "Please enter your registered Full Name to verify identity." };
      }
      if (rawPass.length < 6) {
        return { ok: false, error: "New password must be at least 6 characters." };
      }

      const college = this.colleges.find((c) => c.code === cleanCode);
      if (!college) {
        return { ok: false, error: `No college registered under code "${cleanCode}".` };
      }

      const match = this.users.find(
        (u) =>
          u.collegeCode === cleanCode &&
          (u.email.toLowerCase() === cleanIdent ||
            (u.rollNo && u.rollNo.toLowerCase() === cleanIdent) ||
            (u.employeeId && u.employeeId.toLowerCase() === cleanIdent))
      );
      if (!match) {
        return {
          ok: false,
          error: `No registered portal account matches "${identifier}" in "${cleanCode}".`,
        };
      }

      if (
        expectedRole &&
        ["admin", "teacher", "student"].includes(expectedRole) &&
        match.role !== expectedRole
      ) {
        const label =
          match.role === "admin"
            ? "Admin"
            : match.role === "teacher"
              ? "Teacher"
              : "Student";
        return {
          ok: false,
          error: `This account belongs to the ${label} portal. Select ${label} above to reset its password.`,
        };
      }

      if (match.isBlocked) {
        return {
          ok: false,
          error:
            "This account has been blocked by the College Administrator. Password reset is disabled until unblocked.",
        };
      }

      const actualName = String(match.name || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
      const nameMatches = actualName === normName;
      const altStudentMatch =
        match.role === "student" &&
        ((match.rollNo && match.rollNo.toLowerCase() === normName) ||
          match.email.toLowerCase() === normName);
      if (!nameMatches && !altStudentMatch) {
        return {
          ok: false,
          error:
            "Full Name does not match the registered account record. Verify spelling or ask your Admin.",
        };
      }

      const salt = `${cleanCode.toLowerCase()}-${Date.now().toString(36)}`;
      const nextHash = hashPassword(rawPass, salt);
      this.users = this.users.map((u) =>
        u.id === match.id
          ? { ...u, passwordHash: nextHash, portalPassword: rawPass, autoProvisioned: false }
          : u
      );
      this.#persistUsers();
      if (this.session?.collegeCode === cleanCode) {
        this.#recordAudit(
          "Password Self-Reset",
          `${match.name} (${match.role.toUpperCase()})`,
          `${cleanCode} · ${match.email}`
        );
      }
      this.#notify();
      return {
        ok: true,
        account: {
          collegeCode: match.collegeCode,
          email: match.email,
          rollNo: match.rollNo || "",
          role: match.role,
          name: match.name,
        },
      };
    }

    changeOwnPassword({ currentPassword, newPassword }) {
      const role = this.session?.role || "guest";
      if (!["admin", "teacher", "student"].includes(role) || !this.session?.collegeCode) {
        return { ok: false, error: "Sign in to change your password." };
      }
      if (this.adminSupervisor) {
        return {
          ok: false,
          error: "Return to Admin Console to reset another user's password.",
        };
      }
      const curPass = String(currentPassword || "");
      const nextPass = String(newPassword || "");
      if (!curPass) {
        return { ok: false, error: "Please enter your current password." };
      }
      if (nextPass.length < 6) {
        return { ok: false, error: "New password must be at least 6 characters." };
      }

      const user = this.users.find(
        (u) => u.id === this.session.id && u.collegeCode === this.session.collegeCode
      );
      if (!user) {
        return { ok: false, error: "Registered account not found." };
      }
      if (user.isBlocked) {
        return { ok: false, error: "This account is blocked by the administrator." };
      }
      if (!verifyPassword(curPass, user.passwordHash)) {
        return { ok: false, error: "Current password is incorrect." };
      }

      const salt = `${user.collegeCode.toLowerCase()}-${Date.now().toString(36)}`;
      const nextHash = hashPassword(nextPass, salt);
      this.users = this.users.map((u) =>
        u.id === user.id ? { ...u, passwordHash: nextHash, portalPassword: nextPass } : u
      );
      this.#recordAudit(
        "Password Changed",
        `${user.name} (${user.role.toUpperCase()})`,
        `${user.collegeCode} · Self password reset`
      );
      this.#persistUsers();
      this.#notify();
      return { ok: true };
    }

    toggleBlockUserAccount(userId) {
      if (!this.getPermissions().isAdmin || !this.session?.collegeCode) {
        return { ok: false, error: "Only Admins can block or unblock accounts." };
      }
      const target = this.users.find(
        (u) => u.id === String(userId) && u.collegeCode === this.session.collegeCode
      );
      if (!target) {
        return { ok: false, error: "Account not found in your college." };
      }
      if (target.id === this.session.id) {
        return { ok: false, error: "You cannot block your own active Admin account." };
      }
      const nextBlocked = !target.isBlocked;
      const blockedAt = nextBlocked ? new Date().toISOString() : "";
      this.users = this.users.map((u) =>
        u.id === target.id ? { ...u, isBlocked: nextBlocked, blockedAt } : u
      );
      this.#recordAudit(
        nextBlocked ? "Account Blocked" : "Account Unblocked",
        `${target.name} (${target.role.toUpperCase()})`,
        `${target.collegeCode} · ${target.email}`
      );
      this.#persistUsers();
      this.#notify();
      return {
        ok: true,
        isBlocked: nextBlocked,
        user: { id: target.id, name: target.name, role: target.role, email: target.email },
      };
    }

    #ensureStudentAccountsForCollege(
      collegeCode = this.session?.collegeCode,
      studentsList = this.students,
      { collegeName = "", recordAudit = false } = {}
    ) {
      const cleanCode = normalizeCollegeCode(collegeCode);
      if (!cleanCode || !Array.isArray(studentsList) || studentsList.length === 0) return 0;

      const resolvedCollegeName =
        collegeName ||
        this.colleges.find((c) => c.code === cleanCode)?.name ||
        this.session?.collegeName ||
        cleanCode;

      const existingEmails = new Set();
      const existingRolls = new Set();
      this.users.forEach((u) => {
        if (u.collegeCode !== cleanCode) return;
        existingEmails.add(String(u.email || "").trim().toLowerCase());
        if (u.rollNo) existingRolls.add(String(u.rollNo || "").trim().toLowerCase());
      });

      const createdList = [];
      let seq = 0;
      studentsList.forEach((s) => {
        const cleanEmail = String(s?.email || "").trim();
        const cleanRoll = String(s?.rollNo || "").trim();
        const cleanName = String(s?.name || "").trim();
        if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) return;
        const emailKey = cleanEmail.toLowerCase();
        const rollKey = cleanRoll.toLowerCase();
        if (existingEmails.has(emailKey) || (rollKey && existingRolls.has(rollKey))) return;

        existingEmails.add(emailKey);
        if (rollKey) existingRolls.add(rollKey);

        const defaultPass =
          cleanRoll.length >= 6 ? cleanRoll : `${cleanRoll || "Student"}@2026`;
        const salt = `${cleanCode.toLowerCase()}-st-${Date.now().toString(36)}-${seq++}`;
        createdList.push({
          id: `usr-st-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 5)}`,
          collegeCode: cleanCode,
          collegeName: resolvedCollegeName,
          name: cleanName,
          email: cleanEmail,
          passwordHash: hashPassword(defaultPass, salt),
          portalPassword: defaultPass,
          role: "student",
          department: String(s.branch || "").trim(),
          rollNo: cleanRoll,
          phone: String(s.mobile || "").trim(),
          designation: "",
          qualification: "",
          specialization: "",
          officeHours: "",
          employeeId: "",
          officeLocation: "",
          supportEmail: "",
          responsibilities: "",
          photo: typeof s.photo === "string" ? s.photo : "",
          isBlocked: false,
          blockedAt: "",
          autoProvisioned: true,
        });
      });

      if (createdList.length > 0) {
        this.users = [...this.users, ...createdList];
        if (recordAudit && this.session?.collegeCode === cleanCode) {
          this.#recordAudit(
            "Student Accounts Synced",
            `${createdList.length} Student Login(s)`,
            `${cleanCode} · Auto-provisioned credentials`
          );
        }
        this.#persistUsers();
      }
      return createdList.length;
    }

    syncStudentPortalAccounts() {
      if (!this.getPermissions().isAdmin || !this.session?.collegeCode) {
        return { ok: false, error: "Only Admins can sync student accounts." };
      }
      const created = this.#ensureStudentAccountsForCollege(
        this.session.collegeCode,
        this.students,
        { recordAudit: true }
      );
      if (created > 0) this.#notify();
      return { ok: true, created };
    }

    deleteUserAccount(userId) {
      if (!this.getPermissions().isAdmin || !this.session?.collegeCode) return null;
      const target = this.users.find(
        (u) =>
          u.id === String(userId) &&
          u.collegeCode === this.session.collegeCode
      );
      if (!target || target.id === this.session?.id) return null;
      this.users = this.users.filter((u) => u.id !== target.id);
      this.#recordAudit(
        "Account Removed",
        `${target.name} (${target.role.toUpperCase()})`,
        target.email
      );
      this.#persistUsers();
      this.#notify();
      return target;
    }

    accessPortalAsUser(userId) {
      if (!this.getPermissions().canAccessUserPortals || !this.session?.collegeCode) {
        return { ok: false, error: "Only Admins can open Teacher or Student portals." };
      }
      const target = this.users.find(
        (u) =>
          u.id === String(userId) &&
          u.collegeCode === this.session.collegeCode
      );
      if (!target || target.role === "admin") {
        return { ok: false, error: "Select a Teacher or Student account in your college." };
      }
      if (target.isBlocked) {
        return {
          ok: false,
          error: "This user is currently blocked. Unblock them first to open their portal.",
        };
      }
      this.adminSupervisor = { ...this.session };
      this.session = {
        id: target.id,
        collegeCode: target.collegeCode,
        collegeName: this.adminSupervisor.collegeName || target.collegeName || target.collegeCode,
        role: target.role,
        name: target.name,
        email: target.email,
        department:
          target.role === "teacher"
            ? target.department || "Computer Science"
            : String(target.department || ""),
        rollNo: target.rollNo || "",
        phone: String(target.phone || ""),
        designation: String(target.designation || ""),
        qualification: String(target.qualification || ""),
        specialization: String(target.specialization || ""),
        officeHours: String(target.officeHours || ""),
        photo: typeof target.photo === "string" ? target.photo : "",
      };
      this.clearFilters({ includeSearch: true, notify: false });
      this.state.activeView = this.#defaultViewForRole(target.role);
      this.#recordAudit(
        "Portal Accessed",
        `${target.name} (${target.role.toUpperCase()})`,
        `Admin ${this.adminSupervisor.name} opened ${target.role} portal`
      );
      this.#persistSession();
      this.#notify();
      return { ok: true, session: { ...this.session } };
    }

    accessStudentPortalByStudentId(studentId) {
      if (!this.getPermissions().canAccessUserPortals || !this.session?.collegeCode) {
        return { ok: false, error: "Only Admins can open student portals." };
      }
      const student = this.getById(studentId);
      if (!student) {
        return { ok: false, error: "Student record not found." };
      }
      const linkedUser = this.users.find(
        (u) =>
          u.collegeCode === this.session.collegeCode &&
          u.role === "student" &&
          ((student.email && u.email.toLowerCase() === student.email.toLowerCase()) ||
            (student.rollNo && u.rollNo && u.rollNo.toLowerCase() === student.rollNo.toLowerCase()))
      );
      this.adminSupervisor = { ...this.session };
      this.session = {
        id: linkedUser ? linkedUser.id : `preview-st-${student.id}`,
        collegeCode: this.adminSupervisor.collegeCode,
        collegeName: this.adminSupervisor.collegeName,
        role: "student",
        name: student.name,
        email: student.email,
        department: student.branch || "",
        rollNo: student.rollNo || "",
        phone: student.mobile || "",
        photo: student.photo || "",
      };
      this.clearFilters({ includeSearch: true, notify: false });
      this.state.activeView = "student-portal";
      this.#recordAudit(
        "Portal Accessed",
        `${student.name} (STUDENT)`,
        `Admin ${this.adminSupervisor.name} opened student portal (${student.rollNo})`
      );
      this.#persistSession();
      this.#notify();
      return { ok: true, session: { ...this.session } };
    }

    exitAdminAccessView() {
      if (!this.adminSupervisor) return { ok: false };
      this.session = { ...this.adminSupervisor };
      this.adminSupervisor = null;
      this.clearFilters({ includeSearch: true, notify: false });
      this.state.activeView = "admin-panel";
      this.#persistSession();
      this.#notify();
      return { ok: true, session: { ...this.session } };
    }

    logout() {
      this.adminSupervisor = null;
      this.session = { ...GUEST_SESSION };
      this.#resetTenantMemory();
      this.clearFilters({ includeSearch: true, notify: false });
      this.state.activeView = "overview";
      this.#persistSession();
      this.#notify();
      return { ...this.session };
    }

    #loadStudents(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("students", collegeCode);
      if (!key) return [];
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.map((item, idx) => this.#normalizeStudent(item, idx + 1));
      } catch {
        return [];
      }
    }

    #persistStudents(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("students", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.students));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #loadAttendanceLog(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("attendance_log", collegeCode);
      if (!key) return {};
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            const cleaned = {};
            Object.entries(parsed).forEach(([dateKey, marks]) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && marks && typeof marks === "object") {
                cleaned[dateKey] = { ...marks };
              }
            });
            return cleaned;
          }
        }
        return {};
      } catch {
        return {};
      }
    }

    getAttendanceRegisterDates(limit = 7) {
      const dates = Object.keys(this.attendanceLog || {})
        .filter(
          (d) =>
            /^\d{4}-\d{2}-\d{2}$/.test(d) &&
            this.attendanceLog[d] &&
            Object.keys(this.attendanceLog[d]).length > 0
        )
        .sort((a, b) => a.localeCompare(b));
      if (limit > 0 && dates.length > limit) {
        return dates.slice(-limit);
      }
      return dates;
    }

    getStudentAttendanceHistory(studentId) {
      const numericId = Number(studentId);
      const student = this.getById(numericId);
      if (!student) return null;
      const dates = Object.keys(this.attendanceLog || {})
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && this.attendanceLog[d]?.[numericId])
        .sort((a, b) => b.localeCompare(a))
        .map((date) => ({
          date,
          status: this.attendanceLog[date][numericId],
        }));
      const totals = this.#getStudentLogTotals(numericId);
      return {
        student,
        dates,
        totals,
      };
    }

    #persistAttendanceLog(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("attendance_log", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.attendanceLog));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    #getStudentLogTotals(studentId) {
      let presentDays = 0;
      let strictPresentDays = 0;
      let lateDays = 0;
      let absentDays = 0;
      let excusedDays = 0;
      let totalMarkedDays = 0;
      Object.values(this.attendanceLog).forEach((marks) => {
        if (!marks) return;
        const m = marks[studentId];
        if (m === "Present") {
          presentDays += 1;
          strictPresentDays += 1;
          totalMarkedDays += 1;
        } else if (m === "Late") {
          lateDays += 1;
          presentDays += 1;
          totalMarkedDays += 1;
        } else if (m === "Absent") {
          absentDays += 1;
          totalMarkedDays += 1;
        } else if (m === "Excused") {
          excusedDays += 1;
        }
      });
      return {
        presentDays,
        strictPresentDays,
        lateDays,
        absentDays,
        excusedDays,
        totalMarkedDays,
      };
    }

    #recomputeAttendanceFromLog() {
      this.students = this.students.map((s) => {
        const totals = this.#getStudentLogTotals(s.id);
        const {
          presentDays,
          strictPresentDays,
          lateDays,
          absentDays,
          excusedDays,
          totalMarkedDays,
        } = totals;
        const baseHeld = Number.isFinite(s.baseClassesHeld) ? s.baseClassesHeld : (s.classesHeld || 50);
        const baseAtt = Number.isFinite(s.baseClassesAttended) ? s.baseClassesAttended : (s.classesAttended ?? Math.round(((s.attendance || 0) / 100) * baseHeld));
        const classesHeld = baseHeld + totalMarkedDays;
        const classesAttended = baseAtt + presentDays;
        const attendance =
          classesHeld > 0 ? Math.round((classesAttended / classesHeld) * 100) : 0;
        return {
          ...s,
          baseClassesHeld: baseHeld,
          baseClassesAttended: baseAtt,
          classesHeld,
          classesAttended,
          loggedPresentDays: presentDays,
          loggedStrictPresentDays: strictPresentDays,
          loggedLateDays: lateDays,
          loggedAbsentDays: absentDays,
          loggedExcusedDays: excusedDays,
          loggedTotalDays: totalMarkedDays,
          attendance,
        };
      });
    }

    #loadPrefs() {
      try {
        const savedTheme =
          localStorage.getItem(THEME_KEY) ||
          localStorage.getItem("edupulse_theme_v1");
        if (savedTheme === "light" || savedTheme === "dark") {
          this.state.theme = savedTheme;
        }
        const raw =
          localStorage.getItem(PREFS_KEY) ||
          localStorage.getItem("edupulse_prefs_v1");
        if (!raw) return;
        const prefs = JSON.parse(raw);
        if (prefs.viewMode === "table" || prefs.viewMode === "cards") {
          this.state.viewMode = prefs.viewMode;
        }
        if (typeof prefs.sidebarCollapsed === "boolean") {
          this.state.sidebarCollapsed = prefs.sidebarCollapsed;
        }
      } catch {
        // Fallback to defaults
      }
    }

    #applyTheme(theme) {
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.setAttribute("data-theme", theme);
      }
    }

    #persistPrefs() {
      try {
        localStorage.setItem(
          PREFS_KEY,
          JSON.stringify({
            viewMode: this.state.viewMode,
            sidebarCollapsed: this.state.sidebarCollapsed,
          })
        );
      } catch {
        // Ignore storage quota errors silently
      }
    }

    getById(id) {
      return this.students.find((s) => s.id === Number(id)) || null;
    }

    #matchesSearch(student, query) {
      if (!query) return true;
      const matchesId =
        String(student.id) === query || `#${student.id}` === query;
      const matchesAdm = String(student.admissionNo || "")
        .toLowerCase()
        .includes(query);
      const matchesRoll = student.rollNo.toLowerCase().includes(query);
      const matchesName = student.name.toLowerCase().includes(query);
      const matchesEmail = student.email.toLowerCase().includes(query);
      const matchesMobile = student.mobile.toLowerCase().includes(query);
      const matchesGuardian = String(student.guardianName || "")
        .toLowerCase()
        .includes(query);
      return (
        matchesId ||
        matchesAdm ||
        matchesRoll ||
        matchesName ||
        matchesEmail ||
        matchesMobile ||
        matchesGuardian
      );
    }

    getFilteredStudents() {
      const { search, branch, course, status, batch, sort } =
        this.state.filters;
      const perms = this.getPermissions();
      const teacherDept =
        perms.isTeacher && perms.department && perms.department !== "All"
          ? perms.department
          : "";
      const query = search.trim().toLowerCase();
      const batchQuery = batch.trim().toLowerCase();

      const filtered = this.students.filter((student) => {
        if (teacherDept && student.branch !== teacherDept) return false;
        if (branch && student.branch !== branch) return false;
        if (course && student.course !== course) return false;
        if (status) {
          if (student.status !== status) return false;
        } else if (student.status === "Archived") {
          return false;
        }
        if (batchQuery && !student.batch.toLowerCase().includes(batchQuery)) {
          return false;
        }
        return this.#matchesSearch(student, query);
      });

      const sorted = [...filtered];
      sorted.sort((a, b) => {
        switch (sort) {
          case "name-asc":
            return a.name.localeCompare(b.name);
          case "name-desc":
            return b.name.localeCompare(a.name);
          case "cgpa-desc":
            return b.cgpa - a.cgpa || a.id - b.id;
          case "cgpa-asc":
            return a.cgpa - b.cgpa || a.id - b.id;
          case "attendance-desc":
            return b.attendance - a.attendance || a.id - b.id;
          case "attendance-asc":
            return a.attendance - b.attendance || a.id - b.id;
          case "batch-desc":
            return b.batch.localeCompare(a.batch) || a.id - b.id;
          case "batch-asc":
            return a.batch.localeCompare(b.batch) || a.id - b.id;
          case "id-asc":
          default:
            return a.id - b.id;
        }
      });

      return sorted;
    }

    getAttendanceStudents() {
      const { branch, batch } = this.state.attendanceFilters;
      const perms = this.getPermissions();
      const teacherDept =
        perms.isTeacher && perms.department && perms.department !== "All"
          ? perms.department
          : "";
      const query = this.state.filters.search.trim().toLowerCase();
      const batchQuery = batch.trim().toLowerCase();

      return this.students.filter((s) => {
        if (s.status === "Graduated" || s.status === "Archived") return false;
        if (teacherDept && s.branch !== teacherDept) return false;
        if (branch && s.branch !== branch) return false;
        if (batchQuery && !s.batch.toLowerCase().includes(batchQuery)) {
          return false;
        }
        return this.#matchesSearch(s, query);
      });
    }

    getFeeStudents() {
      const { branch, feeStatus, semester } = this.state.feeFilters;
      const query = this.state.filters.search.trim().toLowerCase();

      return this.students.filter((s) => {
        if (s.status === "Archived") return false;
        if (branch && s.branch !== branch) return false;
        if (feeStatus && s.feeStatus !== feeStatus) return false;
        if (semester && s.semester !== semester) return false;
        return this.#matchesSearch(s, query);
      });
    }

    getFilteredAuditLog() {
      const { search, action } = this.state.auditFilters || {
        search: "",
        action: "",
      };
      const q = String(search || "").trim().toLowerCase();
      return this.auditLog.filter((entry) => {
        if (action && entry.action !== action) return false;
        if (!q) return true;
        return (
          entry.actorName.toLowerCase().includes(q) ||
          entry.action.toLowerCase().includes(q) ||
          entry.target.toLowerCase().includes(q) ||
          entry.details.toLowerCase().includes(q)
        );
      });
    }

    checkDuplicates(payload, excludeId = null) {
      const adm = String(payload.admissionNo || "").trim().toLowerCase();
      const roll = String(payload.rollNo || "").trim().toLowerCase();
      const email = String(payload.email || "").trim().toLowerCase();
      const skipId = excludeId !== null ? Number(excludeId) : null;

      for (const s of this.students) {
        if (skipId !== null && s.id === skipId) continue;
        if (adm && String(s.admissionNo || "").trim().toLowerCase() === adm) {
          return {
            ok: false,
            field: "admissionNo",
            error: `Admission No "${payload.admissionNo}" is already assigned to ${s.name}.`,
          };
        }
        if (roll && s.rollNo.trim().toLowerCase() === roll) {
          return {
            ok: false,
            field: "rollNo",
            error: `Roll No "${payload.rollNo}" is already assigned to ${s.name}.`,
          };
        }
        if (email && s.email.trim().toLowerCase() === email) {
          return {
            ok: false,
            field: "email",
            error: `Email "${payload.email}" is already registered to ${s.name}.`,
          };
        }
      }
      return { ok: true };
    }

    addStudent(payload) {
      this.lastError = "";
      if (!this.getPermissions().canAddStudent) {
        this.lastError = "Only Admins can enroll new students.";
        return null;
      }
      const nextId =
        this.students.reduce((max, s) => Math.max(max, s.id), 0) + 1;
      const admNo =
        String(payload.admissionNo || "").trim() ||
        CampusCore.Data.generateAdmissionNo(this.students);
      const dupCheck = this.checkDuplicates({ ...payload, admissionNo: admNo }, null);
      if (!dupCheck.ok) {
        this.lastError = dupCheck.error;
        return null;
      }

      const att = Math.min(100, Math.max(0, Math.round(Number(payload.attendance) || 0)));
      const baseAtt = Math.round((att / 100) * 50);
      const created = this.#normalizeStudent(
        {
          ...payload,
          totalFee:
            Number(payload.totalFee) > 0
              ? Number(payload.totalFee)
              : this.settings.defaultTotalFee,
          admissionNo: admNo,
          id: nextId,
          classesHeld: 50,
          classesAttended: baseAtt,
          baseClassesHeld: 50,
          baseClassesAttended: baseAtt,
        },
        nextId
      );
      this.students = [...this.students, created];
      if (this.session?.collegeCode) {
        this.#ensureStudentAccountsForCollege(this.session.collegeCode, [created]);
      }
      this.#recordAudit(
        "Student Enrolled",
        `${created.name} (${created.rollNo})`,
        `${created.branch} · ${created.admissionNo}`
      );
      this.#persistStudents();
      this.#notify();
      return created;
    }

    updateSelfProfile(payload = {}) {
      const role = this.session?.role || "guest";
      if (role !== "admin" && role !== "teacher" && role !== "student") {
        return { ok: false, error: "Sign in to update your profile." };
      }

      if (role === "admin" || role === "teacher") {
        const cleanName = String(payload.name ?? this.session.name ?? "").trim();
        const cleanPhone = String(payload.phone ?? "").trim();
        const cleanDesig = String(payload.designation ?? "").trim();
        const cleanQual = String(payload.qualification ?? "").trim();
        const cleanSpec = String(payload.specialization ?? "").trim();
        const cleanOffice = String(payload.officeHours ?? "").trim();
        const cleanEmpId = String(payload.employeeId ?? this.session.employeeId ?? "").trim();
        const cleanOfficeLoc = String(payload.officeLocation ?? this.session.officeLocation ?? "").trim();
        const cleanSupportEmail = String(payload.supportEmail ?? this.session.supportEmail ?? "").trim();
        const cleanResp = String(payload.responsibilities ?? this.session.responsibilities ?? "").trim();
        const nextPhoto =
          payload.photo !== undefined
            ? String(payload.photo || "")
            : String(this.session.photo || "");

        if (cleanName.length < 2) {
          return { ok: false, error: "Full name must be at least 2 characters." };
        }
        const digitsOnly = cleanPhone.replace(/\D/g, "");
        if (cleanPhone && digitsOnly.length !== 10) {
          return { ok: false, error: "Please enter a valid 10-digit phone number (or leave blank)." };
        }
        if (cleanSupportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanSupportEmail)) {
          return { ok: false, error: "Please enter a valid official desk email (or leave blank)." };
        }

        let updatedUser = null;
        this.users = this.users.map((u) => {
          if (
            u.id === this.session.id &&
            u.collegeCode === this.session.collegeCode
          ) {
            updatedUser = {
              ...u,
              name: cleanName,
              phone: digitsOnly,
              designation: cleanDesig,
              qualification: cleanQual,
              specialization: cleanSpec,
              officeHours: cleanOffice,
              employeeId: cleanEmpId,
              officeLocation: cleanOfficeLoc,
              supportEmail: cleanSupportEmail,
              responsibilities: cleanResp,
              photo: nextPhoto,
            };
            return updatedUser;
          }
          return u;
        });

        this.session = {
          ...this.session,
          name: cleanName,
          phone: digitsOnly,
          designation: cleanDesig,
          qualification: cleanQual,
          specialization: cleanSpec,
          officeHours: cleanOffice,
          employeeId: cleanEmpId,
          officeLocation: cleanOfficeLoc,
          supportEmail: cleanSupportEmail,
          responsibilities: cleanResp,
          photo: nextPhoto,
        };

        this.#recordAudit(
          "Self Profile Updated",
          `${cleanName} (${role === "admin" ? "Admin" : "Teacher"})`,
          `${role === "admin" ? "Administrator" : this.session.department || "Faculty"} profile details updated`
        );
        if (updatedUser) this.#persistUsers();
        this.#persistSession();
        this.#notify();
        return { ok: true, profile: { ...this.session } };
      }

      // Student self-profile update (personal/contact/guardian fields only)
      const linked = this.getLinkedStudent();
      if (!linked) {
        return {
          ok: false,
          error:
            "Your student record is not linked yet. Ask the Admin Office to enroll your Roll No / Email first.",
        };
      }

      const cleanEmail = String(payload.email ?? linked.email ?? "").trim();
      const rawMobile = String(payload.mobile ?? "").trim();
      const cleanMobile = rawMobile ? rawMobile.replace(/\D/g, "") : "";
      const rawGPhone = String(payload.guardianPhone ?? "").trim();
      const cleanGPhone = rawGPhone ? rawGPhone.replace(/\D/g, "") : "";
      const cleanDob = String(payload.dob ?? "").trim();
      const cleanGender = CampusCore.Data.GENDERS.includes(payload.gender)
        ? payload.gender
        : linked.gender || "Prefer not to say";
      const cleanBlood =
        payload.bloodGroup === "" ||
        CampusCore.Data.BLOOD_GROUPS.includes(payload.bloodGroup)
          ? String(payload.bloodGroup || "")
          : linked.bloodGroup || "";
      const cleanAddress = String(payload.address ?? "").trim();
      const cleanGName = String(payload.guardianName ?? "").trim();
      const cleanGRel = CampusCore.Data.GUARDIAN_RELATIONS.includes(
        payload.guardianRelation
      )
        ? payload.guardianRelation
        : linked.guardianRelation || "Guardian";
      const nextPhoto =
        payload.photo !== undefined
          ? String(payload.photo || "")
          : String(linked.photo || "");

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (cleanMobile && !/^\d{10}$/.test(cleanMobile)) {
        return { ok: false, error: "Student mobile number must be 10 digits." };
      }
      if (cleanGPhone && !/^\d{10}$/.test(cleanGPhone)) {
        return { ok: false, error: "Guardian phone number must be 10 digits." };
      }

      const emailConflictStudent = this.students.find(
        (s) =>
          s.id !== linked.id &&
          String(s.email || "").trim().toLowerCase() === cleanEmail.toLowerCase()
      );
      if (emailConflictStudent) {
        return {
          ok: false,
          error: `Email "${cleanEmail}" is already assigned to ${emailConflictStudent.name}.`,
        };
      }
      const emailConflictUser = this.users.find(
        (u) =>
          u.collegeCode === this.session.collegeCode &&
          u.id !== this.session.id &&
          u.email.toLowerCase() === cleanEmail.toLowerCase()
      );
      if (emailConflictUser) {
        return {
          ok: false,
          error: `Email "${cleanEmail}" is already used by another portal account.`,
        };
      }

      let updatedStudent = null;
      this.students = this.students.map((s) => {
        if (s.id !== linked.id) return s;
        updatedStudent = this.#normalizeStudent(
          {
            ...s,
            email: cleanEmail,
            mobile: cleanMobile || s.mobile,
            dob: cleanDob,
            gender: cleanGender,
            bloodGroup: cleanBlood,
            address: cleanAddress,
            guardianName: cleanGName,
            guardianRelation: cleanGRel,
            guardianPhone: cleanGPhone,
            photo: nextPhoto,
          },
          s.id
        );
        return updatedStudent;
      });

      if (updatedStudent) {
        let userUpdated = false;
        this.users = this.users.map((u) => {
          if (
            u.id === this.session.id &&
            u.collegeCode === this.session.collegeCode
          ) {
            userUpdated = true;
            return { ...u, email: cleanEmail, phone: cleanMobile || u.phone || "" };
          }
          return u;
        });
        this.session = {
          ...this.session,
          email: cleanEmail,
          phone: cleanMobile || this.session.phone || "",
        };
        this.#recordAudit(
          "Self Profile Updated",
          `${updatedStudent.name} (${updatedStudent.rollNo})`,
          "Student updated personal & guardian details"
        );
        if (userUpdated) this.#persistUsers();
        this.#persistSession();
        this.#persistStudents();
        this.#notify();
      }
      return { ok: true, student: updatedStudent };
    }

    updateStudent(id, payload, { skipAudit = false } = {}) {
      this.lastError = "";
      const numericId = Number(id);
      const existingTarget = this.getById(numericId);
      if (!existingTarget || !this.canEditStudentRecord(existingTarget)) {
        this.lastError = "Permission denied for this update.";
        return null;
      }
      const role = this.session?.role || "guest";
      // Teachers can only update academic metrics (CGPA & attendance)
      const effectivePayload =
        role === "teacher"
          ? {
              ...(payload.cgpa !== undefined ? { cgpa: payload.cgpa } : {}),
              ...(payload.attendance !== undefined
                ? { attendance: payload.attendance }
                : {}),
            }
          : payload;

      if (role === "admin") {
        const dupCheck = this.checkDuplicates(
          { ...existingTarget, ...effectivePayload },
          numericId
        );
        if (!dupCheck.ok) {
          this.lastError = dupCheck.error;
          return null;
        }
      }

      let updatedRecord = null;
      this.students = this.students.map((student) => {
        if (student.id !== numericId) return student;
        const nextAtt = Number(effectivePayload.attendance);
        const attendanceChanged =
          Number.isFinite(nextAtt) &&
          Math.round(nextAtt) !== student.attendance;
        const { presentDays, totalMarkedDays } = this.#getStudentLogTotals(numericId);
        let baseHeld = Number.isFinite(student.baseClassesHeld)
          ? student.baseClassesHeld
          : student.classesHeld || 50;
        let baseAttended = Number.isFinite(student.baseClassesAttended)
          ? student.baseClassesAttended
          : student.classesAttended;

        if (attendanceChanged) {
          const targetTotalHeld = Math.max(50, student.classesHeld || 50);
          const targetTotalAtt = Math.round(
            (Math.min(100, Math.max(0, nextAtt)) / 100) * targetTotalHeld
          );
          baseHeld = Math.max(0, targetTotalHeld - totalMarkedDays);
          baseAttended = Math.min(
            baseHeld,
            Math.max(0, targetTotalAtt - presentDays)
          );
        }

        const totalHeld = baseHeld + totalMarkedDays;
        const totalAtt = baseAttended + presentDays;

        const nextStatus = effectivePayload.status || student.status;
        const feeChangedOnlyByDropdown =
          effectivePayload.paidAmount === undefined &&
          effectivePayload.feeStatus &&
          effectivePayload.feeStatus !== student.feeStatus;
        let nextPaidAmount =
          effectivePayload.paidAmount !== undefined
            ? Number(effectivePayload.paidAmount)
            : student.paidAmount;
        if (feeChangedOnlyByDropdown) {
          const totalFeeTarget = Number(effectivePayload.totalFee) || student.totalFee || 85000;
          if (effectivePayload.feeStatus === "Paid") nextPaidAmount = totalFeeTarget;
          else if (effectivePayload.feeStatus === "Pending") nextPaidAmount = 0;
          else nextPaidAmount = Math.round(totalFeeTarget * 0.5);
        }

        updatedRecord = this.#normalizeStudent(
          {
            ...student,
            ...effectivePayload,
            paidAmount: nextPaidAmount,
            id: numericId,
            previousStatus:
              nextStatus !== "Archived"
                ? nextStatus
                : student.previousStatus || "Active",
            baseClassesHeld: baseHeld,
            baseClassesAttended: baseAttended,
            classesHeld: totalHeld,
            classesAttended: totalAtt,
          },
          numericId
        );
        return updatedRecord;
      });
      if (updatedRecord) {
        if (!skipAudit) {
          this.#recordAudit(
            "Record Updated",
            `${updatedRecord.name} (${updatedRecord.rollNo})`,
            role === "teacher"
              ? `CGPA ${updatedRecord.cgpa.toFixed(2)} · Att ${updatedRecord.attendance}%`
              : `${updatedRecord.branch} · ${updatedRecord.admissionNo}`
          );
        }
        this.#persistStudents();
        this.#notify();
      }
      return updatedRecord;
    }

    setAttendanceDate(dateStr) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return;
      this.state.attendanceFilters = {
        ...this.state.attendanceFilters,
        date: dateStr,
      };
      this.#notify();
    }

    needsAttendanceCorrectionReason(studentId, nextMark, dateStr = null) {
      const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))
        ? dateStr
        : this.state.attendanceFilters.date || getTodayIso();
      if (targetDate >= getTodayIso()) return false;
      const prevMark = this.attendanceLog[targetDate]?.[Number(studentId)];
      return Boolean(prevMark && prevMark !== nextMark);
    }

    markDailyAttendance(studentId, mark, dateStr = null, correctionReason = "") {
      this.lastError = "";
      if (!CampusCore.Data.ATTENDANCE_STATUSES.includes(mark)) return null;
      const numericId = Number(studentId);
      const target = this.getById(numericId);
      if (!target || !this.canMarkStudentAttendance(target)) {
        this.lastError = "Permission denied for attendance update.";
        return null;
      }

      const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))
        ? dateStr
        : this.state.attendanceFilters.date || getTodayIso();

      const dateMarks = { ...(this.attendanceLog[targetDate] || {}) };
      const prevMark = dateMarks[numericId];
      if (prevMark === mark) return target;

      const isPastEdit = targetDate < getTodayIso() && Boolean(prevMark);
      const cleanReason = String(correctionReason || "").trim();
      if (isPastEdit && !cleanReason) {
        this.lastError = "Please enter a brief Correction Reason when editing past-date attendance.";
        return null;
      }

      dateMarks[numericId] = mark;
      this.attendanceLog = {
        ...this.attendanceLog,
        [targetDate]: dateMarks,
      };

      this.#recomputeAttendanceFromLog();
      const updatedTarget = this.getById(numericId);
      this.#recordAudit(
        "Attendance Saved",
        `${updatedTarget.name} (${updatedTarget.rollNo})`,
        isPastEdit
          ? `Corrected on ${targetDate}: ${prevMark} → ${mark} (Reason: ${cleanReason})`
          : `Marked ${mark} on ${targetDate}`
      );
      this.#persistAttendanceLog();
      this.#persistStudents();
      this.#notify();
      return updatedTarget;
    }

    markAllDailyAttendance(studentIds, mark = "Present", dateStr = null) {
      if (!Array.isArray(studentIds) || studentIds.length === 0) return 0;
      if (!CampusCore.Data.ATTENDANCE_STATUSES.includes(mark)) return 0;

      const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))
        ? dateStr
        : this.state.attendanceFilters.date || getTodayIso();

      const dateMarks = { ...(this.attendanceLog[targetDate] || {}) };
      const idSet = new Set(studentIds.map((id) => Number(id)));
      let changedCount = 0;

      this.students.forEach((s) => {
        if (!idSet.has(s.id)) return;
        if (!this.canMarkStudentAttendance(s)) return;
        if (dateMarks[s.id] === mark) return;
        dateMarks[s.id] = mark;
        changedCount += 1;
      });

      if (changedCount > 0) {
        this.attendanceLog = {
          ...this.attendanceLog,
          [targetDate]: dateMarks,
        };
        this.#recomputeAttendanceFromLog();
        this.#recordAudit(
          "Attendance Saved",
          `${changedCount} Student(s)`,
          `Bulk marked ${mark} on ${targetDate}`
        );
        this.#persistAttendanceLog();
        this.#persistStudents();
        this.#notify();
      }
      return changedCount;
    }

    addBranch({ name, code, accent }) {
      if (!this.getPermissions().canAddBranch) {
        return { ok: false, error: "Only Admins can add new branches." };
      }
      const cleanName = String(name || "").trim();
      const cleanCode = String(code || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

      if (cleanName.length < 2) {
        return { ok: false, error: "Branch name must be at least 2 characters." };
      }
      if (cleanCode.length < 2 || cleanCode.length > 5) {
        return { ok: false, error: "Short code must be 2–5 letters or digits (e.g. AI, DS)." };
      }
      if (
        this.branches.some(
          (b) => b.name.toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        return { ok: false, error: `Branch "${cleanName}" already exists.` };
      }
      if (
        this.branches.some(
          (b) => b.code.toLowerCase() === cleanCode.toLowerCase()
        )
      ) {
        return { ok: false, error: `Short code "${cleanCode}" is already used.` };
      }

      const preset = CampusCore.Data.getColorPreset(accent);
      const newBranch = {
        name: cleanName,
        shortName:
          cleanName.length > 14 ? `${cleanName.slice(0, 12)}…` : cleanName,
        code: cleanCode,
        color: preset.hex,
        hex: preset.hex,
        pillClass: preset.pillClass,
        gradient: preset.gradient,
        custom: true,
      };

      this.branches = [...this.branches, newBranch];
      CampusCore.Data.setBranches(this.branches);
      this.#recordAudit(
        "Branch Added",
        `${newBranch.name} (${newBranch.code})`,
        `Custom department registered`
      );
      this.#persistBranches();
      this.#notify();
      return { ok: true, branch: newBranch };
    }

    removeBranch(branchName) {
      if (!this.getPermissions().canRemoveBranch) {
        return { ok: false, error: "Only Admins can remove branches." };
      }
      const cleanName = String(branchName || "").trim();
      const target = this.branches.find(
        (b) => b.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (!target) {
        return { ok: false, error: "Branch not found." };
      }
      if (this.branches.length <= 1) {
        return { ok: false, error: "At least one department branch must remain." };
      }

      this.branches = this.branches.filter((b) => b.name !== target.name);
      CampusCore.Data.setBranches(this.branches);

      let affectedCount = 0;
      this.students = this.students.map((s) => {
        if (s.branch !== target.name) return s;
        affectedCount += 1;
        return { ...s, branch: "Unassigned" };
      });

      if (this.state.filters.branch === target.name) {
        this.state.filters = { ...this.state.filters, branch: "" };
      }
      if (this.state.attendanceFilters.branch === target.name) {
        this.state.attendanceFilters = { ...this.state.attendanceFilters, branch: "" };
      }
      if (this.state.feeFilters.branch === target.name) {
        this.state.feeFilters = { ...this.state.feeFilters, branch: "" };
      }

      this.#recordAudit(
        "Branch Removed",
        `${target.name} (${target.code})`,
        affectedCount > 0
          ? `Removed branch · ${affectedCount} student(s) moved to Unassigned`
          : `Removed empty branch`
      );
      this.#persistBranches();
      this.#persistStudents();
      this.#notify();
      return { ok: true, branch: target, affectedCount };
    }

    markBatchGraduated(batchName) {
      if (!this.getPermissions().canManageBatches) return [];
      const cleanBatch = String(batchName || "").trim();
      if (!cleanBatch) return [];
      const changed = [];
      this.students = this.students.map((s) => {
        if (s.batch !== cleanBatch || s.status === "Archived" || s.status === "Graduated") {
          return s;
        }
        const next = {
          ...s,
          previousStatus: s.status,
          status: "Graduated",
        };
        changed.push(next);
        return next;
      });
      if (changed.length > 0) {
        this.#recordAudit(
          "Batch Graduated",
          `Batch ${cleanBatch}`,
          `Marked ${changed.length} student(s) as Graduated`
        );
        this.#persistStudents();
        this.#notify();
      }
      return changed;
    }

    archiveBatch(batchName) {
      if (!this.getPermissions().canManageBatches) return [];
      const cleanBatch = String(batchName || "").trim();
      if (!cleanBatch) return [];
      const archivedAt = new Date().toISOString();
      const archivedBy = this.session?.name || "Admin";
      const changed = [];
      this.students = this.students.map((s) => {
        if (s.batch !== cleanBatch || s.status === "Archived") return s;
        const next = {
          ...s,
          previousStatus: s.status !== "Archived" ? s.status : "Active",
          status: "Archived",
          archivedAt,
          archivedBy,
        };
        changed.push(next);
        this.selectedIds.delete(s.id);
        return next;
      });
      if (changed.length > 0) {
        this.#recordAudit(
          "Batch Archived",
          `Batch ${cleanBatch}`,
          `Archived ${changed.length} student(s)`
        );
        this.#persistStudents();
        this.#notify();
      }
      return changed;
    }

    deleteBatchPermanently(batchName) {
      if (!this.getPermissions().canManageBatches) return [];
      const cleanBatch = String(batchName || "").trim();
      if (!cleanBatch) return [];
      const removed = this.students.filter((s) => s.batch === cleanBatch);
      if (removed.length === 0) return [];
      const removedIds = new Set(removed.map((s) => s.id));
      this.students = this.students.filter((s) => !removedIds.has(s.id));
      removedIds.forEach((id) => this.selectedIds.delete(id));
      Object.keys(this.attendanceLog || {}).forEach((dateKey) => {
        const marks = this.attendanceLog[dateKey];
        if (!marks) return;
        removedIds.forEach((id) => {
          delete marks[id];
        });
      });
      this.#recordAudit(
        "Batch Deleted",
        `Batch ${cleanBatch}`,
        `Permanently deleted ${removed.length} student(s) in batch`
      );
      this.#persistAttendanceLog();
      this.#persistStudents();
      this.#notify();
      return removed;
    }

    #generateReceiptNo() {
      const year = String(new Date().getFullYear());
      let maxSeq = 106;
      this.students.forEach((s) => {
        const match = String(s.lastReceiptNo || "").match(/(\d+)\s*$/);
        if (match) {
          maxSeq = Math.max(maxSeq, Number(match[1]) || 0);
        }
      });
      return `REC-${year}-${maxSeq + 1}`;
    }

    recordFeePayment(studentId, { amount, paymentMode = "UPI", note = "" }) {
      if (!this.getPermissions().canEditFees) {
        return { ok: false, error: "Only Admins can record fee payments." };
      }
      const student = this.getById(studentId);
      if (!student) {
        return { ok: false, error: "Student record not found." };
      }
      const payAmt = Math.round(Number(amount));
      if (!Number.isFinite(payAmt) || payAmt <= 0) {
        return { ok: false, error: "Enter a valid payment amount greater than 0." };
      }
      if (student.balanceDue <= 0) {
        return { ok: false, error: "All semester fees are already paid." };
      }
      if (payAmt > student.balanceDue) {
        return {
          ok: false,
          error: `Amount exceeds balance due of ₹${student.balanceDue.toLocaleString("en-IN")}.`,
        };
      }

      const validMode = CampusCore.Data.PAYMENT_MODES.includes(paymentMode)
        ? paymentMode
        : "UPI";
      const nextPaid = Math.min(student.totalFee, student.paidAmount + payAmt);
      const nextBalance = Math.max(0, student.totalFee - nextPaid);
      const nextStatus =
        nextBalance === 0 ? "Paid" : nextPaid > 0 ? "Partial" : "Pending";
      const receiptNo = this.#generateReceiptNo();
      const paymentDate = getTodayIso();
      const cleanNote = String(note || "").trim();

      const updated = this.updateStudent(
        student.id,
        {
          paidAmount: nextPaid,
          balanceDue: nextBalance,
          feeStatus: nextStatus,
          lastReceiptNo: receiptNo,
          paymentMode: validMode,
          lastPaymentDate: paymentDate,
          lastPaymentAmount: payAmt,
          lastPaymentNote: cleanNote,
        },
        { skipAudit: true }
      );

      if (!updated) {
        return { ok: false, error: "Could not save payment record." };
      }

      this.#recordAudit(
        "Fee Payment Recorded",
        `${updated.name} (${updated.rollNo})`,
        `₹${payAmt.toLocaleString("en-IN")} via ${validMode} · ${receiptNo} (${nextStatus})${cleanNote ? ` · ${cleanNote}` : ""}`
      );
      this.#notify();
      return { ok: true, student: updated, receiptNo };
    }

    markFeeStatus(studentId, feeStatus) {
      if (!this.getPermissions().canEditFees) return null;
      if (!CampusCore.Data.FEE_STATUSES.includes(feeStatus)) return null;
      const target = this.getById(studentId);
      if (!target) return null;
      const total = target.totalFee || 85000;
      const nextPaid =
        feeStatus === "Paid"
          ? total
          : feeStatus === "Partial"
            ? Math.round(total * 0.5)
            : 0;
      const receiptNo =
        nextPaid > 0
          ? target.lastReceiptNo || this.#generateReceiptNo()
          : "";
      const updated = this.updateStudent(
        studentId,
        {
          feeStatus,
          paidAmount: nextPaid,
          balanceDue: Math.max(0, total - nextPaid),
          lastReceiptNo: receiptNo,
          paymentMode: nextPaid > 0 ? target.paymentMode || "UPI" : "",
          lastPaymentDate: nextPaid > 0 ? target.lastPaymentDate || getTodayIso() : "",
          lastPaymentAmount: nextPaid > 0 ? nextPaid : 0,
        },
        { skipAudit: true }
      );
      if (updated) {
        this.#recordAudit(
          "Fee Payment Recorded",
          `${updated.name} (${updated.rollNo})`,
          `Fee status set to ${feeStatus} (${updated.semester})`
        );
        this.#notify();
      }
      return updated;
    }

    archiveStudent(id) {
      if (!this.getPermissions().canArchiveStudent) return null;
      const numericId = Number(id);
      const target = this.getById(numericId);
      if (!target || target.status === "Archived") return null;

      const archivedAt = new Date().toISOString();
      const archivedBy = this.session?.name || "Admin";
      let updated = null;
      this.students = this.students.map((s) => {
        if (s.id !== numericId) return s;
        updated = {
          ...s,
          previousStatus: s.status !== "Archived" ? s.status : "Active",
          status: "Archived",
          archivedAt,
          archivedBy,
        };
        return updated;
      });
      if (updated) {
        this.selectedIds.delete(numericId);
        this.#recordAudit(
          "Student Archived",
          `${updated.name} (${updated.rollNo})`,
          `Moved to Archived by ${archivedBy}`
        );
        this.#persistStudents();
        this.#notify();
      }
      return updated;
    }

    restoreArchivedStudent(id) {
      const numericId = Number(id);
      const target = this.getById(numericId);
      if (!target || !this.canRestoreStudent(target)) return null;

      let restored = null;
      this.students = this.students.map((s) => {
        if (s.id !== numericId) return s;
        restored = {
          ...s,
          status: s.previousStatus || "Active",
          archivedAt: null,
          archivedBy: null,
        };
        return restored;
      });
      if (restored) {
        this.selectedIds.delete(numericId);
        this.#recordAudit(
          "Student Restored",
          `${restored.name} (${restored.rollNo})`,
          `Restored to ${restored.status}`
        );
        this.#persistStudents();
        this.#notify();
      }
      return restored;
    }

    bulkArchiveStudents(ids) {
      if (!this.getPermissions().canArchiveStudent) return [];
      const idSet = new Set(ids.map((n) => Number(n)));
      const archivedAt = new Date().toISOString();
      const archivedBy = this.session?.name || "Admin";
      const archivedList = [];

      this.students = this.students.map((s) => {
        if (!idSet.has(s.id) || s.status === "Archived") return s;
        const next = {
          ...s,
          previousStatus: s.status !== "Archived" ? s.status : "Active",
          status: "Archived",
          archivedAt,
          archivedBy,
        };
        archivedList.push(next);
        this.selectedIds.delete(s.id);
        return next;
      });

      if (archivedList.length > 0) {
        this.#recordAudit(
          "Student Archived",
          `${archivedList.length} Student(s)`,
          `Bulk archived by ${archivedBy}`
        );
        this.#persistStudents();
        this.#notify();
      }
      return archivedList;
    }

    bulkRestoreArchivedStudents(ids) {
      if (!this.getPermissions().isStaff) return [];
      const idSet = new Set(ids.map((n) => Number(n)));
      const restoredList = [];

      this.students = this.students.map((s) => {
        if (!idSet.has(s.id) || !this.canRestoreStudent(s)) return s;
        const next = {
          ...s,
          status: s.previousStatus || "Active",
          archivedAt: null,
          archivedBy: null,
        };
        restoredList.push(next);
        this.selectedIds.delete(s.id);
        return next;
      });

      if (restoredList.length > 0) {
        this.#recordAudit(
          "Student Restored",
          `${restoredList.length} Student(s)`,
          `Bulk restored from Archived`
        );
        this.#persistStudents();
        this.#notify();
      }
      return restoredList;
    }

    permanentDeleteStudent(id) {
      if (!this.getPermissions().canDeleteStudent) return null;
      const numericId = Number(id);
      const target = this.getById(numericId);
      if (!target || target.status !== "Archived") return null;
      this.students = this.students.filter((s) => s.id !== numericId);
      this.selectedIds.delete(numericId);
      this.#recordAudit(
        "Student Permanently Deleted",
        `${target.name} (${target.rollNo})`,
        `Removed permanently from Archived records`
      );
      this.#persistStudents();
      this.#notify();
      return target;
    }

    bulkPermanentDeleteStudents(ids) {
      if (!this.getPermissions().canDeleteStudent) return [];
      const idSet = new Set(ids.map((n) => Number(n)));
      const deleted = this.students.filter(
        (s) => idSet.has(s.id) && s.status === "Archived"
      );
      if (deleted.length === 0) return [];
      const delIds = new Set(deleted.map((s) => s.id));
      this.students = this.students.filter((s) => !delIds.has(s.id));
      delIds.forEach((n) => this.selectedIds.delete(n));
      this.#recordAudit(
        "Student Permanently Deleted",
        `${deleted.length} Archived Student(s)`,
        `Bulk permanent deletion`
      );
      this.#persistStudents();
      this.#notify();
      return deleted;
    }

    // Backwards-compatible alias guarding permanent delete strictly to Archived records
    deleteStudent(id) {
      return this.permanentDeleteStudent(id);
    }

    bulkDeleteStudents(ids) {
      if (!this.getPermissions().canDeleteStudent) return [];
      const idSet = new Set(ids.map((n) => Number(n)));
      const deletedRecords = [];
      this.students.forEach((student, index) => {
        if (idSet.has(student.id)) {
          deletedRecords.push({ student: { ...student }, index });
        }
      });
      if (deletedRecords.length === 0) return [];

      this.students = this.students.filter((s) => !idSet.has(s.id));
      idSet.forEach((id) => this.selectedIds.delete(id));
      this.#persistStudents();
      this.#notify();
      return deletedRecords;
    }

    restoreStudentsBatch(records) {
      if (!Array.isArray(records) || records.length === 0) return [];
      const next = [...this.students];
      const existingIds = new Set(next.map((s) => s.id));
      const restored = [];

      const ordered = [...records].sort((a, b) => a.index - b.index);
      ordered.forEach(({ student, index }) => {
        if (!student || existingIds.has(student.id)) return;
        const normalized = this.#normalizeStudent(student, student.id);
        const safeIndex = Math.min(Math.max(0, index), next.length);
        next.splice(safeIndex, 0, normalized);
        existingIds.add(normalized.id);
        restored.push(normalized);
      });

      if (restored.length > 0) {
        this.students = next;
        this.#persistStudents();
        this.#notify();
      }
      return restored;
    }

    restoreStudent(studentSnapshot, index = null) {
      if (!studentSnapshot) return null;
      const existing = this.getById(studentSnapshot.id);
      if (existing) return existing;

      const restored = this.#normalizeStudent(
        studentSnapshot,
        studentSnapshot.id
      );
      const next = [...this.students];
      if (typeof index === "number" && index >= 0 && index <= next.length) {
        next.splice(index, 0, restored);
      } else {
        next.push(restored);
      }
      this.students = next;
      this.#persistStudents();
      this.#notify();
      return restored;
    }

    resetDemoData() {
      return null;
    }

    #deriveUniqueBranchCode(branchName, usedCodes) {
      const lower = String(branchName || "").toLowerCase();
      const presets = [
        [/artificial intelligence.*machine learning|ai\s*&\s*ml/, "AIML"],
        [/computer science\s*&\s*engineering/, "CSE"],
        [/electronics\s*&\s*communication/, "ECE"],
        [/information technology/, "IT"],
        [/data science/, "DS"],
        [/master of computer applications/, "MCA"],
        [/computer applications/, "BCA"],
        [/business administration/, "BBA"],
      ];
      for (const [pattern, code] of presets) {
        if (pattern.test(lower) && !usedCodes.has(code)) {
          return code;
        }
      }
      const stopWords = new Set(["of", "and", "&", "in", "for", "the", "engineering"]);
      const words = String(branchName || "")
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
        .filter((w) => w && !stopWords.has(w.toLowerCase()));
      let base =
        words.length >= 2
          ? words.slice(0, 4).map((w) => w[0]).join("").toUpperCase()
          : String(branchName || "BR").replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase();
      if (base.length < 2) base = "BR";
      let candidate = base.slice(0, 5);
      let idx = 2;
      while (usedCodes.has(candidate)) {
        candidate = `${base.slice(0, 4)}${idx}`.slice(0, 5);
        idx += 1;
      }
      return candidate;
    }

    #ensureBranchesFromStudents(studentsList) {
      if (!Array.isArray(studentsList) || studentsList.length === 0) return false;
      const existingNames = new Set(
        this.branches.map((b) => b.name.toLowerCase())
      );
      const usedCodes = new Set(
        this.branches.map((b) => b.code.toUpperCase())
      );
      const colorPresets = CampusCore.Data.BRANCH_COLOR_PRESETS || [];
      let added = false;

      studentsList.forEach((student) => {
        const name = String(student?.branch || "").trim();
        if (!name || existingNames.has(name.toLowerCase())) return;
        const code = this.#deriveUniqueBranchCode(name, usedCodes);
        const preset =
          colorPresets[this.branches.length % Math.max(1, colorPresets.length)] ||
          CampusCore.Data.getColorPreset("indigo");
        const newBranch = {
          name,
          shortName: name.length > 18 ? `${name.slice(0, 16)}…` : name,
          code,
          color: preset.hex,
          hex: preset.hex,
          pillClass: preset.pillClass,
          gradient: preset.gradient,
          custom: true,
        };
        this.branches = [...this.branches, newBranch];
        existingNames.add(name.toLowerCase());
        usedCodes.add(code);
        added = true;
      });

      if (added) {
        CampusCore.Data.setBranches(this.branches);
        this.#persistBranches();
      }
      return added;
    }

    importStudents(records, mode = "replace", sourceLabel = "file") {
      if (!this.getPermissions().canImportJson) {
        return { imported: 0, error: "Only Admins can import backup data." };
      }
      if (!Array.isArray(records) || records.length === 0) {
        return { imported: 0 };
      }

      const mapRaw = (raw) =>
        typeof CampusCore.Analytics?.normalizeImportedRecord === "function"
          ? CampusCore.Analytics.normalizeImportedRecord(raw)
          : raw;

      const label = String(sourceLabel || "file").trim();

      if (mode === "upsert") {
        const findMatchIndex = (list, candidate) => {
          const adm = String(candidate.admissionNo || "").trim().toLowerCase();
          const roll = String(candidate.rollNo || "").trim().toLowerCase();
          const email = String(candidate.email || "").trim().toLowerCase();
          return list.findIndex((s) => {
            if (adm && String(s.admissionNo || "").trim().toLowerCase() === adm) {
              return true;
            }
            if (roll && String(s.rollNo || "").trim().toLowerCase() === roll) {
              return true;
            }
            if (email && String(s.email || "").trim().toLowerCase() === email) {
              return true;
            }
            return false;
          });
        };

        const nextList = [...this.students];
        let nextId =
          nextList.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) + 1;
        let updated = 0;
        let added = 0;
        const touchedStudents = [];

        records.forEach((raw) => {
          const mapped = mapRaw(raw);
          const matchIdx = findMatchIndex(nextList, mapped);
          if (matchIdx >= 0) {
            const existing = nextList[matchIdx];
            const mergedRaw = {
              ...existing,
              ...mapped,
              id: existing.id,
              photo: mapped.photo || existing.photo || "",
            };
            if (
              mapped.attendance !== undefined &&
              mapped.classesAttended === undefined
            ) {
              delete mergedRaw.classesAttended;
              delete mergedRaw.baseClassesAttended;
              if (mapped.classesHeld === undefined) {
                mergedRaw.classesHeld = existing.classesHeld || 50;
                mergedRaw.baseClassesHeld = mergedRaw.classesHeld;
              }
            }
            if (
              mapped.paidAmount === undefined &&
              mapped.feeStatus &&
              mapped.feeStatus !== existing.feeStatus
            ) {
              delete mergedRaw.paidAmount;
            }
            if (
              mapped.paidAmount !== undefined &&
              mapped.lastPaymentAmount === undefined
            ) {
              delete mergedRaw.lastPaymentAmount;
            }
            if (
              mapped.status &&
              mapped.status !== "Archived" &&
              mapped.previousStatus === undefined
            ) {
              mergedRaw.previousStatus = mapped.status;
            }
            const normalized = this.#normalizeStudent(mergedRaw, existing.id);
            nextList[matchIdx] = normalized;
            touchedStudents.push(normalized);
            updated += 1;
          } else {
            const normalized = this.#normalizeStudent(
              { ...mapped, id: nextId },
              nextId
            );
            nextList.push(normalized);
            touchedStudents.push(normalized);
            nextId += 1;
            added += 1;
          }
        });

        if (updated > 0 || added > 0) {
          this.#ensureBranchesFromStudents(touchedStudents);
          this.students = nextList;
          if (this.session?.collegeCode) {
            this.#ensureStudentAccountsForCollege(
              this.session.collegeCode,
              touchedStudents
            );
          }
          this.#recordAudit(
            "Backup Restored",
            `${updated + added} Student(s)`,
            `Updated ${updated} and added ${added} from ${label}`
          );
          this.#persistStudents();
          this.#notify();
        }
        return {
          imported: updated + added,
          updated,
          added,
          skipped: 0,
        };
      }

      if (mode === "merge") {
        const existingAdm = new Set(
          this.students.map((s) => String(s.admissionNo || "").toLowerCase())
        );
        const existingRolls = new Set(
          this.students.map((s) => s.rollNo.toLowerCase())
        );
        const existingEmails = new Set(
          this.students.map((s) => s.email.toLowerCase())
        );
        let nextId =
          this.students.reduce((max, s) => Math.max(max, s.id), 0) + 1;
        const additions = [];

        records.forEach((raw) => {
          const mapped = mapRaw(raw);
          const normalized = this.#normalizeStudent(
            { ...mapped, id: nextId },
            nextId
          );
          if (
            existingAdm.has(String(normalized.admissionNo || "").toLowerCase()) ||
            existingRolls.has(normalized.rollNo.toLowerCase()) ||
            existingEmails.has(normalized.email.toLowerCase())
          ) {
            return;
          }
          existingAdm.add(String(normalized.admissionNo || "").toLowerCase());
          existingRolls.add(normalized.rollNo.toLowerCase());
          existingEmails.add(normalized.email.toLowerCase());
          additions.push(normalized);
          nextId += 1;
        });

        if (additions.length > 0) {
          this.#ensureBranchesFromStudents(additions);
          this.students = [...this.students, ...additions];
          if (this.session?.collegeCode) {
            this.#ensureStudentAccountsForCollege(this.session.collegeCode, additions);
          }
          this.#recordAudit(
            "Backup Restored",
            `${additions.length} Student(s)`,
            `Merged from ${label}`
          );
          this.#persistStudents();
          this.#notify();
        }
        return {
          imported: additions.length,
          added: additions.length,
          updated: 0,
          skipped: records.length - additions.length,
        };
      }

      const seenIds = new Set();
      let fallbackId = 1;
      const nextList = records.map((raw) => {
        const mapped = mapRaw(raw);
        let candidateId = Number(mapped.id);
        if (
          !Number.isInteger(candidateId) ||
          candidateId <= 0 ||
          seenIds.has(candidateId)
        ) {
          while (seenIds.has(fallbackId)) fallbackId += 1;
          candidateId = fallbackId;
        }
        seenIds.add(candidateId);
        return this.#normalizeStudent({ ...mapped, id: candidateId }, candidateId);
      });

      this.#ensureBranchesFromStudents(nextList);
      this.students = nextList;
      if (this.session?.collegeCode) {
        this.#ensureStudentAccountsForCollege(this.session.collegeCode, nextList);
      }
      this.selectedIds.clear();
      this.attendanceLog = {};
      this.clearFilters({ includeSearch: true, notify: false });
      this.state.attendanceFilters = {
        ...this.state.attendanceFilters,
        branch: "",
        batch: "",
      };
      this.state.feeFilters = {
        branch: "",
        feeStatus: "",
        semester: "",
      };
      this.#recordAudit(
        "Backup Restored",
        `${nextList.length} Student(s)`,
        `Replaced list from ${label}`
      );
      this.#persistAttendanceLog();
      this.#persistStudents();
      this.#notify();
      return { imported: nextList.length, updated: 0, added: nextList.length, skipped: 0 };
    }

    toggleSelectStudent(id) {
      const numericId = Number(id);
      if (this.selectedIds.has(numericId)) {
        this.selectedIds.delete(numericId);
      } else if (this.getById(numericId)) {
        this.selectedIds.add(numericId);
      }
      this.#notify();
    }

    toggleSelectAllVisible(visibleStudents) {
      if (!visibleStudents || visibleStudents.length === 0) return;
      const allSelected = visibleStudents.every((s) =>
        this.selectedIds.has(s.id)
      );
      if (allSelected) {
        visibleStudents.forEach((s) => this.selectedIds.delete(s.id));
      } else {
        visibleStudents.forEach((s) => this.selectedIds.add(s.id));
      }
      this.#notify();
    }

    clearSelection() {
      if (this.selectedIds.size === 0) return;
      this.selectedIds.clear();
      this.#notify();
    }

    getSelectedStudents() {
      return this.students.filter((s) => this.selectedIds.has(s.id));
    }

    toggleColumnSort(column) {
      const defaultDir = {
        name: "asc",
        batch: "desc",
        cgpa: "desc",
        attendance: "desc",
      };
      const current = this.state.filters.sort;
      const [curCol, curDir] = current.split("-");
      let nextSort;
      if (curCol === column) {
        nextSort = `${column}-${curDir === "asc" ? "desc" : "asc"}`;
      } else {
        nextSort = `${column}-${defaultDir[column] || "asc"}`;
      }
      this.setFilter("sort", nextSort);
    }

    setFilter(key, value) {
      this.state.filters = {
        ...this.state.filters,
        [key]: value,
      };
      this.state.pagination = {
        ...this.state.pagination,
        page: 1,
      };
      this.#notify();
    }

    setPage(page) {
      const num = Math.max(1, Math.round(Number(page) || 1));
      this.state.pagination = {
        ...this.state.pagination,
        page: num,
      };
      this.#notify();
    }

    setPageSize(size) {
      const valid = [10, 25, 50].includes(Number(size)) ? Number(size) : 10;
      this.state.pagination = {
        ...this.state.pagination,
        page: 1,
        pageSize: valid,
      };
      this.#notify();
    }

    setAttendanceFilter(key, value) {
      this.state.attendanceFilters = {
        ...this.state.attendanceFilters,
        [key]: value,
      };
      this.#notify();
    }

    setFeeFilter(key, value) {
      this.state.feeFilters = {
        ...this.state.feeFilters,
        [key]: value,
      };
      this.#notify();
    }

    getBatches() {
      return Array.from(
        new Set(this.students.map((s) => String(s.batch || "").trim()).filter(Boolean))
      ).sort((a, b) => b.localeCompare(a));
    }

    clearFilters({ includeSearch = true, notify = true } = {}) {
      this.state.filters = {
        ...this.state.filters,
        search: includeSearch ? "" : this.state.filters.search,
        branch: "",
        course: "",
        status: "",
        batch: "",
        sort: "id-asc",
      };
      this.state.pagination = {
        ...this.state.pagination,
        page: 1,
      };
      if (notify) this.#notify();
    }

    setAuditFilter(key, value) {
      this.state.auditFilters = {
        ...this.state.auditFilters,
        [key]: value,
      };
      this.#notify();
    }

    #loadRules(collegeCode = this.session?.collegeCode) {
      const defaults = (CampusCore.Data.DEFAULT_CAMPUS_RULES || []).map((r) => ({ ...r }));
      const key = this.#tenantKey("rules", collegeCode);
      if (!key) return defaults;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return defaults;
        return parsed.map((r, idx) => ({
          id: String(r.id || `rule-${idx + 1}`),
          title: String(r.title || "").trim(),
          category: String(r.category || "Discipline").trim() || "Discipline",
          audience: String(r.audience || "All Students & Faculty").trim(),
          description: String(r.description || "").trim(),
        })).filter((r) => r.title);
      } catch {
        return defaults;
      }
    }

    #persistRules(collegeCode = this.session?.collegeCode) {
      const key = this.#tenantKey("rules", collegeCode);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(this.rules));
      } catch {
        // Ignore storage quota errors silently
      }
    }

    addCampusRule({ title, category = "Discipline", audience = "All Students & Faculty", description = "" }) {
      if (!this.getPermissions().canManageCampusRules) {
        return { ok: false, error: "Only College Admins can add campus rules." };
      }
      const cleanTitle = String(title || "").trim();
      const cleanDesc = String(description || "").trim();
      if (cleanTitle.length < 3) {
        return { ok: false, error: "Rule title must be at least 3 characters." };
      }
      if (cleanDesc.length < 6) {
        return { ok: false, error: "Please write clear guideline details (at least 6 characters)." };
      }
      const created = {
        id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: cleanTitle,
        category: String(category || "Discipline").trim() || "Discipline",
        audience: String(audience || "All Students & Faculty").trim() || "All Students & Faculty",
        description: cleanDesc,
      };
      this.rules = [created, ...this.rules];
      this.#recordAudit("Campus Rule Added", created.title, `${created.category} · ${created.audience}`);
      this.#persistRules();
      this.#notify();
      return { ok: true, rule: created };
    }

    deleteCampusRule(ruleId) {
      if (!this.getPermissions().canManageCampusRules) return null;
      const target = this.rules.find((r) => r.id === String(ruleId));
      if (!target) return null;
      this.rules = this.rules.filter((r) => r.id !== target.id);
      this.#recordAudit("Campus Rule Removed", target.title, target.category);
      this.#persistRules();
      this.#notify();
      return target;
    }

    setActiveView(view) {
      if (
        ![
          "overview",
          "admin-panel",
          "admin-accounts",
          "teacher-panel",
          "student-portal",
          "notices",
          "directory",
          "attendance",
          "fees",
          "departments",
          "audit",
          "rules",
          "settings",
        ].includes(view)
      ) {
        return;
      }
      const perms = this.getPermissions();
      if (perms.isGuest) {
        this.state.activeView = "overview";
      } else if (perms.isStudent) {
        this.state.activeView = ["student-portal", "notices", "rules", "settings"].includes(view)
          ? view
          : "student-portal";
      } else if (perms.isTeacher) {
        this.state.activeView = [
          "teacher-panel",
          "directory",
          "attendance",
          "notices",
          "rules",
          "settings",
        ].includes(view)
          ? view
          : "teacher-panel";
      } else {
        this.state.activeView = view;
      }
      this.#notify();
    }

    setViewMode(mode) {
      if (mode !== "table" && mode !== "cards") return;
      this.state.viewMode = mode;
      this.#persistPrefs();
      this.#notify();
    }

    toggleSidebar() {
      this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
      this.#persistPrefs();
      this.#notify();
    }

    setTheme(theme) {
      if (theme !== "light" && theme !== "dark") return;
      this.state.theme = theme;
      this.#applyTheme(theme);
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Ignore storage quota errors silently
      }
      this.#notify();
    }

    toggleTheme() {
      this.setTheme(this.state.theme === "dark" ? "light" : "dark");
    }
  }

  CampusCore.Store = new Store();
})();
