(() => {
  const CampusCore = (window.CampusCore = window.CampusCore || {});

  const DEFAULT_BRANCHES = [
    {
      name: "Computer Science",
      shortName: "Comp. Science",
      code: "CS",
      color: "var(--branch-cs)",
      hex: "#6366F1",
      pillClass: "pill-indigo",
      gradient: "linear-gradient(135deg, #6366F1, #7C3AED)",
    },
    {
      name: "Electrical Engineering",
      shortName: "Electrical",
      code: "EE",
      color: "var(--branch-ee)",
      hex: "#06B6D4",
      pillClass: "pill-cyan",
      gradient: "linear-gradient(135deg, #06B6D4, #0891B2)",
    },
    {
      name: "Mechanical Engineering",
      shortName: "Mechanical",
      code: "ME",
      color: "var(--branch-me)",
      hex: "#F59E0B",
      pillClass: "pill-amber",
      gradient: "linear-gradient(135deg, #F59E0B, #D97706)",
    },
    {
      name: "Civil Engineering",
      shortName: "Civil Engg",
      code: "CE",
      color: "var(--branch-ce)",
      hex: "#10B981",
      pillClass: "pill-emerald",
      gradient: "linear-gradient(135deg, #10B981, #059669)",
    },
    {
      name: "Electronics",
      shortName: "Electronics",
      code: "EC",
      color: "var(--branch-ec)",
      hex: "#EC4899",
      pillClass: "pill-pink",
      gradient: "linear-gradient(135deg, #EC4899, #E11D48)",
    },
  ];

  const BRANCH_COLOR_PRESETS = [
    {
      id: "indigo",
      label: "Indigo",
      hex: "#6366F1",
      pillClass: "pill-indigo",
      gradient: "linear-gradient(135deg, #6366F1, #7C3AED)",
    },
    {
      id: "cyan",
      label: "Cyan",
      hex: "#06B6D4",
      pillClass: "pill-cyan",
      gradient: "linear-gradient(135deg, #06B6D4, #0891B2)",
    },
    {
      id: "emerald",
      label: "Emerald",
      hex: "#10B981",
      pillClass: "pill-emerald",
      gradient: "linear-gradient(135deg, #10B981, #059669)",
    },
    {
      id: "amber",
      label: "Amber",
      hex: "#F59E0B",
      pillClass: "pill-amber",
      gradient: "linear-gradient(135deg, #F59E0B, #D97706)",
    },
    {
      id: "pink",
      label: "Rose Pink",
      hex: "#EC4899",
      pillClass: "pill-pink",
      gradient: "linear-gradient(135deg, #EC4899, #E11D48)",
    },
    {
      id: "rose",
      label: "Crimson",
      hex: "#F43F5E",
      pillClass: "pill-rose",
      gradient: "linear-gradient(135deg, #F43F5E, #BE123C)",
    },
  ];

  let activeBranches = DEFAULT_BRANCHES.map((b) => ({ ...b }));
  let BRANCH_MAP = Object.fromEntries(activeBranches.map((b) => [b.name, b]));

  function setBranches(list) {
    if (Array.isArray(list) && list.length > 0) {
      activeBranches = list.map((b) => ({ ...b }));
    } else {
      activeBranches = DEFAULT_BRANCHES.map((b) => ({ ...b }));
    }
    BRANCH_MAP = Object.fromEntries(activeBranches.map((b) => [b.name, b]));
  }

  function getBranches() {
    return activeBranches;
  }

  function getColorPreset(hexOrId) {
    const key = String(hexOrId || "").toLowerCase();
    return (
      BRANCH_COLOR_PRESETS.find(
        (p) => p.id === key || p.hex.toLowerCase() === key
      ) || BRANCH_COLOR_PRESETS[0]
    );
  }

  const COURSES = ["B.Tech", "M.Tech", "B.Sc", "M.Sc", "BCA", "MCA", "BBA", "PhD"];
  const STATUSES = ["Active", "On Leave", "Graduated", "Archived"];
  const GUARDIAN_RELATIONS = ["Father", "Mother", "Guardian"];
  const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Excused"];
  const PAYMENT_MODES = [
    "UPI",
    "Online / UPI",
    "Bank Transfer",
    "NEFT / RTGS",
    "Demand Draft",
    "Cash",
    "Card",
  ];
  const GENDERS = ["Male", "Female", "Other", "Prefer not to say"];
  const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
  const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS"];
  const HOSTEL_STATUSES = ["Day Scholar", "Hostel Resident", "PG / Off-Campus"];
  const SCHOLARSHIPS = [
    "None",
    "Merit Scholarship",
    "Govt / Post-Matric",
    "AICTE Pragati / Saksham",
    "EWS Fee Waiver",
    "Sports Quota",
    "Financial Aid",
  ];
  const DEFAULT_SETTINGS = {
    campusName: "CampusCore Portal",
    academicYear: "2026–27",
    minAttendancePct: 75,
    defaultTotalFee: 85000,
    compactMode: false,
  };
  const DEFAULT_TOTAL_FEE = 85000;
  const SEMESTERS = [
    "Sem 1",
    "Sem 2",
    "Sem 3",
    "Sem 4",
    "Sem 5",
    "Sem 6",
    "Sem 7",
    "Sem 8",
  ];
  const FEE_STATUSES = ["Paid", "Pending", "Partial"];

  const STATUS_META = {
    Active: { pillClass: "pill-emerald", color: "#10B981" },
    "On Leave": { pillClass: "pill-amber", color: "#F59E0B" },
    Graduated: { pillClass: "pill-indigo", color: "#6366F1" },
    Archived: { pillClass: "pill-archived", color: "#64748B" },
  };

  const FEE_META = {
    Paid: { pillClass: "pill-emerald", color: "#10B981" },
    Partial: { pillClass: "pill-amber", color: "#F59E0B" },
    Pending: { pillClass: "pill-rose", color: "#F43F5E" },
  };

  const SEED_STUDENTS = [];

  const SEED_NOTICES = [];

  function getBranchMeta(branchName) {
    return (
      BRANCH_MAP[branchName] || {
        name: branchName || "General",
        shortName: branchName || "General",
        code: "ST",
        color: "#6366F1",
        pillClass: "pill-indigo",
        gradient: "linear-gradient(135deg, #6366F1, #4F46E5)",
      }
    );
  }

  function generateAdmissionNo(existingStudents = []) {
    const year = String(new Date().getFullYear());
    const nextNum =
      existingStudents.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) +
      1;
    let candidate = `ADM-${year}-${String(nextNum).padStart(3, "0")}`;
    const taken = new Set(
      existingStudents
        .map((s) => String(s.admissionNo || "").trim().toUpperCase())
        .filter(Boolean)
    );
    let bump = nextNum;
    while (taken.has(candidate.toUpperCase())) {
      bump += 1;
      candidate = `ADM-${year}-${String(bump).padStart(3, "0")}`;
    }
    return candidate;
  }

  function generateRollNo(branchName, batch, existingStudents) {
    const code = getBranchMeta(branchName).code;
    const yearMatch = String(batch || "").match(/(\d{4})\s*$/);
    const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    const nextNum =
      existingStudents.reduce((max, s) => Math.max(max, Number(s.id) || 0), 0) +
      1;
    let candidate = `${code}${year}-${String(nextNum).padStart(3, "0")}`;
    const taken = new Set(existingStudents.map((s) => s.rollNo.toUpperCase()));
    let bump = nextNum;
    while (taken.has(candidate.toUpperCase())) {
      bump += 1;
      candidate = `${code}${year}-${String(bump).padStart(3, "0")}`;
    }
    return candidate;
  }

  function getThemePalette() {
    if (
      typeof document !== "undefined" &&
      typeof getComputedStyle === "function"
    ) {
      const styles = getComputedStyle(document.documentElement);
      const read = (token, fallback) =>
        styles.getPropertyValue(token).trim() || fallback;
      return {
        indigo: read("--accent-indigo", "#6366F1"),
        violet: read("--accent-violet", "#8B5CF6"),
        cyan: read("--accent-cyan", "#22D3EE"),
        emerald: read("--accent-emerald", "#10B981"),
        amber: read("--accent-amber", "#F59E0B"),
        rose: read("--accent-rose", "#FB7185"),
        pink: read("--branch-ec", "#EC4899"),
        track: read("--track-bg", "rgba(255, 255, 255, 0.08)"),
      };
    }
    return {
      indigo: "#6366F1",
      violet: "#8B5CF6",
      cyan: "#22D3EE",
      emerald: "#10B981",
      amber: "#F59E0B",
      rose: "#FB7185",
      pink: "#EC4899",
      track: "rgba(255, 255, 255, 0.08)",
    };
  }

  function getSeedAttendanceLog() {
    return {};
  }

  const DEFAULT_CAMPUS_RULES = [
    {
      id: "rule-att",
      title: "Minimum Attendance & Punctuality",
      category: "Attendance",
      audience: "All Students & Faculty",
      description:
        "Students must maintain the college minimum attendance threshold across lectures and practical labs to stay eligible for end-semester examinations. Late arrivals or medical leave notes must be reported to department faculty promptly.",
    },
    {
      id: "rule-disc",
      title: "Campus Discipline & ID Card Policy",
      category: "Discipline",
      audience: "All Students & Faculty",
      description:
        "Valid Campus ID cards must be carried on campus at all times. Maintain respectful classroom decorum, follow anti-ragging regulations, and adhere strictly to laboratory safety instructions.",
    },
    {
      id: "rule-exam",
      title: "Academic Integrity & Examinations",
      category: "Academics",
      audience: "Students Only",
      description:
        "Internal assessments, assignments, and project submissions must be original work. Any form of exam malpractice or plagiarism invites strict disciplinary action from the Examination Cell.",
    },
    {
      id: "rule-fee",
      title: "Tuition Fee Deadlines & Receipts",
      category: "Finance",
      audience: "Students Only",
      description:
        "Clear semester tuition dues within the notified fee window and retain official receipt numbers (REC-...) issued by the college accounts office for exam hall-ticket clearance.",
    },
    {
      id: "rule-docs",
      title: "Required Profile & Guardian Information",
      category: "Documentation",
      audience: "All Students & Faculty",
      description:
        "Students must keep valid phone number, official email, residential address, and parent/guardian emergency contact details accurate in college records. Teachers must keep department attendance registers updated daily.",
    },
  ];

  CampusCore.Data = {
    get BRANCHES() {
      return activeBranches;
    },
    DEFAULT_BRANCHES,
    BRANCH_COLOR_PRESETS,
    COURSES,
    STATUSES,
    GUARDIAN_RELATIONS,
    ATTENDANCE_STATUSES,
    PAYMENT_MODES,
    GENDERS,
    BLOOD_GROUPS,
    CATEGORIES,
    HOSTEL_STATUSES,
    SCHOLARSHIPS,
    DEFAULT_SETTINGS,
    DEFAULT_CAMPUS_RULES,
    DEFAULT_TOTAL_FEE,
    SEMESTERS,
    FEE_STATUSES,
    STATUS_META,
    FEE_META,
    SEED_STUDENTS,
    SEED_NOTICES,
    getSeedAttendanceLog,
    getBranches,
    setBranches,
    getColorPreset,
    getBranchMeta,
    generateAdmissionNo,
    generateRollNo,
    getThemePalette,
  };
})();
