(() => {
  const CampusCore = (window.CampusCore = window.CampusCore || {});

  function computeMetrics(allStudents, options = {}) {
    const minAtt = Number.isFinite(Number(options.minAttendancePct))
      ? Math.min(95, Math.max(50, Math.round(Number(options.minAttendancePct))))
      : 75;
    const archivedCount = allStudents.filter(
      (s) => s.status === "Archived"
    ).length;
    const students = allStudents.filter((s) => s.status !== "Archived");
    const total = students.length;
    const statusCounts = {
      Active: 0,
      "On Leave": 0,
      Graduated: 0,
      Archived: archivedCount,
    };
    const feeCounts = {
      Paid: 0,
      Partial: 0,
      Pending: 0,
    };

    let cgpaSum = 0;
    let attendanceSum = 0;
    let honorCount = 0;
    let atRiskCount = 0;
    let totalCollected = 0;
    let totalDue = 0;

    students.forEach((s) => {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
      feeCounts[s.feeStatus || "Paid"] =
        (feeCounts[s.feeStatus || "Paid"] || 0) + 1;
      cgpaSum += Number(s.cgpa) || 0;
      attendanceSum += Number(s.attendance) || 0;
      totalCollected += Number(s.paidAmount) || 0;
      totalDue += Number(s.balanceDue) || 0;
      if (s.cgpa >= 8.5) honorCount += 1;
      if (s.attendance < minAtt || s.status === "On Leave") atRiskCount += 1;
    });

    const avgCgpa = total > 0 ? cgpaSum / total : 0;
    const avgAttendance = total > 0 ? attendanceSum / total : 0;
    const activeRate =
      total > 0 ? Math.round((statusCounts.Active / total) * 100) : 0;
    const pendingFeeTotal = feeCounts.Pending + feeCounts.Partial;

    // Department / Branch breakdown
    const branchBreakdown = CampusCore.Data.BRANCHES.map((branchMeta) => {
      const list = students.filter((s) => s.branch === branchMeta.name);
      const count = list.length;
      const avgBranchCgpa =
        count > 0 ? list.reduce((acc, s) => acc + s.cgpa, 0) / count : 0;
      const avgBranchAtt =
        count > 0 ? list.reduce((acc, s) => acc + s.attendance, 0) / count : 0;
      const pendingFees = list.filter((s) => s.feeStatus !== "Paid").length;
      const paidFees = list.filter((s) => s.feeStatus === "Paid").length;
      const topStudent =
        count > 0 ? [...list].sort((a, b) => b.cgpa - a.cgpa)[0] : null;
      return {
        ...branchMeta,
        count,
        share: total > 0 ? Math.round((count / total) * 100) : 0,
        avgCgpa: avgBranchCgpa,
        avgAttendance: avgBranchAtt,
        pendingFees,
        paidFees,
        topStudent,
      };
    });

    const activeBranches = branchBreakdown.filter((b) => b.count > 0).length;

    // Batch breakdown
    const batchMap = new Map();
    students.forEach((s) => {
      const key = s.batch || "Unassigned";
      if (!batchMap.has(key)) batchMap.set(key, []);
      batchMap.get(key).push(s);
    });
    const batchBreakdown = Array.from(batchMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([batch, list]) => ({
        batch,
        count: list.length,
        avgCgpa: list.reduce((acc, s) => acc + s.cgpa, 0) / list.length,
        avgAttendance:
          list.reduce((acc, s) => acc + s.attendance, 0) / list.length,
        pendingFees: list.filter((s) => s.feeStatus !== "Paid").length,
      }));

    // Course breakdown (include configured courses plus any imported custom courses)
    const courseSet = new Set(CampusCore.Data.COURSES);
    students.forEach((s) => {
      if (s.course) courseSet.add(s.course);
    });
    const courseBreakdown = Array.from(courseSet).map((course) => {
      const count = students.filter((s) => s.course === course).length;
      return {
        course,
        count,
        share: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });

    // CGPA tiers
    const cgpaTiers = [
      {
        label: "Distinction (9.0+)",
        count: students.filter((s) => s.cgpa >= 9.0).length,
        color: "var(--accent-emerald)",
      },
      {
        label: "First Class (8.0–8.99)",
        count: students.filter((s) => s.cgpa >= 8.0 && s.cgpa < 9.0).length,
        color: "var(--accent-cyan)",
      },
      {
        label: "Second Class (6.5–7.99)",
        count: students.filter((s) => s.cgpa >= 6.5 && s.cgpa < 8.0).length,
        color: "var(--accent-indigo)",
      },
      {
        label: "Needs Help (< 6.5)",
        count: students.filter((s) => s.cgpa < 6.5).length,
        color: "var(--accent-rose)",
      },
    ];

    // Attendance tiers
    const attendanceTiers = [
      {
        label: "Regular (90%+)",
        count: students.filter((s) => s.attendance >= 90).length,
        color: "var(--accent-emerald)",
      },
      {
        label: `Satisfactory (${minAtt}–89%)`,
        count: students.filter((s) => s.attendance >= minAtt && s.attendance < 90)
          .length,
        color: "var(--accent-cyan)",
      },
      {
        label: `Shortage (< ${minAtt}%)`,
        count: students.filter((s) => s.attendance < minAtt).length,
        color: "var(--accent-amber)",
      },
    ];

    // Top students (top 4)
    const topPerformers = [...students]
      .sort((a, b) => b.cgpa - a.cgpa || b.attendance - a.attendance)
      .slice(0, 4);

    // Low attendance / on leave / pending fee attention list
    const watchlist = students
      .filter(
        (s) =>
          s.status === "On Leave" ||
          s.attendance < minAtt ||
          s.feeStatus !== "Paid"
      )
      .sort((a, b) => a.attendance - b.attendance);

    return {
      total,
      minAttendancePct: minAtt,
      archivedCount,
      statusCounts,
      feeCounts,
      pendingFeeTotal,
      totalCollected,
      totalDue,
      avgCgpa,
      avgAttendance,
      activeRate,
      honorCount,
      atRiskCount,
      activeBranches,
      branchBreakdown,
      batchBreakdown,
      courseBreakdown,
      cgpaTiers,
      attendanceTiers,
      topPerformers,
      watchlist,
    };
  }

  function triggerFileDownload(content, mimeType, filename) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function escapeCsvCell(value) {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportStudentsCsv(
    students,
    filenamePrefix = "campuscore-students",
    { includeConfidential = false } = {}
  ) {
    if (!includeConfidential) {
      const headers = [
        "Roll No",
        "Admission No",
        "Name",
        "Branch",
        "Course",
        "Batch",
        "Semester",
        "CGPA",
        "Attendance (%)",
        "Status",
      ];
      const rows = students.map((s) =>
        [
          s.rollNo,
          s.admissionNo || "",
          s.name,
          s.branch,
          s.course,
          s.batch,
          s.semester,
          Number(s.cgpa).toFixed(2),
          s.attendance,
          s.status || "Active",
        ]
          .map(escapeCsvCell)
          .join(",")
      );
      const csv = `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
      const dateStamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        csv,
        "text/csv;charset=utf-8;",
        `${filenamePrefix}-safe-${dateStamp}.csv`
      );
      return;
    }

    const headers = [
      "ID",
      "Admission No",
      "Roll No",
      "Name",
      "Email",
      "Phone",
      "DOB",
      "Gender",
      "Blood Group",
      "Category",
      "Address",
      "Guardian Name",
      "Guardian Relation",
      "Guardian Phone",
      "Branch",
      "Course",
      "Batch",
      "Semester",
      "Admission Date",
      "Hostel Status",
      "Scholarship",
      "Active Backlogs",
      "CGPA",
      "Attendance (%)",
      "Total Fee",
      "Paid Amount",
      "Balance Due",
      "Fee Status",
      "Receipt No",
      "Payment Mode",
      "Remarks",
      "Status",
    ];

    const rows = students.map((s) =>
      [
        s.id,
        s.admissionNo || "",
        s.rollNo,
        s.name,
        s.email,
        s.mobile,
        s.dob || "",
        s.gender || "",
        s.bloodGroup || "",
        s.category || "",
        s.address || "",
        s.guardianName || "",
        s.guardianRelation || "",
        s.guardianPhone || "",
        s.branch,
        s.course,
        s.batch,
        s.semester,
        s.admissionDate || "",
        s.hostelStatus || "",
        s.scholarship || "",
        s.backlogs ?? 0,
        Number(s.cgpa).toFixed(2),
        s.attendance,
        s.totalFee ?? 85000,
        s.paidAmount ?? 0,
        s.balanceDue ?? 0,
        s.feeStatus,
        s.lastReceiptNo || "",
        s.paymentMode || "",
        s.remarks || "",
        s.status,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csv = `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      csv,
      "text/csv;charset=utf-8;",
      `${filenamePrefix}-${dateStamp}.csv`
    );
  }

  function exportAttendanceCsv(
    students,
    dateStr,
    dayMarks = {},
    filenamePrefix = "campuscore-attendance",
    { includeConfidential = false } = {}
  ) {
    const headers = includeConfidential
      ? [
          "Roll No",
          "Admission No",
          "Name",
          "Branch",
          "Course",
          "Batch",
          "Semester",
          "Date",
          "Day Status",
          "Classes Attended",
          "Classes Held",
          "Overall Attendance (%)",
          "Phone",
          "Status",
        ]
      : [
          "Roll No",
          "Name",
          "Branch",
          "Course",
          "Batch",
          "Semester",
          "Date",
          "Day Status",
          "Classes Attended",
          "Classes Held",
          "Overall Attendance (%)",
          "Status",
        ];
    const rows = students.map((s) => {
      const base = [
        s.rollNo,
        ...(includeConfidential ? [s.admissionNo || ""] : []),
        s.name,
        s.branch,
        s.course,
        s.batch,
        s.semester,
        dateStr || "",
        dayMarks[s.id] || "Unmarked",
        s.classesAttended ?? 0,
        s.classesHeld ?? 50,
        s.attendance ?? 0,
        ...(includeConfidential ? [s.mobile || ""] : []),
        s.status || "Active",
      ];
      return base.map(escapeCsvCell).join(",");
    });
    const csv = `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
    triggerFileDownload(
      csv,
      "text/csv;charset=utf-8;",
      `${filenamePrefix}-${dateStr || new Date().toISOString().slice(0, 10)}.csv`
    );
  }

  function exportFeesCsv(
    students,
    filenamePrefix = "campuscore-fees",
    { includeConfidential = false } = {}
  ) {
    if (!includeConfidential) {
      const headers = [
        "Roll No",
        "Name",
        "Branch",
        "Course",
        "Batch",
        "Semester",
        "Fee Status",
      ];
      const rows = students.map((s) =>
        [
          s.rollNo,
          s.name,
          s.branch,
          s.course,
          s.batch,
          s.semester,
          s.feeStatus || "Pending",
        ]
          .map(escapeCsvCell)
          .join(",")
      );
      const csv = `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
      const dateStamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        csv,
        "text/csv;charset=utf-8;",
        `${filenamePrefix}-status-${dateStamp}.csv`
      );
      return;
    }

    const headers = [
      "Roll No",
      "Admission No",
      "Name",
      "Phone",
      "Branch",
      "Course",
      "Batch",
      "Semester",
      "Total Fee",
      "Paid Amount",
      "Balance Due",
      "Fee Status",
      "Receipt No",
      "Payment Mode",
      "Last Payment Date",
    ];
    const rows = students.map((s) =>
      [
        s.rollNo,
        s.admissionNo || "",
        s.name,
        s.mobile || "",
        s.branch,
        s.course,
        s.batch,
        s.semester,
        s.totalFee ?? 85000,
        s.paidAmount ?? 0,
        s.balanceDue ?? 0,
        s.feeStatus || "Pending",
        s.lastReceiptNo || "",
        s.paymentMode || "",
        s.lastPaymentDate || "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = `\uFEFF${[headers.join(","), ...rows].join("\n")}`;
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      csv,
      "text/csv;charset=utf-8;",
      `${filenamePrefix}-${dateStamp}.csv`
    );
  }

  function buildWhatsAppSummary({
    students = [],
    branchLabel = "All Departments",
    batchLabel = "All Batches",
    dateStr = new Date().toISOString().slice(0, 10),
    dayMarks = {},
    includeAttendance = true,
    includeFees = false,
    includeStudentLists = true,
    campusName = "CampusCore",
    minAttendancePct = 75,
  } = {}) {
    const activeStudents = students.filter((s) => s.status !== "Archived");
    const lines = [
      `*${campusName} — Class Update*`,
      `Department: *${branchLabel || "All Departments"}*`,
      `Batch: *${batchLabel || "All Batches"}* | Date: *${dateStr}*`,
      `Total Students: *${activeStudents.length}*`,
    ];

    if (includeAttendance) {
      let present = 0;
      let late = 0;
      let absent = 0;
      let excused = 0;
      let unmarked = 0;
      let belowThreshold = 0;
      const absentList = [];
      const lateList = [];

      activeStudents.forEach((s) => {
        const mark = dayMarks[s.id];
        if (mark === "Present") present += 1;
        else if (mark === "Late") {
          late += 1;
          lateList.push(`${s.rollNo} - ${s.name}`);
        } else if (mark === "Absent") {
          absent += 1;
          absentList.push(`${s.rollNo} - ${s.name}`);
        } else if (mark === "Excused") {
          excused += 1;
        } else {
          unmarked += 1;
        }
        if (Number(s.attendance) < minAttendancePct) belowThreshold += 1;
      });

      const avgAtt =
        activeStudents.length > 0
          ? (
              activeStudents.reduce((acc, s) => acc + (Number(s.attendance) || 0), 0) /
              activeStudents.length
            ).toFixed(1)
          : "0.0";

      lines.push(
        "",
        `*Attendance Summary (${dateStr}):*`,
        `• Present: *${present}* | Late: *${late}* | Absent: *${absent}* | Excused: *${excused}*${unmarked > 0 ? ` | Unmarked: *${unmarked}*` : ""}`,
        `• Avg Attendance: *${avgAtt}%* | Below ${minAttendancePct}%: *${belowThreshold}*`
      );

      if (includeStudentLists) {
        if (absentList.length > 0) {
          const shown = absentList.slice(0, 20);
          const extra = absentList.length - shown.length;
          lines.push(`_Absent (${absentList.length}):_ ${shown.join(", ")}${extra > 0 ? ` (+${extra} more)` : ""}`);
        }
        if (lateList.length > 0) {
          const shown = lateList.slice(0, 15);
          const extra = lateList.length - shown.length;
          lines.push(`_Late (${lateList.length}):_ ${shown.join(", ")}${extra > 0 ? ` (+${extra} more)` : ""}`);
        }
      }
    }

    if (includeFees) {
      let paid = 0;
      let partial = 0;
      let pending = 0;
      const clearanceList = [];

      activeStudents.forEach((s) => {
        const status = s.feeStatus || "Paid";
        if (status === "Paid") paid += 1;
        else if (status === "Partial") {
          partial += 1;
          clearanceList.push(`${s.rollNo} - ${s.name} (Partial)`);
        } else {
          pending += 1;
          clearanceList.push(`${s.rollNo} - ${s.name} (Pending)`);
        }
      });

      lines.push(
        "",
        `*Fee Clearance Reminder:*`,
        `• Cleared (Paid): *${paid}* | Partial: *${partial}* | Pending: *${pending}*`
      );

      if (includeStudentLists && clearanceList.length > 0) {
        const shown = clearanceList.slice(0, 20);
        const extra = clearanceList.length - shown.length;
        lines.push(`_Clearance Pending (${clearanceList.length}):_`);
        shown.forEach((entry) => lines.push(`  - ${entry}`));
        if (extra > 0) lines.push(`  ...and ${extra} more student(s)`);
      }
      lines.push(`_Note: Check your Student Portal or Accounts Office for personal fee details._`);
    }

    lines.push("", `_Shared via ${campusName}_`);
    return lines.join("\n");
  }

  function exportTextReport(text, filenamePrefix = "campuscore-whatsapp-summary") {
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      String(text || ""),
      "text/plain;charset=utf-8;",
      `${filenamePrefix}-${dateStamp}.txt`
    );
  }

  function exportStudentsJson(students, filenamePrefix = "campuscore-backup") {
    const payload = {
      app: "CampusCore",
      version: 2,
      exportedAt: new Date().toISOString(),
      count: students.length,
      students,
    };
    const json = JSON.stringify(payload, null, 2);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      json,
      "application/json;charset=utf-8;",
      `${filenamePrefix}-${dateStamp}.json`
    );
  }

  function buildNormalizedLookup(obj) {
    const map = {};
    if (!obj || typeof obj !== "object") return map;
    Object.keys(obj).forEach((key) => {
      const norm = String(key)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      if (norm && map[norm] === undefined) {
        map[norm] = obj[key];
      }
    });
    return map;
  }

  function pickField(obj, keys, normMap = null) {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
        return obj[k];
      }
    }
    if (normMap) {
      for (const k of keys) {
        const norm = String(k)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        if (
          norm &&
          normMap[norm] !== undefined &&
          normMap[norm] !== null &&
          String(normMap[norm]).trim() !== ""
        ) {
          return normMap[norm];
        }
      }
    }
    return undefined;
  }

  function normalizeImportedRecord(raw) {
    if (!raw || typeof raw !== "object") return {};
    const normMap = buildNormalizedLookup(raw);
    const cleanNa = (val) => {
      const s = String(val ?? "").trim();
      return !s || /^(n\/a|na|none|-|—)$/i.test(s) ? "" : s;
    };

    const rawBranch = String(
      pickField(raw, ["branch", "Branch", "Department", "department"], normMap) ||
        "Computer Science"
    ).trim();
    const branch =
      rawBranch === "Artificial Intelligence & Machine Learni"
        ? "Artificial Intelligence & Machine Learning"
        : rawBranch;

    const rawHostel = String(
      pickField(raw, ["hostelStatus", "Hostel Status", "hostel_status"], normMap) || ""
    ).trim();
    const hostelStatus =
      rawHostel === "Hosteller" ? "Hostel Resident" : rawHostel || "Day Scholar";

    const idVal = pickField(raw, ["id", "ID", "Id"], normMap);
    const backlogsVal = pickField(
      raw,
      ["backlogs", "Active Backlogs", "activeBacklogs"],
      normMap
    );
    const cgpaVal = pickField(raw, ["cgpa", "CGPA"], normMap);
    const attVal = pickField(
      raw,
      ["attendance", "Attendance (%)", "Attendance %", "Attendance"],
      normMap
    );
    const classesHeldVal = pickField(raw, ["classesHeld", "Classes Held"], normMap);
    const classesAttVal = pickField(
      raw,
      ["classesAttended", "Classes Attended"],
      normMap
    );
    const totalFeeVal = pickField(raw, ["totalFee", "Total Fee"], normMap);
    const paidVal = pickField(raw, ["paidAmount", "Paid Amount"], normMap);
    const balVal = pickField(raw, ["balanceDue", "Balance Due"], normMap);

    return {
      ...raw,
      ...(idVal !== undefined ? { id: Number(idVal) || idVal } : {}),
      admissionNo: String(
        pickField(raw, ["admissionNo", "Admission No", "admission_no"], normMap) || ""
      ).trim(),
      rollNo: String(
        pickField(raw, ["rollNo", "Roll No", "roll_no"], normMap) || ""
      ).trim(),
      name: String(
        pickField(raw, ["name", "Name", "Full Name", "Student Name", "fullName"], normMap) ||
          ""
      ).trim(),
      email: String(
        pickField(raw, ["email", "Email", "Email Address"], normMap) || ""
      ).trim(),
      mobile: String(
        pickField(
          raw,
          ["mobile", "Phone", "phone", "Phone Number", "Mobile", "Mobile No"],
          normMap
        ) ?? ""
      ).trim(),
      dob: String(
        pickField(raw, ["dob", "DOB", "Date of Birth"], normMap) || ""
      ).trim(),
      gender: String(pickField(raw, ["gender", "Gender"], normMap) || "Prefer not to say").trim(),
      bloodGroup: String(
        pickField(raw, ["bloodGroup", "Blood Group"], normMap) || ""
      ).trim(),
      category: String(
        pickField(raw, ["category", "Category", "Admission Category"], normMap) || "General"
      ).trim(),
      address: String(
        pickField(raw, ["address", "Address", "Residential Address"], normMap) || ""
      ).trim(),
      guardianName: String(
        pickField(raw, ["guardianName", "Guardian Name"], normMap) || ""
      ).trim(),
      guardianRelation: String(
        pickField(raw, ["guardianRelation", "Guardian Relation"], normMap) || "Guardian"
      ).trim(),
      guardianPhone: String(
        pickField(raw, ["guardianPhone", "Guardian Phone", "Guardian Mobile"], normMap) ?? ""
      ).trim(),
      branch,
      course: String(pickField(raw, ["course", "Course"], normMap) || "B.Tech").trim(),
      batch: String(pickField(raw, ["batch", "Batch"], normMap) || "").trim(),
      semester: String(pickField(raw, ["semester", "Semester"], normMap) || "Sem 1").trim(),
      admissionDate: String(
        pickField(raw, ["admissionDate", "Admission Date"], normMap) || ""
      ).trim(),
      hostelStatus,
      scholarship: String(
        pickField(raw, ["scholarship", "Scholarship"], normMap) || "None"
      ).trim(),
      backlogs: backlogsVal !== undefined ? Number(backlogsVal) || 0 : 0,
      ...(cgpaVal !== undefined ? { cgpa: Number(cgpaVal) } : {}),
      ...(attVal !== undefined ? { attendance: Number(attVal) } : {}),
      ...(classesHeldVal !== undefined ? { classesHeld: Number(classesHeldVal) } : {}),
      ...(classesAttVal !== undefined ? { classesAttended: Number(classesAttVal) } : {}),
      ...(totalFeeVal !== undefined ? { totalFee: Number(totalFeeVal) } : {}),
      ...(paidVal !== undefined ? { paidAmount: Number(paidVal) } : {}),
      ...(balVal !== undefined ? { balanceDue: Number(balVal) } : {}),
      feeStatus: String(pickField(raw, ["feeStatus", "Fee Status"], normMap) || "Paid").trim(),
      lastReceiptNo: cleanNa(
        pickField(raw, ["lastReceiptNo", "Receipt No", "receiptNo"], normMap)
      ),
      paymentMode: cleanNa(
        pickField(raw, ["paymentMode", "Payment Mode"], normMap)
      ),
      remarks: String(pickField(raw, ["remarks", "Remarks"], normMap) || "").trim(),
      status: String(pickField(raw, ["status", "Status"], normMap) || "Active").trim(),
    };
  }

  function parseAndValidateJsonImport(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { ok: false, error: "Invalid JSON syntax. Please check your file." };
    }

    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.students)
        ? parsed.students
        : null;

    if (!list) {
      return {
        ok: false,
        error: "Expected a JSON array of students or { students: [...] }.",
      };
    }

    if (list.length === 0) {
      return { ok: false, error: "The selected JSON file contains 0 records." };
    }

    const validRecords = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || typeof item !== "object") {
        return { ok: false, error: `Record at index ${i} is not an object.` };
      }
      const mapped = normalizeImportedRecord(item);
      if (!mapped.name || (!mapped.email && !mapped.rollNo)) {
        return {
          ok: false,
          error: `Record at index ${i} is missing required "name" and ("email" or "rollNo").`,
        };
      }
      if (!mapped.email && mapped.rollNo) {
        mapped.email = `${mapped.rollNo.toLowerCase().replace(/[^a-z0-9]/g, "")}@campuscore.edu`;
      }
      validRecords.push(mapped);
    }

    return { ok: true, records: validRecords, format: "JSON" };
  }

  function detectCsvDelimiter(text) {
    const firstLine = String(text || "").split(/\r?\n/, 1)[0] || "";
    let commas = 0;
    let semis = 0;
    let tabs = 0;
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i += 1) {
      const ch = firstLine[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (!inQuotes) {
        if (ch === ",") commas += 1;
        else if (ch === ";") semis += 1;
        else if (ch === "\t") tabs += 1;
      }
    }
    if (tabs > commas && tabs >= semis) return "\t";
    if (semis > commas) return ";";
    return ",";
  }

  function parseCsvMatrix(rawText) {
    const clean = String(rawText || "").replace(/^\uFEFF/, "");
    const delimiter = detectCsvDelimiter(clean);
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i += 1;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => String(c || "").trim() !== ""));
  }

  function convertMatrixToStudentRecords(matrix, formatLabel) {
    if (!Array.isArray(matrix) || matrix.length < 2) {
      return {
        ok: false,
        error: `${formatLabel} file must include a header row and at least 1 student row.`,
      };
    }
    const headers = matrix[0].map((h) => String(h || "").trim());
    if (!headers.some(Boolean)) {
      return { ok: false, error: `${formatLabel} header row is empty.` };
    }

    const validRecords = [];
    for (let r = 1; r < matrix.length; r += 1) {
      const cells = matrix[r];
      if (!cells || !cells.some((v) => String(v ?? "").trim() !== "")) continue;
      const obj = {};
      headers.forEach((header, idx) => {
        if (!header) return;
        let val = cells[idx];
        if (
          typeof val === "number" &&
          /^(dob|date of birth|admission date)$/i.test(header) &&
          val > 10000 &&
          val < 70000
        ) {
          const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
          if (!Number.isNaN(dt.getTime())) {
            val = dt.toISOString().slice(0, 10);
          }
        }
        obj[header] = val;
      });
      const mapped = normalizeImportedRecord(obj);
      if (!mapped.name || (!mapped.email && !mapped.rollNo)) {
        return {
          ok: false,
          error: `Row ${r + 1} in ${formatLabel} is missing required "Name" and ("Email" or "Roll No").`,
        };
      }
      if (!mapped.email && mapped.rollNo) {
        mapped.email = `${mapped.rollNo.toLowerCase().replace(/[^a-z0-9]/g, "")}@campuscore.edu`;
      }
      validRecords.push(mapped);
    }

    if (validRecords.length === 0) {
      return { ok: false, error: `No student rows found in ${formatLabel} file.` };
    }
    return { ok: true, records: validRecords, format: formatLabel };
  }

  function parseAndValidateCsvImport(rawText) {
    const matrix = parseCsvMatrix(rawText);
    return convertMatrixToStudentRecords(matrix, "CSV");
  }

  async function inflateDeflateRaw(bytes) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("Browser does not support DecompressionStream for .xlsx files.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  async function readZipTextEntries(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocdOffset = -1;
    const minSearch = Math.max(0, u8.length - 65557);
    for (let i = u8.length - 22; i >= minSearch; i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) {
      throw new Error("Invalid .xlsx workbook (ZIP central directory missing).");
    }
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder("utf-8");
    const files = {};

    for (let idx = 0; idx < totalEntries && cdOffset + 46 <= u8.length; idx += 1) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localOffset = view.getUint32(cdOffset + 42, true);
      const entryName = decoder.decode(u8.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (
        !entryName.endsWith(".xml") &&
        !entryName.endsWith(".rels")
      ) {
        continue;
      }
      if (localOffset + 30 > u8.length || view.getUint32(localOffset, true) !== 0x04034b50) {
        continue;
      }
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const compSlice = u8.subarray(dataStart, dataStart + compSize);

      let rawBytes;
      if (method === 0) {
        rawBytes = compSlice;
      } else if (method === 8) {
        rawBytes = await inflateDeflateRaw(compSlice);
      } else {
        continue;
      }
      files[entryName] = decoder.decode(rawBytes);
    }
    return files;
  }

  function decodeXmlEntities(str) {
    return String(str || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&amp;/g, "&");
  }

  function colLettersToIndex(ref) {
    const letters = String(ref || "").replace(/[^A-Z]/gi, "").toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i += 1) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  }

  function extractSharedStrings(xml) {
    if (!xml) return [];
    const list = [];
    const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
    let m;
    while ((m = siRegex.exec(xml)) !== null) {
      const inner = m[1].replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/gi, "");
      let text = "";
      const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
      let tm;
      while ((tm = tRegex.exec(inner)) !== null) {
        text += decodeXmlEntities(tm[1]);
      }
      list.push(text);
    }
    return list;
  }

  function extractSheetMatrix(sheetXml, sharedStrings) {
    const matrix = [];
    const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
    let rm;
    while ((rm = rowRegex.exec(sheetXml)) !== null) {
      const rowXml = rm[1];
      const rowValues = [];
      let fallbackCol = 0;
      const cellRegex = /<c\b([^>]*?)\/>|<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
      let cm;
      while ((cm = cellRegex.exec(rowXml)) !== null) {
        const isSelfClosing = cm[1] !== undefined;
        const attrs = isSelfClosing ? cm[1] : cm[2] || "";
        const body = isSelfClosing ? "" : cm[3] || "";
        const refMatch = attrs.match(/\br="([^"]+)"/i);
        const typeMatch = attrs.match(/\bt="([^"]+)"/i);
        const colIdx = refMatch ? colLettersToIndex(refMatch[1]) : fallbackCol;
        fallbackCol = colIdx + 1;

        if (isSelfClosing) {
          rowValues[colIdx] = "";
          continue;
        }

        const cellType = typeMatch ? typeMatch[1] : "";
        let value = "";
        if (cellType === "inlineStr") {
          const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
          let tm;
          while ((tm = tRegex.exec(body)) !== null) {
            value += decodeXmlEntities(tm[1]);
          }
        } else {
          const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
          const rawV = vMatch ? decodeXmlEntities(vMatch[1]) : "";
          if (cellType === "s") {
            value = sharedStrings[Number(rawV)] ?? "";
          } else if (cellType === "b") {
            value = rawV === "1" ? "TRUE" : "FALSE";
          } else if (cellType === "str" || cellType === "e") {
            value = rawV;
          } else if (rawV !== "" && !Number.isNaN(Number(rawV))) {
            value = Number(rawV);
          } else {
            value = rawV;
          }
        }
        rowValues[colIdx] = value;
      }
      if (rowValues.some((v) => String(v ?? "").trim() !== "")) {
        matrix.push(rowValues);
      }
    }
    return matrix;
  }

  async function parseAndValidateXlsxImport(arrayBuffer) {
    try {
      const entries = await readZipTextEntries(arrayBuffer);
      const entryKeys = Object.keys(entries);
      const sharedStringsKey = entryKeys.find(
        (k) => k.toLowerCase() === "xl/sharedstrings.xml"
      );
      const sharedStrings = extractSharedStrings(
        sharedStringsKey ? entries[sharedStringsKey] : ""
      );
      let sheetPath = entryKeys.find(
        (k) => k.toLowerCase() === "xl/worksheets/sheet1.xml"
      );
      if (!sheetPath) {
        sheetPath = entryKeys
          .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
          .sort()[0];
      }
      const sheetXml = sheetPath ? entries[sheetPath] : "";
      if (!sheetXml) {
        return { ok: false, error: "Could not find a worksheet inside the .xlsx file." };
      }
      const matrix = extractSheetMatrix(sheetXml, sharedStrings);
      return convertMatrixToStudentRecords(matrix, "Excel (.xlsx)");
    } catch (err) {
      return {
        ok: false,
        error: err?.message || "Could not read this .xlsx Excel file. Try saving as .xlsx or .csv.",
      };
    }
  }

  function parseHtmlOrXmlTableXls(text) {
    const clean = String(text || "");
    if (/<tr\b/i.test(clean)) {
      const matrix = [];
      const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
      let tr;
      while ((tr = trRegex.exec(clean)) !== null) {
        const row = [];
        const tdRegex = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;
        let td;
        while ((td = tdRegex.exec(tr[1])) !== null) {
          row.push(decodeXmlEntities(td[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()));
        }
        if (row.some(Boolean)) matrix.push(row);
      }
      return convertMatrixToStudentRecords(matrix, "Excel (.xls)");
    }
    if (/<Row\b/i.test(clean)) {
      const matrix = [];
      const rowRegex = /<Row\b[^>]*>([\s\S]*?)<\/Row>/gi;
      let r;
      while ((r = rowRegex.exec(clean)) !== null) {
        const row = [];
        const cellRegex = /<Data\b[^>]*>([\s\S]*?)<\/Data>/gi;
        let c;
        while ((c = cellRegex.exec(r[1])) !== null) {
          row.push(decodeXmlEntities(c[1].trim()));
        }
        if (row.some(Boolean)) matrix.push(row);
      }
      return convertMatrixToStudentRecords(matrix, "Excel (.xls)");
    }
    return {
      ok: false,
      error: "Legacy binary .xls is not supported directly. Please Save As .xlsx or .csv in Excel and upload again.",
    };
  }

  async function parseImportFile(fileName, content) {
    const lower = String(fileName || "").toLowerCase();
    if (lower.endsWith(".json")) {
      const text =
        content instanceof ArrayBuffer
          ? new TextDecoder("utf-8").decode(content)
          : String(content || "");
      return parseAndValidateJsonImport(text);
    }
    if (lower.endsWith(".csv")) {
      const text =
        content instanceof ArrayBuffer
          ? new TextDecoder("utf-8").decode(content)
          : String(content || "");
      return parseAndValidateCsvImport(text);
    }
    if (lower.endsWith(".xlsx")) {
      if (!(content instanceof ArrayBuffer)) {
        return { ok: false, error: "Invalid binary buffer for .xlsx file." };
      }
      return parseAndValidateXlsxImport(content);
    }
    if (lower.endsWith(".xls")) {
      if (content instanceof ArrayBuffer) {
        const u8 = new Uint8Array(content);
        const isOle2 =
          u8.length >= 4 &&
          u8[0] === 0xd0 &&
          u8[1] === 0xcf &&
          u8[2] === 0x11 &&
          u8[3] === 0xe0;
        if (isOle2) {
          return {
            ok: false,
            error: "Legacy binary .xls format cannot be read offline. Please Save As .xlsx or .csv in Excel.",
          };
        }
        return parseHtmlOrXmlTableXls(new TextDecoder("utf-8").decode(u8));
      }
      return parseHtmlOrXmlTableXls(String(content || ""));
    }
    return {
      ok: false,
      error: "Unsupported file format. Upload a .json, .csv, or .xlsx file.",
    };
  }

  CampusCore.Analytics = {
    computeMetrics,
    exportStudentsCsv,
    exportAttendanceCsv,
    exportFeesCsv,
    buildWhatsAppSummary,
    exportTextReport,
    exportStudentsJson,
    normalizeImportedRecord,
    parseAndValidateJsonImport,
    parseAndValidateCsvImport,
    parseAndValidateXlsxImport,
    parseImportFile,
  };
})();
