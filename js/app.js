(() => {
  const CampusCore = (window.CampusCore = window.CampusCore || {});
  const { Store, Render, Data, Analytics } = CampusCore;

  let editingId = null;
  let rollManuallyEdited = false;
  let detailStudentId = null;
  let pendingConfirmAction = null;
  let pendingCorrectionRequest = null;
  let activePaymentStudentId = null;
  let stagedJsonRecords = null;
  let draftPhotoDataUrl = "";
  let selectedBranchColor = "indigo";
  let branchCodeManuallyEdited = false;
  let selectedAuthPortal = "admin";

  let shellEl = null;
  let searchInput = null;

  // Drawer & Modal Elements
  let studentDrawer = null;
  let studentForm = null;
  let errorBanner = null;
  let photoInput = null;
  let photoPreviewCircle = null;
  let removePhotoBtn = null;
  let addBranchPanel = null;
  let addBranchForm = null;
  let branchNameInput = null;
  let branchCodeInput = null;
  let branchFormHint = null;
  let authModal = null;
  let attCorrectionModal = null;
  let paymentModal = null;
  let receiptModal = null;
  let noticeModal = null;
  let noticeForm = null;
  let noticeError = null;
  let attHistoryModal = null;
  let loginForm = null;
  let signupForm = null;
  let loginError = null;
  let signupError = null;
  let signupRole = null;
  let signupDeptGroup = null;
  let signupRollGroup = null;
  let detailModal = null;
  let confirmModal = null;
  let jsonModal = null;
  let jsonFileInput = null;
  let jsonImportStatus = null;
  let jsonRestoreBtn = null;

  let formFields = {};
  let hintElements = {};

  function cacheDomElements() {
    shellEl = document.getElementById("app-shell");
    searchInput = document.getElementById("global-search-input");

    studentDrawer = document.getElementById("student-drawer");
    studentForm = document.getElementById("student-form");
    errorBanner = document.getElementById("form-error-banner");
    photoInput = document.getElementById("field-photo");
    photoPreviewCircle = document.getElementById("photo-preview-circle");
    removePhotoBtn = document.getElementById("remove-photo-btn");
    addBranchPanel = document.getElementById("add-branch-panel");
    addBranchForm = document.getElementById("add-branch-form");
    branchNameInput = document.getElementById("branch-name-input");
    branchCodeInput = document.getElementById("branch-code-input");
    branchFormHint = document.getElementById("branch-form-hint");
    authModal = document.getElementById("auth-modal");
    attCorrectionModal = document.getElementById("att-correction-modal");
    paymentModal = document.getElementById("payment-modal");
    receiptModal = document.getElementById("receipt-modal");
    noticeModal = document.getElementById("notice-modal");
    noticeForm = document.getElementById("notice-form");
    noticeError = document.getElementById("notice-error");
    attHistoryModal = document.getElementById("att-history-modal");
    loginForm = document.getElementById("login-form");
    signupForm = document.getElementById("signup-form");
    loginError = document.getElementById("login-error");
    signupError = document.getElementById("signup-error");
    signupRole = document.getElementById("signup-role");
    signupDeptGroup = document.getElementById("signup-dept-group");
    signupRollGroup = document.getElementById("signup-roll-group");
    detailModal = document.getElementById("detail-modal");
    confirmModal = document.getElementById("confirm-modal");
    jsonModal = document.getElementById("json-modal");
    jsonFileInput = document.getElementById("json-file-input");
    jsonImportStatus = document.getElementById("json-import-status");
    jsonRestoreBtn = document.getElementById("json-restore-btn");

    formFields = {
      name: document.getElementById("field-name"),
      admissionNo: document.getElementById("field-admissionNo"),
      rollNo: document.getElementById("field-rollNo"),
      email: document.getElementById("field-email"),
      mobile: document.getElementById("field-mobile"),
      branch: document.getElementById("field-branch"),
      course: document.getElementById("field-course"),
      batch: document.getElementById("field-batch"),
      semester: document.getElementById("field-semester"),
      status: document.getElementById("field-status"),
      feeStatus: document.getElementById("field-feeStatus"),
      cgpa: document.getElementById("field-cgpa"),
      attendance: document.getElementById("field-attendance"),
      dob: document.getElementById("field-dob"),
      gender: document.getElementById("field-gender"),
      bloodGroup: document.getElementById("field-bloodGroup"),
      category: document.getElementById("field-category"),
      address: document.getElementById("field-address"),
      admissionDate: document.getElementById("field-admissionDate"),
      hostelStatus: document.getElementById("field-hostelStatus"),
      scholarship: document.getElementById("field-scholarship"),
      backlogs: document.getElementById("field-backlogs"),
      totalFee: document.getElementById("field-totalFee"),
      remarks: document.getElementById("field-remarks"),
      guardianName: document.getElementById("field-guardianName"),
      guardianRelation: document.getElementById("field-guardianRelation"),
      guardianPhone: document.getElementById("field-guardianPhone"),
    };

    hintElements = {
      name: document.getElementById("hint-name"),
      admissionNo: document.getElementById("hint-admissionNo"),
      rollNo: document.getElementById("hint-rollNo"),
      email: document.getElementById("hint-email"),
      mobile: document.getElementById("hint-mobile"),
      branch: document.getElementById("hint-branch"),
      course: document.getElementById("hint-course"),
      batch: document.getElementById("hint-batch"),
      semester: document.getElementById("hint-semester"),
      status: document.getElementById("hint-status"),
      feeStatus: document.getElementById("hint-feeStatus"),
      cgpa: document.getElementById("hint-cgpa"),
      attendance: document.getElementById("hint-attendance"),
      guardianName: document.getElementById("hint-guardianName"),
      guardianRelation: document.getElementById("hint-guardianRelation"),
      guardianPhone: document.getElementById("hint-guardianPhone"),
    };
  }

  function isDrawerOpen() {
    return studentDrawer.classList.contains("is-open");
  }

  function closeMobileSidebar() {
    shellEl.classList.remove("mobile-sidebar-open");
  }

  const CAMERA_ICON_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`;

  function updatePhotoPreview(dataUrl) {
    if (!photoPreviewCircle) return;
    if (dataUrl) {
      photoPreviewCircle.innerHTML = `<img src="${dataUrl}" alt="Student photo preview" />`;
      photoPreviewCircle.classList.add("has-photo");
      if (removePhotoBtn) removePhotoBtn.hidden = false;
    } else {
      photoPreviewCircle.innerHTML = CAMERA_ICON_SVG;
      photoPreviewCircle.classList.remove("has-photo");
      if (removePhotoBtn) removePhotoBtn.hidden = true;
    }
  }

  function compressPhotoFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Selected file is not a valid image."));
        img.onload = () => {
          const size = 160;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - minSide) / 2);
          const sy = Math.max(0, (img.height - minSide) / 2);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function setAuthPortal(portal = "admin") {
    const nextPortal =
      portal === "teacher" || portal === "student" ? portal : "admin";
    selectedAuthPortal = nextPortal;

    const picker = document.getElementById("auth-role-picker");
    if (picker) {
      picker.querySelectorAll("[data-auth-portal]").forEach((btn) => {
        const active = btn.dataset.authPortal === nextPortal;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }

    const signupCollegeNameGroup = document.getElementById("signup-college-name-group");
    const signupCollegeHint = document.getElementById("signup-college-hint");
    if (signupRole) signupRole.value = nextPortal;
    if (signupCollegeNameGroup) signupCollegeNameGroup.hidden = nextPortal !== "admin";
    if (signupDeptGroup) signupDeptGroup.hidden = nextPortal !== "teacher";
    if (signupRollGroup) signupRollGroup.hidden = nextPortal !== "student";
    if (signupCollegeHint) {
      signupCollegeHint.textContent =
        nextPortal === "admin"
          ? "Registers a brand-new isolated portal for your college. Once an Admin exists for a College Code, extra admins must be added inside Admin Console."
          : `Enter the exact College Code shared by your College Admin so your ${nextPortal} account connects only to your college.`;
    }

    const portalSub = document.getElementById("auth-portal-subtitle");
    if (portalSub) {
      portalSub.textContent =
        nextPortal === "admin"
          ? "Sign in or register for the Admin Portal (full campus control)."
          : nextPortal === "teacher"
            ? "Sign in or register for your Department Teacher Portal."
            : "Sign in or register for your personal Student Portal.";
    }

    if (loginError) loginError.hidden = true;
    if (signupError) signupError.hidden = true;
  }

  function syncSignupCollegeBranches() {
    const codeInput = document.getElementById("signup-college-code");
    const deptSel = document.getElementById("signup-department");
    if (!deptSel || !codeInput) return;
    const branches = Store.getBranchesForCollegeCode(codeInput.value);
    const prev = deptSel.value;
    deptSel.innerHTML = [
      ...branches.map(
        (b) => `<option value="${b.name.replace(/"/g, "&quot;")}">${b.name}</option>`
      ),
      `<option value="All">All Departments</option>`,
    ].join("");
    if (prev === "All" || branches.some((b) => b.name === prev)) {
      deptSel.value = prev;
    }
  }

  function setAuthTab(tab = "login") {
    const isLogin = tab !== "signup";
    document.getElementById("auth-tab-login").classList.toggle("active", isLogin);
    document.getElementById("auth-tab-login").setAttribute("aria-selected", String(isLogin));
    document.getElementById("auth-tab-signup").classList.toggle("active", !isLogin);
    document.getElementById("auth-tab-signup").setAttribute("aria-selected", String(!isLogin));
    loginForm.hidden = !isLogin;
    signupForm.hidden = isLogin;
    loginError.hidden = true;
    signupError.hidden = true;
  }

  function syncAuthModalState() {
    if (!authModal) return;
    const emptyNote = document.getElementById("login-empty-note");
    if (emptyNote) {
      emptyNote.hidden = Store.colleges.length > 0;
    }
  }

  const EYE_OPEN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`;

  function resetPasswordFieldVisibility(inputId) {
    const input = document.getElementById(inputId);
    if (input) input.type = "password";
    const btn = document.querySelector(`[data-toggle-password="${inputId}"]`);
    if (btn) {
      btn.innerHTML = EYE_OPEN_SVG;
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", "Show password");
      btn.title = "Show password";
    }
  }

  function openAuthModal(tab = null, portal = null) {
    const resolvedPortal = portal || selectedAuthPortal || "admin";
    const resolvedTab =
      tab || (Store.colleges.length === 0 && resolvedPortal === "admin" ? "signup" : "login");
    loginForm.reset();
    signupForm.reset();
    resetPasswordFieldVisibility("login-password");
    resetPasswordFieldVisibility("signup-password");
    [
      "login-college-code",
      "login-email",
      "login-password",
      "signup-college-code",
      "signup-college-name",
      "signup-name",
      "signup-email",
      "signup-password",
      "signup-roll-no",
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    setAuthPortal(resolvedPortal);
    syncSignupCollegeBranches();
    setAuthTab(resolvedTab);
    syncAuthModalState();
    authModal.hidden = false;
    setTimeout(() => {
      if (resolvedTab === "signup") {
        document.getElementById("signup-college-code")?.focus();
      } else {
        document.getElementById("login-college-code")?.focus();
      }
    }, 50);
  }

  function closeAuthModal() {
    if (authModal) authModal.hidden = true;
  }

  function openCorrectionModal({ student, date, prevMark, nextMark }) {
    pendingCorrectionRequest = { studentId: student.id, date, mark: nextMark };
    document.getElementById("att-correction-target").innerHTML = `
      <div class="confirm-target-name">${student.name} <span class="mono">(${student.rollNo})</span></div>
      <div class="confirm-target-roll mono">${date}: ${prevMark} &rarr; ${nextMark}</div>
    `;
    const errEl = document.getElementById("att-correction-error");
    errEl.hidden = true;
    errEl.textContent = "";
    const reasonInput = document.getElementById("att-correction-reason");
    reasonInput.value = "";
    attCorrectionModal.hidden = false;
    setTimeout(() => reasonInput.focus(), 50);
  }

  function closeCorrectionModal() {
    if (attCorrectionModal) attCorrectionModal.hidden = true;
    pendingCorrectionRequest = null;
  }

  function openPaymentModal(studentId) {
    if (!Store.getPermissions().canEditFees) {
      Render.showToast("Only Admins can record fee payments.", "warning");
      return;
    }
    const student = Store.getById(studentId);
    if (!student) return;
    if ((student.balanceDue || 0) <= 0) {
      Render.showToast(`${student.name}'s fees are already settled.`, "info");
      return;
    }
    activePaymentStudentId = student.id;
    document.getElementById("payment-student-meta").innerHTML = `
      <div class="confirm-target-name">${student.name} <span class="mono">(${student.rollNo})</span></div>
      <div class="confirm-target-roll">${student.branch} &bull; ${student.semester}</div>
    `;
    document.getElementById("payment-summary-strip").innerHTML = `
      <div class="payment-stat-item">
        <span class="detail-stat-label">Total Fee</span>
        <span class="detail-stat-val mono">&#8377;${student.totalFee.toLocaleString("en-IN")}</span>
      </div>
      <div class="payment-stat-item">
        <span class="detail-stat-label">Paid</span>
        <span class="detail-stat-val mono" style="color:var(--pill-emerald-text);">&#8377;${student.paidAmount.toLocaleString("en-IN")}</span>
      </div>
      <div class="payment-stat-item">
        <span class="detail-stat-label">Balance Due</span>
        <span class="detail-stat-val mono" style="color:var(--pill-rose-text);">&#8377;${student.balanceDue.toLocaleString("en-IN")}</span>
      </div>
    `;
    const errEl = document.getElementById("payment-error");
    errEl.hidden = true;
    errEl.textContent = "";
    const amtInput = document.getElementById("payment-amount-input");
    amtInput.max = String(student.balanceDue);
    amtInput.value = String(student.balanceDue);
    document.getElementById("payment-mode-select").value =
      student.paymentMode || "UPI";
    document.getElementById("payment-note-input").value = "";
    paymentModal.hidden = false;
    setTimeout(() => {
      amtInput.focus();
      amtInput.select();
    }, 50);
  }

  function closePaymentModal() {
    if (paymentModal) paymentModal.hidden = true;
    activePaymentStudentId = null;
  }

  function openReceiptModal(studentId) {
    const perms = Store.getPermissions();
    const isOwnStudent = perms.isStudent && Store.getLinkedStudent()?.id === Number(studentId);
    if (!perms.isStaff && !isOwnStudent) {
      Render.showToast("Sign in as Staff or the linked Student to view or print receipts.", "warning");
      return;
    }
    const student = Store.getById(studentId);
    if (!student || !student.lastReceiptNo) {
      Render.showToast("No fee receipt available yet for this student.", "info");
      return;
    }
    Render.renderReceiptModal(student);
    receiptModal.hidden = false;
  }

  function closeReceiptModal() {
    if (receiptModal) receiptModal.hidden = true;
  }

  function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function openNoticeModal() {
    const perms = Store.getPermissions();
    if (!perms.canPostNotice) {
      Render.showToast("Sign in as Teacher or Admin to post notices.", "warning");
      return;
    }
    if (noticeForm) noticeForm.reset();
    if (noticeError) {
      noticeError.hidden = true;
      noticeError.textContent = "";
    }
    const dateInput = document.getElementById("notice-date-input");
    if (dateInput) dateInput.value = getLocalTodayIso();
    const prioritySelect = document.getElementById("notice-priority-select");
    if (prioritySelect) prioritySelect.value = "Normal";
    const audienceSelect = document.getElementById("notice-audience-select");
    if (audienceSelect) {
      const dept = perms.isTeacher && perms.assignedDepartment && perms.assignedDepartment !== "All"
        ? perms.assignedDepartment
        : "All Campus";
      audienceSelect.value = Array.from(audienceSelect.options).some((o) => o.value === dept)
        ? dept
        : "All Campus";
    }
    if (noticeModal) {
      noticeModal.hidden = false;
      setTimeout(() => {
        const titleEl = document.getElementById("notice-title-input");
        if (titleEl) titleEl.focus();
      }, 50);
    }
  }

  function closeNoticeModal() {
    if (noticeModal) noticeModal.hidden = true;
  }

  function openAttendanceHistoryModal(studentId) {
    if (!Store.getPermissions().isStaff) {
      Render.showToast("Sign in as Teacher or Admin to view day-wise attendance logs.", "warning");
      return;
    }
    const history = Store.getStudentAttendanceHistory(studentId);
    if (!history) return;
    Render.renderAttendanceHistoryModal(history);
    if (attHistoryModal) attHistoryModal.hidden = false;
  }

  function closeAttendanceHistoryModal() {
    if (attHistoryModal) attHistoryModal.hidden = true;
  }

  function openStudentDrawer(student = null) {
    const perms = Store.getPermissions();
    if (!student && !perms.canAddStudent) {
      Render.showToast("Guest & Teacher accounts cannot enroll students. Login as Admin.", "warning");
      openAuthModal("login");
      return;
    }
    if (student && !Store.canEditStudentRecord(student)) {
      Render.showToast(
        perms.isGuest
          ? "Guest View — Login as Teacher or Admin to edit."
          : "Department restricted — You can only edit students in your assigned department.",
        "warning"
      );
      if (perms.isGuest) openAuthModal("login");
      return;
    }

    const teacherOnlyMode = Boolean(student && perms.isTeacher);
    const teacherNotice = document.getElementById("drawer-teacher-notice");
    const photoCard = document.getElementById("photo-upload-card");
    if (teacherNotice) teacherNotice.hidden = !teacherOnlyMode;
    if (photoCard) photoCard.hidden = teacherOnlyMode;

    Object.keys(formFields).forEach((key) => {
      const editableByTeacher = key === "cgpa" || key === "attendance";
      formFields[key].disabled = teacherOnlyMode && !editableByTeacher;
    });

    clearFormValidation();
    if (photoInput) photoInput.value = "";
    if (student) {
      editingId = student.id;
      rollManuallyEdited = true;
      draftPhotoDataUrl = student.photo || "";
      document.getElementById("student-drawer-kicker").textContent =
        teacherOnlyMode ? "Teacher Access" : "Edit Details";
      document.getElementById("student-drawer-title").textContent =
        teacherOnlyMode ? `Update ${student.name}` : `Edit ${student.name}`;
      document.getElementById("submit-student-btn").textContent =
        teacherOnlyMode ? "Save Metrics" : "Save Changes";

      formFields.name.value = student.name;
      formFields.admissionNo.value =
        student.admissionNo || Data.generateAdmissionNo(Store.students);
      formFields.rollNo.value = student.rollNo;
      formFields.email.value = student.email;
      formFields.mobile.value = student.mobile;
      formFields.branch.value = student.branch;
      formFields.course.value = student.course;
      formFields.batch.value = student.batch;
      formFields.semester.value = student.semester || "Sem 6";
      formFields.status.value =
        student.status === "Archived"
          ? student.previousStatus || "Active"
          : student.status;
      formFields.feeStatus.value = student.feeStatus || "Paid";
      formFields.cgpa.value = student.cgpa;
      formFields.attendance.value = student.attendance;
      formFields.dob.value = student.dob || "";
      formFields.gender.value = student.gender || "Prefer not to say";
      formFields.bloodGroup.value = student.bloodGroup || "";
      formFields.category.value = student.category || "General";
      formFields.address.value = student.address || "";
      formFields.admissionDate.value = student.admissionDate || "";
      formFields.hostelStatus.value = student.hostelStatus || "Day Scholar";
      formFields.scholarship.value = student.scholarship || "None";
      formFields.backlogs.value = String(student.backlogs ?? 0);
      formFields.totalFee.value = String(student.totalFee ?? Store.settings.defaultTotalFee);
      formFields.remarks.value = student.remarks || "";
      formFields.guardianName.value = student.guardianName || "";
      formFields.guardianRelation.value = student.guardianRelation || "Father";
      formFields.guardianPhone.value = student.guardianPhone || "";
    } else {
      editingId = null;
      rollManuallyEdited = false;
      draftPhotoDataUrl = "";
      document.getElementById("student-drawer-kicker").textContent =
        "New Admission";
      document.getElementById("student-drawer-title").textContent =
        "Add Student";
      document.getElementById("submit-student-btn").textContent =
        "Add Student";

      studentForm.reset();
      const branches = Data.getBranches();
      formFields.branch.value =
        branches[0]?.name || "Computer Science";
      formFields.course.value = "B.Tech";
      formFields.batch.value = "2022-2026";
      formFields.semester.value = "Sem 6";
      formFields.status.value = "Active";
      formFields.feeStatus.value = "Paid";
      formFields.cgpa.value = "8.50";
      formFields.attendance.value = "90";
      formFields.gender.value = "Prefer not to say";
      formFields.category.value = "General";
      formFields.hostelStatus.value = "Day Scholar";
      formFields.scholarship.value = "None";
      formFields.backlogs.value = "0";
      formFields.admissionDate.value = getLocalTodayIso();
      formFields.totalFee.value = String(Store.settings?.defaultTotalFee || 85000);
      formFields.guardianRelation.value = "Father";
      formFields.admissionNo.value = Data.generateAdmissionNo(Store.students);
      formFields.rollNo.value = Data.generateRollNo(
        formFields.branch.value,
        formFields.batch.value,
        Store.students
      );
    }

    updatePhotoPreview(draftPhotoDataUrl);
    studentDrawer.classList.add("is-open");
    studentDrawer.setAttribute("aria-hidden", "false");
    setTimeout(() => formFields.name.focus(), 60);
  }

  function closeStudentDrawer() {
    studentDrawer.classList.remove("is-open");
    studentDrawer.setAttribute("aria-hidden", "true");
    editingId = null;
  }

  function openDetailModal(id) {
    const perms = Store.getPermissions();
    const student = Store.getById(id);
    if (!student) return;
    if (perms.isStudent && Store.getLinkedStudent()?.id !== student.id) {
      Render.showToast("Students can only view their own academic record.", "warning");
      return;
    }
    detailStudentId = student.id;
    Render.renderDetailModal(student);
    detailModal.hidden = false;
  }

  function closeDetailModal() {
    detailModal.hidden = true;
    detailStudentId = null;
  }

  function openConfirmModal({
    title,
    message,
    confirmLabel,
    studentTarget = null,
    onConfirm,
  }) {
    document.getElementById("confirm-modal-title").textContent = title;
    document.getElementById("confirm-modal-message").textContent = message;
    document.getElementById("confirm-accept-btn").textContent = confirmLabel;

    const targetBox = document.getElementById("confirm-student-target");
    if (studentTarget) {
      document.getElementById("confirm-target-name").textContent =
        studentTarget.name;
      document.getElementById("confirm-target-roll").textContent =
        studentTarget.rollNo;
      targetBox.hidden = false;
    } else {
      targetBox.hidden = true;
    }

    pendingConfirmAction = onConfirm;
    confirmModal.hidden = false;
  }

  function closeConfirmModal() {
    confirmModal.hidden = true;
    pendingConfirmAction = null;
  }

  function openJsonModal() {
    if (!Store.getPermissions().canImportJson) {
      Render.showToast("Only Admins can access Excel / JSON Import & Backup.", "warning");
      return;
    }
    stagedJsonRecords = null;
    jsonFileInput.value = "";
    document.getElementById("json-file-label").textContent =
      "Choose .xlsx, .csv, or .json file…";
    jsonImportStatus.hidden = true;
    jsonImportStatus.textContent = "";
    jsonImportStatus.className = "json-import-status";
    jsonRestoreBtn.disabled = true;
    jsonModal.hidden = false;
  }

  function closeJsonModal() {
    jsonModal.hidden = true;
    stagedJsonRecords = null;
  }

  function clearFormValidation() {
    errorBanner.hidden = true;
    errorBanner.textContent = "";
    Object.keys(formFields).forEach((key) => {
      formFields[key].classList.remove("input-invalid", "input-valid");
      if (hintElements[key]) {
        hintElements[key].textContent = "";
        hintElements[key].classList.remove("error", "valid");
      }
    });
  }

  function setFieldFeedback(key, isValid, message = "") {
    const field = formFields[key];
    const hint = hintElements[key];
    if (!field || !hint) return;

    field.classList.toggle("input-invalid", !isValid);
    field.classList.toggle("input-valid", isValid && Boolean(message));
    hint.textContent = message;
    hint.classList.toggle("error", !isValid && Boolean(message));
    hint.classList.toggle("valid", isValid && Boolean(message));
  }

  function validateField(key, { showValidHint = false } = {}) {
    const rawVal = formFields[key].value;
    const val = rawVal.trim();

    switch (key) {
      case "name": {
        if (val.length < 2) {
          setFieldFeedback(
            key,
            false,
            "Enter full name (at least 2 characters)."
          );
          return false;
        }
        setFieldFeedback(key, true, showValidHint ? "Looks good." : "");
        return true;
      }

      case "admissionNo": {
        if (!val) {
          setFieldFeedback(key, false, "Admission No is required.");
          return false;
        }
        const dup = Store.students.find(
          (s) =>
            String(s.admissionNo || "").toLowerCase() === val.toLowerCase() &&
            s.id !== editingId
        );
        if (dup) {
          setFieldFeedback(
            key,
            false,
            `Already assigned to ${dup.name}.`
          );
          return false;
        }
        setFieldFeedback(key, true, showValidHint ? "Unique Admission No." : "");
        return true;
      }

      case "rollNo": {
        if (!val) {
          setFieldFeedback(key, false, "Roll No is required.");
          return false;
        }
        const dup = Store.students.find(
          (s) =>
            s.rollNo.toLowerCase() === val.toLowerCase() && s.id !== editingId
        );
        if (dup) {
          setFieldFeedback(
            key,
            false,
            `Already assigned to ${dup.name}.`
          );
          return false;
        }
        setFieldFeedback(key, true, showValidHint ? "Unique Roll No." : "");
        return true;
      }

      case "email": {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          setFieldFeedback(
            key,
            false,
            "Enter a valid email (e.g. name@college.edu)."
          );
          return false;
        }
        const dup = Store.students.find(
          (s) =>
            s.email.toLowerCase() === val.toLowerCase() && s.id !== editingId
        );
        if (dup) {
          setFieldFeedback(
            key,
            false,
            `Email already used by ${dup.name}.`
          );
          return false;
        }
        setFieldFeedback(key, true, showValidHint ? "Valid unique email." : "");
        return true;
      }

      case "mobile": {
        const digits = val.replace(/\D/g, "");
        if (!/^\d{10}$/.test(digits) || digits !== val) {
          setFieldFeedback(
            key,
            false,
            `Enter a valid 10-digit mobile number (${digits.length}/10 digits).`
          );
          return false;
        }
        setFieldFeedback(
          key,
          true,
          showValidHint ? "10-digit mobile verified." : ""
        );
        return true;
      }

      case "guardianName": {
        if (val.length < 2) {
          setFieldFeedback(key, false, "Enter guardian's full name.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "guardianRelation": {
        if (!val) {
          setFieldFeedback(key, false, "Select relation.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "guardianPhone": {
        const digits = val.replace(/\D/g, "");
        if (!/^\d{10}$/.test(digits) || digits !== val) {
          setFieldFeedback(
            key,
            false,
            `Enter 10-digit emergency phone (${digits.length}/10 digits).`
          );
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "branch": {
        if (!val) {
          setFieldFeedback(key, false, "Please select a branch.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "course": {
        if (!val) {
          setFieldFeedback(key, false, "Please select a course.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "batch": {
        if (!/^\d{4}(\s*-\s*\d{4})?$/.test(val)) {
          setFieldFeedback(
            key,
            false,
            "Use format like 2022-2026 or 2025."
          );
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "semester": {
        if (!val) {
          setFieldFeedback(key, false, "Select current semester.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "status": {
        if (!val) {
          setFieldFeedback(key, false, "Select student status.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "feeStatus": {
        if (!val) {
          setFieldFeedback(key, false, "Select fee status.");
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      case "cgpa": {
        const num = Number(val);
        if (val === "" || !Number.isFinite(num) || num < 0 || num > 10) {
          setFieldFeedback(
            key,
            false,
            "CGPA must be between 0.00 and 10.00."
          );
          return false;
        }
        setFieldFeedback(
          key,
          true,
          showValidHint ? "Within 0.0–10.0 scale." : ""
        );
        return true;
      }

      case "attendance": {
        const num = Number(val);
        if (val === "" || !Number.isFinite(num) || num < 0 || num > 100) {
          setFieldFeedback(
            key,
            false,
            "Attendance must be between 0% and 100%."
          );
          return false;
        }
        setFieldFeedback(key, true, "");
        return true;
      }

      default:
        return true;
    }
  }

  function validateForm() {
    errorBanner.hidden = true;
    errorBanner.textContent = "";

    const keys = Object.keys(formFields);
    let firstInvalidKey = null;

    keys.forEach((key) => {
      const ok = validateField(key, { showValidHint: false });
      if (!ok && firstInvalidKey === null) {
        firstInvalidKey = key;
      }
    });

    if (firstInvalidKey !== null) {
      const hintText =
        hintElements[firstInvalidKey]?.textContent ||
        "Please fix the highlighted fields.";
      errorBanner.textContent = hintText;
      errorBanner.hidden = false;
      formFields[firstInvalidKey].focus();
      return null;
    }

    return {
      name: formFields.name.value.trim(),
      admissionNo: formFields.admissionNo.value.trim(),
      rollNo: formFields.rollNo.value.trim(),
      email: formFields.email.value.trim(),
      mobile: formFields.mobile.value.trim(),
      branch: formFields.branch.value,
      course: formFields.course.value,
      batch: formFields.batch.value.trim(),
      semester: formFields.semester.value,
      status: formFields.status.value,
      feeStatus: formFields.feeStatus.value,
      photo: draftPhotoDataUrl,
      cgpa: Number(Number(formFields.cgpa.value).toFixed(2)),
      attendance: Math.round(Number(formFields.attendance.value)),
      dob: formFields.dob.value,
      gender: formFields.gender.value,
      bloodGroup: formFields.bloodGroup.value,
      category: formFields.category.value,
      address: formFields.address.value.trim(),
      admissionDate: formFields.admissionDate.value,
      hostelStatus: formFields.hostelStatus.value,
      scholarship: formFields.scholarship.value,
      backlogs: Math.max(0, Math.round(Number(formFields.backlogs.value) || 0)),
      totalFee: Math.max(1000, Math.round(Number(formFields.totalFee.value) || Store.settings?.defaultTotalFee || 85000)),
      remarks: formFields.remarks.value.trim(),
      guardianName: formFields.guardianName.value.trim(),
      guardianRelation: formFields.guardianRelation.value,
      guardianPhone: formFields.guardianPhone.value.trim(),
    };
  }

  function requestArchiveStudent(id) {
    if (!Store.getPermissions().canArchiveStudent) {
      Render.showToast("Only Admins can archive student records.", "warning");
      return;
    }
    const student = Store.getById(id);
    if (!student || student.status === "Archived") return;

    openConfirmModal({
      title: "Archive Student Record",
      message:
        "This student will be moved to the Archived view and excluded from active totals. You can restore this record anytime.",
      confirmLabel: "Archive Student",
      studentTarget: {
        name: student.name,
        rollNo: `${student.rollNo} · ${student.admissionNo || ""}`,
      },
      onConfirm: () => {
        const archived = Store.archiveStudent(student.id);
        if (!archived) return;
        if (detailStudentId === student.id) closeDetailModal();

        Render.showToast(
          `Archived — ${archived.name} (${archived.rollNo})`,
          "info",
          {
            duration: 5000,
            actionLabel: "Restore",
            onAction: () => {
              const restored = Store.restoreArchivedStudent(archived.id);
              if (restored) {
                Render.showToast(
                  `Restored ${restored.name} (${restored.rollNo})`,
                  "success"
                );
              }
            },
          }
        );
      },
    });
  }

  function requestPermanentDeleteStudent(id) {
    if (!Store.getPermissions().canDeleteStudent) {
      Render.showToast("Only Admins can permanently delete archived records.", "warning");
      return;
    }
    const student = Store.getById(id);
    if (!student || student.status !== "Archived") {
      Render.showToast("Only Archived students can be deleted permanently.", "warning");
      return;
    }

    openConfirmModal({
      title: "Delete Archived Record Permanently",
      message:
        "This archived record will be permanently erased from local storage and cannot be undone.",
      confirmLabel: "Delete Permanently",
      studentTarget: {
        name: student.name,
        rollNo: `${student.rollNo} · ${student.admissionNo || ""}`,
      },
      onConfirm: () => {
        const deleted = Store.permanentDeleteStudent(student.id);
        if (!deleted) return;
        if (detailStudentId === student.id) closeDetailModal();
        Render.showToast(
          `Permanently deleted — ${deleted.name} (${deleted.rollNo})`,
          "warning"
        );
      },
    });
  }

  function bindEvents() {
    // Front Page & Portal Sign In / Sign Out Controls
    const landingAuthBtn = document.getElementById("landing-auth-btn");
    if (landingAuthBtn) {
      landingAuthBtn.addEventListener("click", () => openAuthModal(null, "admin"));
    }
    const landingHeroSigninBtn = document.getElementById("landing-hero-signin-btn");
    if (landingHeroSigninBtn) {
      landingHeroSigninBtn.addEventListener("click", () => openAuthModal(null, "admin"));
    }
    const landingThemeBtn = document.getElementById("landing-theme-btn");
    if (landingThemeBtn) {
      landingThemeBtn.addEventListener("click", () => Store.toggleTheme());
    }
    document.querySelectorAll("[data-portal-auth]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openAuthModal(null, btn.dataset.portalAuth);
      });
    });

    const topbarSignoutBtn = document.getElementById("topbar-signout-btn");
    if (topbarSignoutBtn) {
      topbarSignoutBtn.addEventListener("click", () => {
        Store.logout();
        if (!detailModal.hidden) closeDetailModal();
        if (isDrawerOpen()) closeStudentDrawer();
        Render.showToast("Signed out — returned to CampusCore front page", "info");
      });
    }

    document
      .getElementById("auth-status-btn")
      .addEventListener("click", () => {
        if (Store.getPermissions().isGuest) {
          openAuthModal("login", "admin");
        }
      });
    document
      .getElementById("close-auth-modal")
      .addEventListener("click", closeAuthModal);
    authModal.addEventListener("click", (e) => {
      if (e.target === authModal) closeAuthModal();
    });

    const authRolePicker = document.getElementById("auth-role-picker");
    if (authRolePicker) {
      authRolePicker.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-auth-portal]");
        if (!btn) return;
        setAuthPortal(btn.dataset.authPortal);
      });
    }

    document
      .getElementById("auth-tab-login")
      .addEventListener("click", () => setAuthTab("login"));
    document
      .getElementById("auth-tab-signup")
      .addEventListener("click", () => setAuthTab("signup"));
    if (signupRole) {
      signupRole.addEventListener("change", (e) => {
        setAuthPortal(e.target.value);
      });
    }

    const loginCodeInput = document.getElementById("login-college-code");
    if (loginCodeInput) {
      loginCodeInput.addEventListener("input", (e) => {
        const cleaned = Store.normalizeCollegeCode(e.target.value);
        if (e.target.value !== cleaned) e.target.value = cleaned;
      });
    }

    const signupCodeInput = document.getElementById("signup-college-code");
    if (signupCodeInput) {
      signupCodeInput.addEventListener("input", (e) => {
        const cleaned = Store.normalizeCollegeCode(e.target.value);
        if (e.target.value !== cleaned) e.target.value = cleaned;
        syncSignupCollegeBranches();
      });
    }

    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      loginError.hidden = true;
      const res = Store.login({
        collegeCode: document.getElementById("login-college-code")?.value || "",
        email: document.getElementById("login-email").value,
        password: document.getElementById("login-password").value,
        expectedRole: selectedAuthPortal,
      });
      if (!res.ok) {
        loginError.textContent = res.error;
        loginError.hidden = false;
        return;
      }
      closeAuthModal();
      const dept =
        res.session.role === "teacher" && res.session.department !== "All"
          ? ` · ${res.session.department}`
          : "";
      Render.showToast(
        `Signed in to ${res.session.collegeCode} as ${res.session.name} (${res.session.role.toUpperCase()}${dept})`,
        "success"
      );
    });

    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      signupError.hidden = true;
      const res = Store.signUp({
        collegeCode: document.getElementById("signup-college-code")?.value || "",
        collegeName: document.getElementById("signup-college-name")?.value || "",
        name: document.getElementById("signup-name").value,
        email: document.getElementById("signup-email").value,
        password: document.getElementById("signup-password").value,
        role: selectedAuthPortal,
        department: document.getElementById("signup-department").value,
        rollNo: document.getElementById("signup-roll-no")?.value || "",
      });
      if (!res.ok) {
        signupError.textContent = res.error;
        signupError.hidden = false;
        return;
      }
      closeAuthModal();
      Render.showToast(
        `College portal ready (${res.session.collegeCode}) — signed in as ${res.session.name}`,
        "success"
      );
    });

    // Delegated Password Show / Hide Eye Toggle (Login, Signup, Admin Add Account)
    document.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest("[data-toggle-password]");
      if (!toggleBtn) return;
      const targetId = toggleBtn.dataset.togglePassword;
      const input = document.getElementById(targetId);
      if (!input) return;
      const willShow = input.type === "password";
      input.type = willShow ? "text" : "password";
      toggleBtn.innerHTML = willShow ? EYE_OFF_SVG : EYE_OPEN_SVG;
      toggleBtn.setAttribute("aria-pressed", String(willShow));
      toggleBtn.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
      toggleBtn.title = willShow ? "Hide password" : "Show password";
    });

    // Staff Portal Open / Sign Out & Admin Return delegates
    document.addEventListener("click", (e) => {
      const exitAdminBtn = e.target.closest("[data-exit-admin-access]");
      if (exitAdminBtn) {
        const res = Store.exitAdminAccessView();
        if (res.ok) {
          Render.showToast("Returned to Admin Console", "success");
        }
        return;
      }

      const logoutEl = e.target.closest("[data-auth-logout]");
      if (logoutEl) {
        Store.logout();
        if (!detailModal.hidden && detailStudentId !== null) {
          const st = Store.getById(detailStudentId);
          if (st) Render.renderDetailModal(st);
        }
        Render.showToast("Signed out — switched to Guest Mode", "info");
        return;
      }

      const openAuthEl = e.target.closest("[data-open-auth]");
      if (openAuthEl) {
        if (!detailModal.hidden) closeDetailModal();
        openAuthModal("login");
      }
    });

    // Sidebar Collapse & Mobile Drawer
    document
      .getElementById("sidebar-collapse-btn")
      .addEventListener("click", () => Store.toggleSidebar());

    document
      .getElementById("mobile-menu-btn")
      .addEventListener("click", () =>
        shellEl.classList.add("mobile-sidebar-open")
      );

    document
      .getElementById("sidebar-backdrop")
      .addEventListener("click", closeMobileSidebar);

    // Compact Mobile Header: Expandable Search & 3-Dots Overflow Menu
    const topbarEl = document.getElementById("topbar");
    const topbarRightEl = document.getElementById("topbar-right");
    const mobileMoreBtn = document.getElementById("mobile-more-btn");
    const mobileSearchTrigger = document.getElementById("mobile-search-trigger");
    const mobileSearchClose = document.getElementById("mobile-search-close");

    const closeMobileMoreMenu = () => {
      if (topbarRightEl) topbarRightEl.classList.remove("is-mobile-open");
      if (mobileMoreBtn) mobileMoreBtn.setAttribute("aria-expanded", "false");
    };

    const openMobileSearch = () => {
      closeMobileMoreMenu();
      if (topbarEl) topbarEl.classList.add("mobile-search-open");
      if (mobileSearchTrigger) mobileSearchTrigger.setAttribute("aria-expanded", "true");
      setTimeout(() => {
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }, 30);
    };

    const closeMobileSearch = () => {
      if (topbarEl) topbarEl.classList.remove("mobile-search-open");
      if (mobileSearchTrigger) mobileSearchTrigger.setAttribute("aria-expanded", "false");
    };

    if (mobileMoreBtn && topbarRightEl) {
      mobileMoreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeMobileSearch();
        const willOpen = !topbarRightEl.classList.contains("is-mobile-open");
        topbarRightEl.classList.toggle("is-mobile-open", willOpen);
        mobileMoreBtn.setAttribute("aria-expanded", String(willOpen));
      });

      topbarRightEl.addEventListener("click", (e) => {
        if (e.target.closest("button")) {
          closeMobileMoreMenu();
        }
      });
    }

    if (mobileSearchTrigger) {
      mobileSearchTrigger.addEventListener("click", openMobileSearch);
    }

    if (mobileSearchClose) {
      mobileSearchClose.addEventListener("click", () => {
        closeMobileSearch();
      });
    }

    document.addEventListener("click", (e) => {
      if (
        topbarRightEl &&
        topbarRightEl.classList.contains("is-mobile-open") &&
        !topbarRightEl.contains(e.target) &&
        !(mobileMoreBtn && mobileMoreBtn.contains(e.target))
      ) {
        closeMobileMoreMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) {
        closeMobileMoreMenu();
        closeMobileSearch();
      }
    });

    // Navigation Views
    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.setActiveView(btn.dataset.view);
        closeMobileSidebar();
      });
    });

    document.getElementById("brand-home").addEventListener("click", (e) => {
      e.preventDefault();
      Store.setActiveView("overview");
      closeMobileSidebar();
    });

    // Quick view jump buttons inside cards
    document.querySelectorAll("[data-goto-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.setActiveView(btn.dataset.gotoView);
      });
    });

    // Sidebar Quick Branch Counters (event delegation)
    document
      .getElementById("sidebar-branch-counters")
      .addEventListener("click", (e) => {
        const btn = e.target.closest("[data-branch-filter]");
        if (!btn) return;
        const selected = btn.dataset.branchFilter;
        const alreadySelected =
          Store.state.activeView === "directory" &&
          Store.state.filters.branch === selected;
        Store.setFilter("branch", alreadySelected ? "" : selected);
        Store.setActiveView("directory");
        closeMobileSidebar();
      });

    document
      .getElementById("sidebar-all-branches")
      .addEventListener("click", () => {
        Store.setFilter("branch", "");
        Store.setActiveView("directory");
        closeMobileSidebar();
      });

    // Instant Real-Time Search
    searchInput.addEventListener("input", (e) => {
      Store.setFilter("search", e.target.value);
    });

    document
      .getElementById("search-clear-btn")
      .addEventListener("click", () => {
        Store.setFilter("search", "");
        searchInput.focus();
      });

    document
      .getElementById("search-context-clear")
      .addEventListener("click", () => {
        Store.setFilter("search", "");
      });

    // Theme Switcher (Light "Porcelain Prism" <-> Dark "Obsidian Aurora")
    document
      .getElementById("theme-toggle-btn")
      .addEventListener("click", (e) => {
        const opt = e.target.closest("[data-theme-opt]");
        if (opt && opt.dataset.themeOpt !== Store.state.theme) {
          Store.setTheme(opt.dataset.themeOpt);
        } else {
          Store.toggleTheme();
        }
      });

    // View Mode Switcher (Table vs Card Grid)
    document
      .getElementById("switch-table-view")
      .addEventListener("click", () => {
        Store.setViewMode("table");
        if (Store.state.activeView !== "directory") {
          Store.setActiveView("directory");
        }
      });

    document
      .getElementById("switch-card-view")
      .addEventListener("click", () => {
        Store.setViewMode("cards");
        if (Store.state.activeView !== "directory") {
          Store.setActiveView("directory");
        }
      });

    // Directory Filters & Sorting
    document
      .getElementById("filter-branch")
      .addEventListener("change", (e) => Store.setFilter("branch", e.target.value));
    document
      .getElementById("filter-course")
      .addEventListener("change", (e) => Store.setFilter("course", e.target.value));
    document
      .getElementById("filter-status")
      .addEventListener("change", (e) => Store.setFilter("status", e.target.value));
    document
      .getElementById("filter-batch")
      .addEventListener("input", (e) => Store.setFilter("batch", e.target.value));
    document
      .getElementById("sort-select")
      .addEventListener("change", (e) => Store.setFilter("sort", e.target.value));

    document
      .getElementById("clear-filters-btn")
      .addEventListener("click", () => Store.clearFilters({ includeSearch: true }));

    document
      .getElementById("status-quick-pills")
      .addEventListener("click", (e) => {
        const pill = e.target.closest("[data-status-pill]");
        if (pill) {
          Store.setFilter("status", pill.dataset.statusPill);
        }
      });

    // Audit Log Filters (Admin Only)
    document
      .getElementById("audit-search-input")
      .addEventListener("input", (e) =>
        Store.setAuditFilter("search", e.target.value)
      );
    document
      .getElementById("audit-action-filter")
      .addEventListener("change", (e) =>
        Store.setAuditFilter("action", e.target.value)
      );
    document
      .getElementById("audit-reset-btn")
      .addEventListener("click", () => {
        Store.setAuditFilter("search", "");
        Store.setAuditFilter("action", "");
      });

    // Date-Wise Attendance Filters & Mark All Present
    document
      .getElementById("att-date-picker")
      .addEventListener("change", (e) => {
        if (e.target.value) Store.setAttendanceDate(e.target.value);
      });
    document
      .getElementById("att-filter-branch")
      .addEventListener("change", (e) =>
        Store.setAttendanceFilter("branch", e.target.value)
      );
    document
      .getElementById("att-filter-batch")
      .addEventListener("input", (e) =>
        Store.setAttendanceFilter("batch", e.target.value)
      );
    document
      .getElementById("attendance-mark-all-btn")
      .addEventListener("click", () => {
        const list = Store.getAttendanceStudents();
        if (!list.length) {
          Render.showToast("No active students match the selected filter.", "warning");
          return;
        }
        const selectedDate = Store.state.attendanceFilters.date;
        const changed = Store.markAllDailyAttendance(
          list.map((s) => s.id),
          "Present",
          selectedDate
        );
        if (Store.getPermissions().isGuest) {
          Render.showToast("Guest View — Login as Teacher or Admin to mark attendance.", "warning");
          return;
        }
        Render.showToast(
          changed > 0
            ? `Marked ${changed} student${changed === 1 ? "" : "s"} Present (${selectedDate})`
            : Store.getPermissions().isTeacher
              ? `All eligible department students already marked Present (${selectedDate})`
              : `All listed students already Present for ${selectedDate}`,
          "success"
        );
      });

    // Add New Branch Form & Swatches
    const setBranchColor = (colorId) => {
      selectedBranchColor = colorId || "indigo";
      document
        .querySelectorAll("#branch-color-swatches [data-branch-color]")
        .forEach((btn) => {
          const active = btn.dataset.branchColor === selectedBranchColor;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-checked", String(active));
        });
    };

    document
      .getElementById("open-add-branch-btn")
      .addEventListener("click", () => {
        const shouldOpen = addBranchPanel.hidden;
        addBranchPanel.hidden = !shouldOpen;
        if (shouldOpen) {
          addBranchForm.reset();
          branchCodeManuallyEdited = false;
          branchFormHint.textContent = "";
          branchFormHint.className = "field-hint";
          setBranchColor("indigo");
          branchNameInput.focus();
        }
      });

    document
      .getElementById("cancel-add-branch-btn")
      .addEventListener("click", () => {
        addBranchPanel.hidden = true;
        branchFormHint.textContent = "";
        branchFormHint.className = "field-hint";
      });

    document
      .getElementById("branch-color-swatches")
      .addEventListener("click", (e) => {
        const swatch = e.target.closest("[data-branch-color]");
        if (swatch) setBranchColor(swatch.dataset.branchColor);
      });

    branchCodeInput.addEventListener("input", () => {
      branchCodeManuallyEdited = branchCodeInput.value.trim() !== "";
      branchCodeInput.value = branchCodeInput.value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 5);
      branchFormHint.textContent = "";
      branchFormHint.className = "field-hint";
    });

    branchNameInput.addEventListener("input", () => {
      branchFormHint.textContent = "";
      branchFormHint.className = "field-hint";
      if (!branchCodeManuallyEdited) {
        const words = branchNameInput.value
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        let suggested = "";
        if (words.length >= 2) {
          suggested = words
            .slice(0, 3)
            .map((w) => w[0])
            .join("");
        } else if (words.length === 1) {
          suggested = words[0].slice(0, 2);
        }
        branchCodeInput.value = suggested
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 5);
      }
    });

    addBranchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const result = Store.addBranch({
        name: branchNameInput.value,
        code: branchCodeInput.value,
        accent: selectedBranchColor,
      });
      if (!result.ok) {
        branchFormHint.textContent = result.error;
        branchFormHint.className = "field-hint is-invalid";
        branchNameInput.focus();
        return;
      }
      addBranchPanel.hidden = true;
      addBranchForm.reset();
      branchFormHint.textContent = "";
      Render.showToast(
        `Branch added — ${result.branch.name} (${result.branch.code})`,
        "success"
      );
    });

    // Fee Records Filters & Reset
    document
      .getElementById("fee-filter-branch")
      .addEventListener("change", (e) =>
        Store.setFeeFilter("branch", e.target.value)
      );
    document
      .getElementById("fee-filter-status")
      .addEventListener("change", (e) =>
        Store.setFeeFilter("feeStatus", e.target.value)
      );
    document
      .getElementById("fee-filter-semester")
      .addEventListener("change", (e) =>
        Store.setFeeFilter("semester", e.target.value)
      );
    document
      .getElementById("fee-reset-filters-btn")
      .addEventListener("click", () => {
        Store.setFeeFilter("branch", "");
        Store.setFeeFilter("feeStatus", "");
        Store.setFeeFilter("semester", "");
      });
    document
      .getElementById("empty-clear-btn")
      .addEventListener("click", () => Store.clearFilters({ includeSearch: true }));

    // Active Filter Chips One-Click Clear
    document
      .getElementById("active-filter-chips")
      .addEventListener("click", (e) => {
        const clearBtn = e.target.closest("[data-clear-filter]");
        if (!clearBtn) return;
        Store.setFilter(clearBtn.dataset.clearFilter, "");
      });

    // Clickable Column Sort Headers
    document
      .querySelector("#students-table thead")
      .addEventListener("click", (e) => {
        const sortBtn = e.target.closest("[data-sort-col]");
        if (!sortBtn) return;
        Store.toggleColumnSort(sortBtn.dataset.sortCol);
      });

    // Select All Visible Checkbox (current page)
    document
      .getElementById("select-all-checkbox")
      .addEventListener("change", () => {
        if (!Store.getPermissions().isAdmin) return;
        Store.toggleSelectAllVisible(Store.getSnapshot().paginatedStudents);
      });

    // Directory Pagination Controls
    const pageSizeSelect = document.getElementById("pagination-size-select");
    if (pageSizeSelect) {
      pageSizeSelect.addEventListener("change", (e) => {
        Store.setPageSize(e.target.value);
      });
    }
    const prevPageBtn = document.getElementById("pagination-prev-btn");
    if (prevPageBtn) {
      prevPageBtn.addEventListener("click", () => {
        const current = Store.getSnapshot().pagination.page;
        Store.setPage(current - 1);
      });
    }
    const nextPageBtn = document.getElementById("pagination-next-btn");
    if (nextPageBtn) {
      nextPageBtn.addEventListener("click", () => {
        const current = Store.getSnapshot().pagination.page;
        Store.setPage(current + 1);
      });
    }
    const pagesContainer = document.getElementById("pagination-pages");
    if (pagesContainer) {
      pagesContainer.addEventListener("click", (e) => {
        const pageBtn = e.target.closest("[data-page-num]");
        if (!pageBtn) return;
        Store.setPage(pageBtn.dataset.pageNum);
      });
    }

    // Floating Bulk Action Bar Controls
    document
      .getElementById("bulk-clear-btn")
      .addEventListener("click", () => Store.clearSelection());

    document
      .getElementById("bulk-export-btn")
      .addEventListener("click", () => {
        if (!Store.getPermissions().canExportData) {
          Render.showToast("Only Admins can export student data.", "warning");
          return;
        }
        const selected = Store.getSelectedStudents();
        if (selected.length === 0) return;
        Analytics.exportStudentsCsv(selected, "campuscore-selected");
        Render.showToast(
          `Excel (CSV) downloaded (${selected.length} selected record${selected.length === 1 ? "" : "s"})`,
          "success"
        );
      });

    document
      .getElementById("bulk-restore-btn")
      .addEventListener("click", () => {
        const selected = Store.getSelectedStudents();
        if (selected.length === 0) return;
        const restored = Store.bulkRestoreArchivedStudents(
          selected.map((s) => s.id)
        );
        if (restored.length > 0) {
          Render.showToast(
            `Restored ${restored.length} archived student${restored.length === 1 ? "" : "s"}`,
            "success"
          );
        }
      });

    document
      .getElementById("bulk-delete-btn")
      .addEventListener("click", () => {
        if (!Store.getPermissions().canArchiveStudent) {
          Render.showToast("Only Admins can archive or delete students.", "warning");
          return;
        }
        const selected = Store.getSelectedStudents();
        if (selected.length === 0) return;
        const ids = selected.map((s) => s.id);
        const isArchivedView = Store.state.filters.status === "Archived";
        const summaryTarget =
          selected.length === 1
            ? { name: selected[0].name, rollNo: selected[0].rollNo }
            : {
                name: `${selected.length} Students Selected`,
                rollNo:
                  selected
                    .slice(0, 2)
                    .map((s) => s.rollNo)
                    .join(", ") + (selected.length > 2 ? "…" : ""),
              };

        if (isArchivedView) {
          openConfirmModal({
            title: `Permanently Delete ${selected.length} Archived Student${selected.length === 1 ? "" : "s"}`,
            message: `Are you sure you want to permanently erase ${selected.length} archived record${selected.length === 1 ? "" : "s"}? This cannot be undone.`,
            confirmLabel: "Delete Permanently",
            studentTarget: summaryTarget,
            onConfirm: () => {
              const deleted = Store.bulkPermanentDeleteStudents(ids);
              if (deleted.length > 0) {
                Render.showToast(
                  `Permanently deleted ${deleted.length} archived record${deleted.length === 1 ? "" : "s"}`,
                  "warning"
                );
              }
            },
          });
        } else {
          openConfirmModal({
            title: `Archive ${selected.length} Selected Student${selected.length === 1 ? "" : "s"}`,
            message: `Move ${selected.length} selected student record${selected.length === 1 ? "" : "s"} to Archived? You can restore them anytime from the Archived view.`,
            confirmLabel: `Archive ${selected.length} Record${selected.length === 1 ? "" : "s"}`,
            studentTarget: summaryTarget,
            onConfirm: () => {
              const archived = Store.bulkArchiveStudents(ids);
              if (archived.length === 0) return;
              Render.showToast(
                `Archived ${archived.length} student record${archived.length === 1 ? "" : "s"}`,
                "info",
                {
                  duration: 5000,
                  actionLabel: "Restore",
                  onAction: () => {
                    const restored = Store.bulkRestoreArchivedStudents(
                      archived.map((s) => s.id)
                    );
                    Render.showToast(
                      `Restored ${restored.length} student record${restored.length === 1 ? "" : "s"}`,
                      "success"
                    );
                  },
                }
              );
            },
          });
        }
      });

    // CSV Export (Topbar + Directory + Analytics)
    const handleDirectoryCsvExport = () => {
      if (!Store.getPermissions().canExportData) {
        Render.showToast("Only Admins can export Excel (CSV) reports.", "warning");
        return;
      }
      const list = Store.getFilteredStudents();
      if (list.length === 0) {
        Render.showToast("No students in current view to export.", "warning");
        return;
      }
      Analytics.exportStudentsCsv(list, "campuscore-directory");
      Render.showToast(
        `Excel (CSV) downloaded (${list.length} record${list.length === 1 ? "" : "s"})`,
        "success"
      );
    };

    document
      .getElementById("topbar-export-csv-btn")
      .addEventListener("click", handleDirectoryCsvExport);

    document
      .getElementById("export-csv-btn")
      .addEventListener("click", handleDirectoryCsvExport);

    document
      .getElementById("analytics-export-btn")
      .addEventListener("click", () => {
        if (!Store.getPermissions().canExportData) {
          Render.showToast("Only Admins can export campus reports.", "warning");
          return;
        }
        if (Store.students.length === 0) {
          Render.showToast("No student records available to export.", "warning");
          return;
        }
        Analytics.exportStudentsCsv(Store.students, "campuscore-campus-report");
        Render.showToast(`Excel (CSV) downloaded (${Store.students.length} records)`, "success");
      });

    // JSON Backup & Restore Modal Controls
    document
      .getElementById("topbar-json-btn")
      .addEventListener("click", openJsonModal);
    document
      .getElementById("close-json-modal")
      .addEventListener("click", closeJsonModal);
    document
      .getElementById("json-cancel-btn")
      .addEventListener("click", closeJsonModal);
    jsonModal.addEventListener("click", (e) => {
      if (e.target === jsonModal) closeJsonModal();
    });

    document
      .getElementById("json-backup-btn")
      .addEventListener("click", () => {
        if (Store.students.length === 0) {
          Render.showToast("No student records available to backup.", "warning");
          return;
        }
        Analytics.exportStudentsJson(Store.students, "campuscore-backup");
        Render.showToast(
          `JSON backup downloaded (${Store.students.length} records)`,
          "success"
        );
      });

    jsonFileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      stagedJsonRecords = null;
      jsonRestoreBtn.disabled = true;

      if (!file) {
        document.getElementById("json-file-label").textContent =
          "Choose .xlsx, .csv, or .json file…";
        jsonImportStatus.hidden = true;
        return;
      }

      document.getElementById("json-file-label").textContent = file.name;
      const isBinaryExcel = /\.(xlsx|xls)$/i.test(file.name);
      const reader = new FileReader();
      reader.onload = async () => {
        const result = await Analytics.parseImportFile(file.name, reader.result);
        jsonImportStatus.hidden = false;
        if (!result.ok) {
          jsonImportStatus.className = "json-import-status error";
          jsonImportStatus.textContent = result.error;
          return;
        }
        stagedJsonRecords = result.records;
        jsonImportStatus.className = "json-import-status success";
        jsonImportStatus.textContent = `Ready to restore ${result.records.length} validated student record(s) from ${result.format || "file"}.`;
        jsonRestoreBtn.disabled = false;
      };
      reader.onerror = () => {
        jsonImportStatus.hidden = false;
        jsonImportStatus.className = "json-import-status error";
        jsonImportStatus.textContent = "Failed to read the selected file.";
      };
      if (isBinaryExcel) {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file);
      }
    });

    // Dedicated Admin Console: Batch, Branch & Account Management Controls
    const adminBatchSelect = document.getElementById("admin-batch-select");
    if (adminBatchSelect) {
      adminBatchSelect.addEventListener("change", () => {
        const fullMetrics = Analytics.computeMetrics(Store.students, {
          minAttendancePct: Store.settings.minAttendancePct || 75,
        });
        Render.renderAdminPanel(Store.getSnapshot(), fullMetrics);
      });
    }

    const adminBatchViewBtn = document.getElementById("admin-batch-view-btn");
    if (adminBatchViewBtn) {
      adminBatchViewBtn.addEventListener("click", () => {
        const batch = adminBatchSelect?.value;
        if (!batch) return;
        Store.setFilter("batch", batch);
        Store.setActiveView("directory");
      });
    }

    const adminBatchGradBtn = document.getElementById("admin-batch-graduate-btn");
    if (adminBatchGradBtn) {
      adminBatchGradBtn.addEventListener("click", () => {
        const batch = adminBatchSelect?.value;
        if (!batch) return;
        const count = Store.students.filter(
          (s) => s.batch === batch && s.status !== "Archived" && s.status !== "Graduated"
        ).length;
        if (count === 0) {
          Render.showToast(`No active students left to graduate in batch ${batch}.`, "info");
          return;
        }
        openConfirmModal({
          title: `Graduate Batch ${batch}`,
          message: `Mark ${count} active student(s) in batch ${batch} as Graduated alumni?`,
          confirmLabel: "Mark Graduated",
          onConfirm: () => {
            const changed = Store.markBatchGraduated(batch);
            Render.showToast(
              `Marked ${changed.length} student(s) in batch ${batch} as Graduated`,
              "success"
            );
          },
        });
      });
    }

    const adminBatchArchBtn = document.getElementById("admin-batch-archive-btn");
    if (adminBatchArchBtn) {
      adminBatchArchBtn.addEventListener("click", () => {
        const batch = adminBatchSelect?.value;
        if (!batch) return;
        const count = Store.students.filter(
          (s) => s.batch === batch && s.status !== "Archived"
        ).length;
        if (count === 0) {
          Render.showToast(`Batch ${batch} students are already archived.`, "info");
          return;
        }
        openConfirmModal({
          title: `Archive Batch ${batch}`,
          message: `Archive all ${count} non-archived student(s) in batch ${batch}? You can restore individual students later from the Archived filter.`,
          confirmLabel: "Archive Batch",
          onConfirm: () => {
            const changed = Store.archiveBatch(batch);
            Render.showToast(`Archived ${changed.length} student(s) from batch ${batch}`, "info");
          },
        });
      });
    }

    const adminBatchDeleteBtn = document.getElementById("admin-batch-delete-btn");
    if (adminBatchDeleteBtn) {
      adminBatchDeleteBtn.addEventListener("click", () => {
        const batch = adminBatchSelect?.value;
        if (!batch) return;
        const count = Store.students.filter((s) => s.batch === batch).length;
        if (count === 0) {
          Render.showToast(`No records found in batch ${batch}.`, "warning");
          return;
        }
        openConfirmModal({
          title: `Delete Batch ${batch} Permanently`,
          message: `Warning: This will permanently erase all ${count} student record(s) and attendance entries for batch ${batch}. This action cannot be undone.`,
          confirmLabel: `Delete Batch (${count})`,
          studentTarget: {
            name: `Batch ${batch}`,
            rollNo: `${count} Student Record${count === 1 ? "" : "s"}`,
          },
          onConfirm: () => {
            const removed = Store.deleteBatchPermanently(batch);
            Render.showToast(
              `Permanently deleted batch ${batch} (${removed.length} student${removed.length === 1 ? "" : "s"})`,
              "warning"
            );
          },
        });
      });
    }

    const adminOpenAddBranchBtn = document.getElementById("admin-open-add-branch-btn");
    if (adminOpenAddBranchBtn) {
      adminOpenAddBranchBtn.addEventListener("click", () => {
        Store.setActiveView("departments");
        if (addBranchPanel) {
          addBranchPanel.hidden = false;
          setTimeout(() => branchNameInput?.focus(), 60);
        }
      });
    }

    const adminAccountRoleSel = document.getElementById("admin-account-role");
    const adminAccountDeptSel = document.getElementById("admin-account-dept");
    const adminAccountRollInput = document.getElementById("admin-account-roll");
    const syncAdminAccountFormFields = () => {
      if (!adminAccountRoleSel) return;
      const role = adminAccountRoleSel.value;
      if (adminAccountDeptSel) adminAccountDeptSel.hidden = role !== "teacher";
      if (adminAccountRollInput) adminAccountRollInput.hidden = role !== "student";
    };
    if (adminAccountRoleSel) {
      syncAdminAccountFormFields();
      adminAccountRoleSel.addEventListener("change", syncAdminAccountFormFields);
    }

    const adminCreateAccountForm = document.getElementById("admin-create-account-form");
    const adminCreateAccountError = document.getElementById("admin-create-account-error");
    if (adminCreateAccountForm) {
      adminCreateAccountForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (adminCreateAccountError) adminCreateAccountError.hidden = true;
        const res = Store.createAccountByAdmin({
          name: document.getElementById("admin-account-name").value,
          email: document.getElementById("admin-account-email").value,
          password: document.getElementById("admin-account-password").value,
          role: adminAccountRoleSel ? adminAccountRoleSel.value : "teacher",
          department: adminAccountDeptSel ? adminAccountDeptSel.value : "Computer Science",
          rollNo: adminAccountRollInput ? adminAccountRollInput.value : "",
        });
        if (!res.ok) {
          if (adminCreateAccountError) {
            adminCreateAccountError.textContent = res.error;
            adminCreateAccountError.hidden = false;
          }
          return;
        }
        adminCreateAccountForm.reset();
        syncAdminAccountFormFields();
        Render.showToast(
          `Created ${res.account.role.toUpperCase()} account for ${res.account.name}`,
          "success"
        );
      });
    }

    // Campus Rules & Discipline Panel Controls (Admin add/remove, Staff/Student read)
    const addRulePanel = document.getElementById("add-rule-panel");
    const addRuleForm = document.getElementById("add-rule-form");
    const ruleFormError = document.getElementById("rule-form-error");
    const toggleAddRuleBtn = document.getElementById("toggle-add-rule-btn");
    const cancelAddRuleBtn = document.getElementById("cancel-add-rule-btn");
    if (toggleAddRuleBtn && addRulePanel) {
      toggleAddRuleBtn.addEventListener("click", () => {
        if (!Store.getPermissions().canManageCampusRules) return;
        addRulePanel.hidden = !addRulePanel.hidden;
        if (ruleFormError) ruleFormError.hidden = true;
        if (!addRulePanel.hidden) {
          setTimeout(() => document.getElementById("rule-title-input")?.focus(), 50);
        }
      });
    }
    if (cancelAddRuleBtn && addRulePanel) {
      cancelAddRuleBtn.addEventListener("click", () => {
        addRulePanel.hidden = true;
      });
    }
    if (addRuleForm) {
      addRuleForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (ruleFormError) ruleFormError.hidden = true;
        const res = Store.addCampusRule({
          title: document.getElementById("rule-title-input")?.value || "",
          category: document.getElementById("rule-category-input")?.value || "Discipline",
          audience: document.getElementById("rule-audience-input")?.value || "All Students & Faculty",
          description: document.getElementById("rule-desc-input")?.value || "",
        });
        if (!res.ok) {
          if (ruleFormError) {
            ruleFormError.textContent = res.error;
            ruleFormError.hidden = false;
          }
          return;
        }
        addRuleForm.reset();
        if (addRulePanel) addRulePanel.hidden = true;
        Render.showToast(`Published rule — ${res.rule.title}`, "success");
      });
    }

    // Dedicated Admin Console & Teacher Workspace Quick Actions
    const adminEnrollBtn = document.getElementById("admin-quick-enroll-btn");
    if (adminEnrollBtn) {
      adminEnrollBtn.addEventListener("click", () => openStudentDrawer(null));
    }
    const adminImportBtn = document.getElementById("admin-quick-import-btn");
    if (adminImportBtn) {
      adminImportBtn.addEventListener("click", openJsonModal);
    }
    const adminNoticeBtn = document.getElementById("admin-quick-notice-btn");
    if (adminNoticeBtn) {
      adminNoticeBtn.addEventListener("click", openNoticeModal);
    }
    const teacherNoticeBtn = document.getElementById("teacher-quick-notice-btn");
    if (teacherNoticeBtn) {
      teacherNoticeBtn.addEventListener("click", openNoticeModal);
    }
    const teacherMarkAllBtn = document.getElementById("teacher-mark-all-btn");
    if (teacherMarkAllBtn) {
      teacherMarkAllBtn.addEventListener("click", () => {
        const perms = Store.getPermissions();
        if (!perms.isTeacher) return;
        const dept = perms.department && perms.department !== "All" ? perms.department : "";
        const selectedDate = Store.state.attendanceFilters.date;
        const list = Store.students.filter(
          (s) => s.status !== "Archived" && s.status !== "Graduated" && (!dept || s.branch === dept)
        );
        if (!list.length) {
          Render.showToast("No active students in your department.", "warning");
          return;
        }
        const changed = Store.markAllDailyAttendance(
          list.map((s) => s.id),
          "Present",
          selectedDate
        );
        Render.showToast(
          `Marked ${changed.length} ${dept || "department"} student(s) Present for ${selectedDate}`,
          "success"
        );
      });
    }

    jsonRestoreBtn.addEventListener("click", () => {
      if (!stagedJsonRecords) return;
      const modeInput = document.querySelector(
        'input[name="json-import-mode"]:checked'
      );
      const mode = modeInput ? modeInput.value : "replace";
      const summary = Store.importStudents(stagedJsonRecords, mode);
      closeJsonModal();
      if (mode === "merge") {
        Render.showToast(
          `Merged ${summary.imported} new record(s)${summary.skipped ? ` (${summary.skipped} duplicate skipped)` : ""}`,
          "success"
        );
      } else {
        Render.showToast(
          `Restored ${summary.imported} student record(s) from JSON`,
          "success"
        );
      }
    });

    // Photo Upload & Canvas Resize (160x160 JPEG)
    photoInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        draftPhotoDataUrl = await compressPhotoFile(file);
        updatePhotoPreview(draftPhotoDataUrl);
      } catch (err) {
        Render.showToast(
          err?.message || "Could not process selected photo.",
          "warning"
        );
        photoInput.value = "";
      }
    });

    removePhotoBtn.addEventListener("click", () => {
      draftPhotoDataUrl = "";
      photoInput.value = "";
      updatePhotoPreview("");
    });

    // Enroll CTA buttons
    document
      .getElementById("enroll-student-btn")
      .addEventListener("click", () => openStudentDrawer(null));
    document
      .getElementById("empty-enroll-btn")
      .addEventListener("click", () => openStudentDrawer(null));

    // Inline Real-Time Validation on Input / Change
    Object.keys(formFields).forEach((key) => {
      const field = formFields[key];
      const evtName = field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(evtName, () => {
        if (key === "mobile" || key === "guardianPhone") {
          field.value = field.value.replace(/\D/g, "").slice(0, 10);
        }
        errorBanner.hidden = true;
        validateField(key, {
          showValidHint: [
            "email",
            "mobile",
            "cgpa",
            "rollNo",
            "admissionNo",
          ].includes(key),
        });
      });
      field.addEventListener("blur", () => {
        if (field.value.trim() !== "") {
          validateField(key, { showValidHint: false });
        }
      });
    });

    // Auto-suggest Roll No when Branch or Batch changes on new enrollment
    formFields.rollNo.addEventListener("input", () => {
      rollManuallyEdited = true;
    });
    const maybeSuggestRoll = () => {
      if (editingId !== null || rollManuallyEdited) return;
      formFields.rollNo.value = Data.generateRollNo(
        formFields.branch.value,
        formFields.batch.value,
        Store.students
      );
      validateField("rollNo", { showValidHint: false });
    };
    formFields.branch.addEventListener("change", maybeSuggestRoll);
    formFields.batch.addEventListener("input", maybeSuggestRoll);

    // Student Form Submit
    studentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const payload = validateForm();
      if (!payload) return;

      if (editingId !== null) {
        const updated = Store.updateStudent(editingId, payload);
        if (updated) {
          closeStudentDrawer();
          Render.showToast(`Details updated — ${updated.name}`, "success");
        } else {
          const msg = Store.lastError || "Permission denied for this update.";
          errorBanner.textContent = msg;
          errorBanner.hidden = false;
          Render.showToast(msg, "warning");
        }
      } else {
        const created = Store.addStudent(payload);
        if (created) {
          closeStudentDrawer();
          Render.showToast(
            `Student added — ${created.name} (${created.rollNo})`,
            "success"
          );
        } else {
          const msg = Store.lastError || "Only Admins can add new students.";
          errorBanner.textContent = msg;
          errorBanner.hidden = false;
          Render.showToast(msg, "warning");
        }
      }
    });

    // Slide-Over Drawer Close Controls
    document
      .getElementById("close-student-drawer")
      .addEventListener("click", closeStudentDrawer);
    document
      .getElementById("cancel-student-drawer")
      .addEventListener("click", closeStudentDrawer);
    studentDrawer.addEventListener("click", (e) => {
      if (e.target === studentDrawer) closeStudentDrawer();
    });

    // Detail Modal Controls
    document
      .getElementById("close-detail-modal")
      .addEventListener("click", closeDetailModal);
    document
      .getElementById("detail-close-btn")
      .addEventListener("click", closeDetailModal);
    detailModal.addEventListener("click", (e) => {
      if (e.target === detailModal) closeDetailModal();
    });
    document
      .getElementById("detail-print-btn")
      .addEventListener("click", () => {
        if (!Store.getPermissions().canPrintRecord) {
          Render.showToast("Login as Teacher or Admin to print student records.", "warning");
          return;
        }
        window.print();
      });
    document
      .getElementById("detail-edit-btn")
      .addEventListener("click", () => {
        const target = Store.getById(detailStudentId);
        closeDetailModal();
        if (target) openStudentDrawer(target);
      });
    document
      .getElementById("detail-restore-btn")
      .addEventListener("click", () => {
        if (detailStudentId === null) return;
        const restored = Store.restoreArchivedStudent(detailStudentId);
        if (restored) {
          Render.renderDetailModal(restored);
          Render.showToast(`Restored ${restored.name} (${restored.rollNo})`, "success");
        }
      });
    document
      .getElementById("detail-delete-btn")
      .addEventListener("click", (e) => {
        if (detailStudentId === null) return;
        if (e.currentTarget.dataset.mode === "permanent") {
          requestPermanentDeleteStudent(detailStudentId);
        } else {
          requestArchiveStudent(detailStudentId);
        }
      });
    document
      .getElementById("detail-auth-btn")
      .addEventListener("click", () => {
        closeDetailModal();
        openAuthModal("login");
      });

    // Confirm Modal Controls
    document
      .getElementById("close-confirm-modal")
      .addEventListener("click", closeConfirmModal);
    document
      .getElementById("confirm-cancel-btn")
      .addEventListener("click", closeConfirmModal);
    confirmModal.addEventListener("click", (e) => {
      if (e.target === confirmModal) closeConfirmModal();
    });
    document
      .getElementById("confirm-accept-btn")
      .addEventListener("click", () => {
        const fn = pendingConfirmAction;
        closeConfirmModal();
        if (typeof fn === "function") fn();
      });

    // Past-Date Attendance Correction Modal
    document
      .getElementById("close-att-correction-modal")
      .addEventListener("click", closeCorrectionModal);
    document
      .getElementById("att-correction-cancel")
      .addEventListener("click", closeCorrectionModal);
    attCorrectionModal.addEventListener("click", (e) => {
      if (e.target === attCorrectionModal) closeCorrectionModal();
    });
    document
      .getElementById("att-correction-form")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        if (!pendingCorrectionRequest) return;
        const reason = document
          .getElementById("att-correction-reason")
          .value.trim();
        const errEl = document.getElementById("att-correction-error");
        if (reason.length < 3) {
          errEl.textContent = "Please enter a brief reason (at least 3 characters).";
          errEl.hidden = false;
          return;
        }
        const req = pendingCorrectionRequest;
        const updated = Store.markDailyAttendance(
          req.studentId,
          req.mark,
          req.date,
          reason
        );
        closeCorrectionModal();
        if (updated) {
          Render.showToast(
            `${updated.name} corrected to ${req.mark} on ${req.date} (${updated.attendance}%)`,
            "info"
          );
        } else if (Store.lastError) {
          Render.showToast(Store.lastError, "warning");
        }
      });

    // Fee Payment Modal Controls
    document
      .getElementById("close-payment-modal")
      .addEventListener("click", closePaymentModal);
    document
      .getElementById("payment-cancel-btn")
      .addEventListener("click", closePaymentModal);
    paymentModal.addEventListener("click", (e) => {
      if (e.target === paymentModal) closePaymentModal();
    });
    document
      .getElementById("payment-full-btn")
      .addEventListener("click", () => {
        const student = Store.getById(activePaymentStudentId);
        if (student) {
          document.getElementById("payment-amount-input").value = String(
            student.balanceDue
          );
        }
      });
    document
      .getElementById("payment-form")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        if (activePaymentStudentId === null) return;
        const res = Store.recordFeePayment(activePaymentStudentId, {
          amount: document.getElementById("payment-amount-input").value,
          paymentMode: document.getElementById("payment-mode-select").value,
          note: document.getElementById("payment-note-input").value,
        });
        const errEl = document.getElementById("payment-error");
        if (!res.ok) {
          errEl.textContent = res.error;
          errEl.hidden = false;
          return;
        }
        closePaymentModal();
        Render.showToast(
          `Payment saved — Receipt ${res.receiptNo}`,
          "success",
          {
            duration: 5000,
            actionLabel: "Print Receipt",
            onAction: () => openReceiptModal(res.student.id),
          }
        );
      });

    // Fee Receipt Modal Controls
    document
      .getElementById("close-receipt-modal")
      .addEventListener("click", closeReceiptModal);
    document
      .getElementById("receipt-close-btn")
      .addEventListener("click", closeReceiptModal);
    receiptModal.addEventListener("click", (e) => {
      if (e.target === receiptModal) closeReceiptModal();
    });
    document
      .getElementById("receipt-print-btn")
      .addEventListener("click", () => {
        window.print();
      });

    // Notice Modal Controls & Separate Notices Page Filters
    const openNoticeBtn = document.getElementById("open-post-notice-btn");
    if (openNoticeBtn) {
      openNoticeBtn.addEventListener("click", openNoticeModal);
    }
    const noticesPagePostBtn = document.getElementById("notices-page-post-btn");
    if (noticesPagePostBtn) {
      noticesPagePostBtn.addEventListener("click", openNoticeModal);
    }
    const noticeSearchEl = document.getElementById("notice-search-input");
    if (noticeSearchEl) {
      noticeSearchEl.addEventListener("input", (e) =>
        Store.setNoticeFilter("search", e.target.value)
      );
    }
    const noticePrioEl = document.getElementById("notice-filter-priority");
    if (noticePrioEl) {
      noticePrioEl.addEventListener("change", (e) =>
        Store.setNoticeFilter("priority", e.target.value)
      );
    }
    const noticeAudEl = document.getElementById("notice-filter-audience");
    if (noticeAudEl) {
      noticeAudEl.addEventListener("change", (e) =>
        Store.setNoticeFilter("audience", e.target.value)
      );
    }
    const noticeClearBtn = document.getElementById("notice-clear-filters-btn");
    if (noticeClearBtn) {
      noticeClearBtn.addEventListener("click", () => Store.clearNoticeFilters());
    }

    // Settings Section Controls
    const settingsCompactToggle = document.getElementById("settings-compact-toggle");
    if (settingsCompactToggle) {
      settingsCompactToggle.addEventListener("change", (e) => {
        Store.updateDisplaySetting({ compactMode: e.target.checked });
      });
    }
    const settingsDefaultView = document.getElementById("settings-default-view");
    if (settingsDefaultView) {
      settingsDefaultView.addEventListener("change", (e) => {
        Store.setViewMode(e.target.value);
        Render.showToast(`Default layout set to ${e.target.value === "cards" ? "Card Grid" : "Table View"}`, "info", { duration: 2200 });
      });
    }
    const settingsPageSize = document.getElementById("settings-page-size");
    if (settingsPageSize) {
      settingsPageSize.addEventListener("change", (e) => {
        Store.setPageSize(e.target.value);
        Render.showToast(`Showing ${e.target.value} students per page`, "info", { duration: 2200 });
      });
    }
    const settingsInstForm = document.getElementById("settings-institution-form");
    if (settingsInstForm) {
      settingsInstForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const errEl = document.getElementById("settings-inst-error");
        const res = Store.updateInstitutionSettings({
          campusName: document.getElementById("setting-campus-name").value,
          academicYear: document.getElementById("setting-academic-year").value,
          minAttendancePct: document.getElementById("setting-min-attendance").value,
          defaultTotalFee: document.getElementById("setting-default-fee").value,
        });
        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.hidden = false;
          }
          Render.showToast(res.error, "warning");
          return;
        }
        if (errEl) errEl.hidden = true;
        Render.showToast("Institution settings saved", "success");
      });
    }
    const settingsResetBtn = document.getElementById("settings-reset-btn");
    if (settingsResetBtn) {
      settingsResetBtn.addEventListener("click", () => {
        if (!Store.getPermissions().canManageInstitutionSettings) {
          Render.showToast("Only Admins can restore institution defaults.", "warning");
          return;
        }
        Store.resetSettings();
        Render.showToast("Institution settings restored to defaults", "info");
      });
    }
    const settingsExportCsvBtn = document.getElementById("settings-export-csv-btn");
    if (settingsExportCsvBtn) {
      settingsExportCsvBtn.addEventListener("click", () => {
        document.getElementById("topbar-export-csv-btn").click();
      });
    }
    const settingsJsonBtn = document.getElementById("settings-json-btn");
    if (settingsJsonBtn) {
      settingsJsonBtn.addEventListener("click", openJsonModal);
    }

    // Attendance History Modal Controls
    const closeAttHistBtn = document.getElementById("close-att-history-modal");
    if (closeAttHistBtn) {
      closeAttHistBtn.addEventListener("click", closeAttendanceHistoryModal);
    }
    const attHistCloseBtn = document.getElementById("att-history-close-btn");
    if (attHistCloseBtn) {
      attHistCloseBtn.addEventListener("click", closeAttendanceHistoryModal);
    }
    if (attHistoryModal) {
      attHistoryModal.addEventListener("click", (e) => {
        if (e.target === attHistoryModal) {
          closeAttendanceHistoryModal();
          return;
        }
        const jumpBtn = e.target.closest("[data-jump-att-date]");
        if (jumpBtn) {
          Store.setAttendanceDate(jumpBtn.dataset.jumpAttDate);
          Store.setActiveView("attendance");
          closeAttendanceHistoryModal();
        }
      });
    }
    const closeNoticeBtn = document.getElementById("close-notice-modal");
    if (closeNoticeBtn) {
      closeNoticeBtn.addEventListener("click", closeNoticeModal);
    }
    const cancelNoticeBtn = document.getElementById("notice-cancel-btn");
    if (cancelNoticeBtn) {
      cancelNoticeBtn.addEventListener("click", closeNoticeModal);
    }
    if (noticeModal) {
      noticeModal.addEventListener("click", (e) => {
        if (e.target === noticeModal) closeNoticeModal();
      });
    }
    if (noticeForm) {
      noticeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const res = Store.addNotice({
          title: document.getElementById("notice-title-input").value,
          audience: document.getElementById("notice-audience-select").value,
          priority: document.getElementById("notice-priority-select").value,
          date: document.getElementById("notice-date-input").value,
          body: document.getElementById("notice-body-input").value,
        });
        if (!res.ok) {
          if (noticeError) {
            noticeError.textContent = res.error;
            noticeError.hidden = false;
          }
          return;
        }
        closeNoticeModal();
        Render.showToast(`Notice posted — ${res.notice.title}`, "success");
      });
    }

    const copyToClipboard = async (text, btnEl, label = "text") => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        if (btnEl) {
          btnEl.classList.add("copied");
          setTimeout(() => btnEl.classList.remove("copied"), 1300);
        }
        Render.showToast(`Copied ${label}: ${text}`, "info", { duration: 2200 });
      } catch {
        Render.showToast("Could not copy to clipboard.", "warning");
      }
    };

    // Delegated Actions across Main Content (Attendance / Fees / Select / Copy / View / Edit / Delete)
    document
      .getElementById("main-content")
      .addEventListener("click", (e) => {
        const attBtn = e.target.closest("[data-mark-attendance]");
        if (attBtn) {
          const studentId = attBtn.dataset.markAttendance;
          const nextMark = attBtn.dataset.mark;
          const selectedDate = Store.state.attendanceFilters.date;
          const student = Store.getById(studentId);
          if (!student || !Store.canMarkStudentAttendance(student)) return;

          if (
            Store.needsAttendanceCorrectionReason(
              studentId,
              nextMark,
              selectedDate
            )
          ) {
            const prevMark =
              Store.attendanceLog[selectedDate]?.[Number(studentId)] || "";
            openCorrectionModal({
              student,
              date: selectedDate,
              prevMark,
              nextMark,
            });
            return;
          }

          const updated = Store.markDailyAttendance(
            studentId,
            nextMark,
            selectedDate
          );
          if (updated) {
            Render.showToast(
              `${updated.name} marked ${nextMark} for ${selectedDate} (${updated.attendance}%)`,
              nextMark === "Present" || nextMark === "Late"
                ? "success"
                : nextMark === "Excused"
                  ? "info"
                  : "warning",
              { duration: 2400 }
            );
          }
          return;
        }

        const openPayBtn = e.target.closest("[data-open-payment]");
        if (openPayBtn) {
          openPaymentModal(openPayBtn.dataset.openPayment);
          return;
        }

        const receiptBtn = e.target.closest("[data-print-receipt]");
        if (receiptBtn) {
          openReceiptModal(receiptBtn.dataset.printReceipt);
          return;
        }

        const feeBtn = e.target.closest("[data-mark-fee]");
        if (feeBtn) {
          const updated = Store.markFeeStatus(
            feeBtn.dataset.markFee,
            feeBtn.dataset.fee
          );
          if (updated) {
            Render.showToast(
              `Fee updated — ${updated.name} marked ${updated.feeStatus}`,
              updated.feeStatus === "Paid" ? "success" : "info",
              { duration: 2400 }
            );
          }
          return;
        }

        const selectInput = e.target.closest("[data-select-student]");
        if (selectInput) {
          Store.toggleSelectStudent(selectInput.dataset.selectStudent);
          return;
        }

        const copyBtn = e.target.closest("[data-copy-text]");
        if (copyBtn) {
          copyToClipboard(
            copyBtn.dataset.copyText,
            copyBtn,
            copyBtn.dataset.copyLabel || "value"
          );
          return;
        }

        const editBtn = e.target.closest("[data-edit-student]");
        if (editBtn) {
          const student = Store.getById(editBtn.dataset.editStudent);
          if (student) openStudentDrawer(student);
          return;
        }

        const archiveBtn = e.target.closest("[data-archive-student]");
        if (archiveBtn) {
          requestArchiveStudent(archiveBtn.dataset.archiveStudent);
          return;
        }

        const restoreBtn = e.target.closest("[data-restore-student]");
        if (restoreBtn) {
          const restored = Store.restoreArchivedStudent(
            restoreBtn.dataset.restoreStudent
          );
          if (restored) {
            Render.showToast(
              `Restored ${restored.name} (${restored.rollNo})`,
              "success"
            );
          }
          return;
        }

        const permDeleteBtn = e.target.closest("[data-permanent-delete-student]");
        if (permDeleteBtn) {
          requestPermanentDeleteStudent(permDeleteBtn.dataset.permanentDeleteStudent);
          return;
        }

        const removeBranchBtn = e.target.closest("[data-remove-branch]");
        if (removeBranchBtn) {
          const branchName = removeBranchBtn.dataset.removeBranch;
          if (!Store.getPermissions().canRemoveBranch) {
            Render.showToast("Only Admins can remove departments or branches.", "warning");
            return;
          }
          if (Store.branches.length <= 1) {
            Render.showToast("At least one department/branch must remain active.", "warning");
            return;
          }
          const affectedCount = Store.students.filter(
            (s) => s.branch === branchName
          ).length;
          const impactText =
            affectedCount > 0
              ? ` ${affectedCount} existing student record(s) in this branch will be moved to "Unassigned".`
              : " No students are currently assigned to this branch.";
          openConfirmModal({
            title: `Remove Branch: ${branchName}`,
            message: `Warning: Are you sure you want to remove the "${branchName}" branch?${impactText} Notices and dropdowns for this branch will no longer show it.`,
            confirmLabel: "Confirm Remove Branch",
            studentTarget: {
              name: branchName,
              rollNo: `${affectedCount} Student Record${affectedCount === 1 ? "" : "s"}`,
            },
            onConfirm: () => {
              const res = Store.removeBranch(branchName);
              if (!res.ok) {
                Render.showToast(res.error || "Could not remove branch.", "warning");
                return;
              }
              Render.showToast(
                `Removed branch "${branchName}"${res.affectedCount ? ` (${res.affectedCount} moved to Unassigned)` : ""}`,
                "warning"
              );
            },
          });
          return;
        }

        const toggleAccPwdBtn = e.target.closest("[data-toggle-account-pwd]");
        if (toggleAccPwdBtn) {
          if (!Store.getPermissions().isAdmin) return;
          const uid = toggleAccPwdBtn.dataset.toggleAccountPwd;
          const spanEl = document.querySelector(`[data-account-pwd-display="${uid}"]`);
          if (!spanEl) return;
          const willReveal = spanEl.dataset.revealed !== "true";
          spanEl.dataset.revealed = String(willReveal);
          spanEl.textContent = willReveal ? (spanEl.dataset.pwd || "") : "••••••••";
          toggleAccPwdBtn.textContent = willReveal ? "Hide" : "Show";
          return;
        }

        const copyCredBtn = e.target.closest("[data-copy-credentials]");
        if (copyCredBtn) {
          if (!Store.getPermissions().isAdmin) return;
          const uid = copyCredBtn.dataset.copyCredentials;
          const acc = Store.users.find(
            (u) => u.id === uid && u.collegeCode === Store.session?.collegeCode
          );
          if (!acc) return;
          const idPart = acc.rollNo ? `${acc.email} / ${acc.rollNo}` : acc.email;
          const text = `College Code: ${acc.collegeCode} | Login: ${idPart} | Password: ${acc.portalPassword || "(not stored)"}`;
          copyToClipboard(text, copyCredBtn, "login credentials");
          return;
        }

        const accessAccBtn = e.target.closest("[data-access-account]");
        if (accessAccBtn) {
          const res = Store.accessPortalAsUser(accessAccBtn.dataset.accessAccount);
          if (!res.ok) {
            Render.showToast(res.error || "Unable to open portal.", "warning");
            return;
          }
          Render.showToast(
            `Opened ${res.session.name}'s ${res.session.role === "teacher" ? "Teacher Workspace" : "Student Portal"}`,
            "info"
          );
          return;
        }

        const delAccBtn = e.target.closest("[data-delete-account]");
        if (delAccBtn) {
          const uid = delAccBtn.dataset.deleteAccount;
          const acc = Store.users.find((u) => u.id === uid);
          if (!acc) return;
          openConfirmModal({
            title: "Remove Portal Account",
            message: `Remove ${acc.name} (${acc.email}) from registered portal logins?`,
            confirmLabel: "Remove Account",
            onConfirm: () => {
              const removed = Store.deleteUserAccount(uid);
              if (removed) {
                Render.showToast(`Removed portal account — ${removed.name}`, "info");
              }
            },
          });
          return;
        }

        const removeRuleBtn = e.target.closest("[data-remove-rule]");
        if (removeRuleBtn) {
          const ruleId = removeRuleBtn.dataset.removeRule;
          const targetRule = (Store.rules || []).find((r) => r.id === ruleId);
          if (!targetRule || !Store.getPermissions().canManageCampusRules) return;
          openConfirmModal({
            title: "Remove Campus Rule",
            message: `Remove guideline "${targetRule.title}" from Campus Rules?`,
            confirmLabel: "Remove Rule",
            onConfirm: () => {
              const removed = Store.deleteCampusRule(ruleId);
              if (removed) {
                Render.showToast(`Removed rule — ${removed.title}`, "info");
              }
            },
          });
          return;
        }

        const delNoticeBtn = e.target.closest("[data-delete-notice]");
        if (delNoticeBtn) {
          const noticeId = delNoticeBtn.dataset.deleteNotice;
          const targetNotice = Store.notices.find((n) => n.id === noticeId);
          if (!targetNotice || !Store.canDeleteNotice(targetNotice)) {
            Render.showToast("You do not have permission to remove this notice.", "warning");
            return;
          }
          openConfirmModal({
            title: "Remove Notice",
            message: `Remove "${targetNotice.title}" from Campus Notices?`,
            confirmLabel: "Remove Notice",
            onConfirm: () => {
              const removed = Store.deleteNotice(noticeId);
              if (removed) {
                Render.showToast(`Removed notice — ${removed.title}`, "info");
              }
            },
          });
          return;
        }

        const attHistBtn = e.target.closest("[data-view-att-history]");
        if (attHistBtn) {
          openAttendanceHistoryModal(attHistBtn.dataset.viewAttHistory);
          return;
        }

        const viewBtn = e.target.closest("[data-view-student]");
        if (viewBtn) {
          openDetailModal(viewBtn.dataset.viewStudent);
        }
      });

    // Copy & Attendance Log buttons inside Academic Profile Modal
    detailModal.addEventListener("click", (e) => {
      const openStPortalBtn = e.target.closest("[data-access-student-portal]");
      if (openStPortalBtn) {
        const sid = openStPortalBtn.dataset.accessStudentPortal;
        closeDetailModal();
        const res = Store.accessStudentPortalByStudentId(sid);
        if (res.ok) {
          Render.showToast(`Opened ${res.session.name}'s Student Portal`, "info");
        } else {
          Render.showToast(res.error || "Unable to open Student Portal.", "warning");
        }
        return;
      }
      const attHistBtn = e.target.closest("[data-view-att-history]");
      if (attHistBtn) {
        openAttendanceHistoryModal(attHistBtn.dataset.viewAttHistory);
        return;
      }
      const copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        copyToClipboard(
          copyBtn.dataset.copyText,
          copyBtn,
          copyBtn.dataset.copyLabel || "value"
        );
      }
    });

    // Keyboard Support for Roster Row Cards & Global Shortcuts
    document
      .getElementById("main-content")
      .addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          const card = e.target.closest(".roster-row-card[data-view-student]");
          if (card) {
            e.preventDefault();
            openDetailModal(card.dataset.viewStudent);
          }
        }
      });

    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "/" && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (topbarEl && window.innerWidth <= 960) {
          openMobileSearch();
        } else {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      if (e.key === "Escape") {
        if (!confirmModal.hidden) {
          closeConfirmModal();
        } else if (attCorrectionModal && !attCorrectionModal.hidden) {
          closeCorrectionModal();
        } else if (paymentModal && !paymentModal.hidden) {
          closePaymentModal();
        } else if (receiptModal && !receiptModal.hidden) {
          closeReceiptModal();
        } else if (attHistoryModal && !attHistoryModal.hidden) {
          closeAttendanceHistoryModal();
        } else if (noticeModal && !noticeModal.hidden) {
          closeNoticeModal();
        } else if (authModal && !authModal.hidden) {
          closeAuthModal();
        } else if (!jsonModal.hidden) {
          closeJsonModal();
        } else if (isDrawerOpen()) {
          closeStudentDrawer();
        } else if (!detailModal.hidden) {
          closeDetailModal();
        } else if (shellEl.classList.contains("mobile-sidebar-open")) {
          closeMobileSidebar();
        } else if (topbarRightEl && topbarRightEl.classList.contains("is-mobile-open")) {
          closeMobileMoreMenu();
        } else if (topbarEl && topbarEl.classList.contains("mobile-search-open")) {
          closeMobileSearch();
        } else if (document.activeElement === searchInput) {
          if (searchInput.value) {
            Store.setFilter("search", "");
          } else {
            searchInput.blur();
          }
        }
      }
    });
  }

  function bootstrap() {
    cacheDomElements();
    Store.subscribe((snapshot) => {
      Render.renderAll(snapshot);
    });
    bindEvents();
    Store.init();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
