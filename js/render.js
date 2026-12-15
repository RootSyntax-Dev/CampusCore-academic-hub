(() => {
  const CampusCore = (window.CampusCore = window.CampusCore || {});

  const VIEW_TITLES = {
    overview: "Dashboard",
    "admin-panel": "Admin Console",
    "admin-accounts": "Portal Accounts",
    "teacher-panel": "Teacher Workspace",
    "student-portal": "Student Portal",
    notices: "Campus Notices",
    directory: "All Students",
    attendance: "Attendance",
    fees: "Fee Records",
    departments: "Department Summary",
    audit: "Audit Log",
    rules: "Campus Rules",
    settings: "Settings",
  };

  const COPY_ICON_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
  const LOCK_ICON_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function maskPhone(phone) {
    const clean = String(phone || "").trim();
    if (!clean) return "••••";
    if (clean.length <= 4) return "•".repeat(clean.length);
    return `${"•".repeat(clean.length - 4)}${clean.slice(-4)}`;
  }

  function maskEmail(email) {
    const clean = String(email || "").trim();
    const atIdx = clean.indexOf("@");
    if (atIdx <= 0) return "••••@••••";
    const local = clean.slice(0, atIdx);
    const domain = clean.slice(atIdx);
    return `${local[0]}****${domain}`;
  }

  function renderLockedBadge(label = "Login as Staff to View") {
    return `<button type="button" class="pill pill-locked" data-open-auth="true" title="Sign in as Teacher or Admin to view">${LOCK_ICON_SVG} ${escapeHtml(label)}</button>`;
  }

  function getCollegeBranding() {
    const session = CampusCore.Store.session || {};
    const settings = CampusCore.Store.settings || CampusCore.Data.DEFAULT_SETTINGS;
    const name = settings.campusName || session.collegeName || "CampusCore";
    const code = session.collegeCode || "";
    const year = settings.academicYear || "2026–27";
    return {
      name,
      code,
      year,
      label: code ? `${name} (${code})` : name,
    };
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function renderAvatar(
    student,
    branchMeta,
    extraClass = "",
    { zoomable = false, subtitle = "" } = {}
  ) {
    const cls = extraClass ? `avatar ${extraClass}` : "avatar";
    if (student.photo) {
      const zoomAttrs = zoomable
        ? ` role="button" tabindex="0" data-zoom-photo="${escapeHtml(student.photo)}" data-zoom-name="${escapeHtml(student.name || "Profile")}" data-zoom-sub="${escapeHtml(subtitle)}" title="Click to view full photo"`
        : "";
      return `<div class="${cls} avatar-has-photo${zoomable ? " avatar-zoomable" : ""}"${zoomAttrs}><img src="${escapeHtml(student.photo)}" alt="${escapeHtml(student.name || "Profile")}" class="avatar-img" /></div>`;
    }
    return `<div class="${cls}" style="background:${branchMeta.gradient}">${getInitials(student.name)}</div>`;
  }

  function syncBranchDropdowns(branches) {
    const filterIds = ["filter-branch", "att-filter-branch", "fee-filter-branch"];
    filterIds.forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = [
        `<option value="">All Branches</option>`,
        ...branches.map(
          (b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`
        ),
      ].join("");
      if (branches.some((b) => b.name === prev)) {
        sel.value = prev;
      }
    });

    const fieldSel = document.getElementById("field-branch");
    if (fieldSel) {
      const prev = fieldSel.value;
      fieldSel.innerHTML = [
        `<option value="">Select Branch</option>`,
        ...branches.map(
          (b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`
        ),
      ].join("");
      if (branches.some((b) => b.name === prev)) {
        fieldSel.value = prev;
      }
    }

    ["signup-department", "admin-account-dept"].forEach((deptSelId) => {
      const deptSel = document.getElementById(deptSelId);
      if (!deptSel) return;
      const prev = deptSel.value;
      deptSel.innerHTML = [
        ...branches.map(
          (b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`
        ),
        `<option value="All">All Departments</option>`,
      ].join("");
      if (prev === "All" || branches.some((b) => b.name === prev)) {
        deptSel.value = prev;
      }
    });

    const noticeAudience = document.getElementById("notice-audience-select");
    if (noticeAudience) {
      const prev = noticeAudience.value || "All Campus";
      noticeAudience.innerHTML = [
        `<option value="All Campus">All Campus</option>`,
        ...branches.map(
          (b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`
        ),
      ].join("");
      noticeAudience.value =
        prev === "All Campus" || branches.some((b) => b.name === prev)
          ? prev
          : "All Campus";
    }

    const noticeFilterAudience = document.getElementById("notice-filter-audience");
    if (noticeFilterAudience) {
      const prev = noticeFilterAudience.value || "";
      noticeFilterAudience.innerHTML = [
        `<option value="">All Audiences</option>`,
        `<option value="All Campus">All Campus</option>`,
        ...branches.map(
          (b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`
        ),
      ].join("");
      noticeFilterAudience.value =
        prev === "" || prev === "All Campus" || branches.some((b) => b.name === prev)
          ? prev
          : "";
    }
  }

  function syncCourseDropdowns(students) {
    const courseSet = new Set(CampusCore.Data.COURSES || []);
    (students || []).forEach((s) => {
      if (s.course) courseSet.add(s.course);
    });
    const list = Array.from(courseSet);
    const filterCourse = document.getElementById("filter-course");
    if (filterCourse) {
      const prev = filterCourse.value;
      filterCourse.innerHTML = [
        `<option value="">All Courses</option>`,
        ...list.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`),
      ].join("");
      if (list.includes(prev)) filterCourse.value = prev;
    }
    const fieldCourse = document.getElementById("field-course");
    if (fieldCourse) {
      const prev = fieldCourse.value;
      fieldCourse.innerHTML = [
        `<option value="">Select Course</option>`,
        ...list.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`),
      ].join("");
      if (list.includes(prev)) fieldCourse.value = prev;
    }
  }

  function renderRbacControls(state) {
    const auth = state.auth || {
      session: { role: "guest", name: "Guest Visitor", department: "" },
      permissions: CampusCore.Store.getPermissions(),
    };
    const { session, permissions } = auth;

    const landingEl = document.getElementById("landing-screen");
    const appShellEl = document.getElementById("app-shell");
    if (landingEl && appShellEl) {
      landingEl.hidden = !permissions.isGuest;
      appShellEl.hidden = permissions.isGuest;
    }

    const landingThemeBtn = document.getElementById("landing-theme-btn");
    if (landingThemeBtn) {
      landingThemeBtn.textContent =
        state.theme === "dark" ? "Light Mode" : "Dark Mode";
    }

    const topbarKicker = document.getElementById("topbar-role-kicker");
    if (topbarKicker) {
      const codePrefix = session.collegeCode ? `${session.collegeCode} · ` : "";
      topbarKicker.textContent = permissions.isAdmin
        ? `${codePrefix}College Admin`
        : permissions.isTeacher
          ? `${codePrefix}Teacher · ${session.department && session.department !== "All" ? CampusCore.Data.getBranchMeta(session.department).code : "Faculty"}`
          : permissions.isStudent
            ? `${codePrefix}Student Portal`
            : "Campus Portal";
    }

    const authBtn = document.getElementById("auth-status-btn");
    const triggerAvatar = document.getElementById("profile-trigger-avatar");
    const triggerName = document.getElementById("profile-trigger-name");
    const triggerRole = document.getElementById("profile-trigger-role");
    const popoverEl = document.getElementById("profile-popover");

    const linkedStudent = permissions.isStudent ? state.linkedStudent : null;
    const activePhoto =
      (permissions.isStudent && linkedStudent?.photo) || session.photo || "";
    const displayName =
      session.role === "guest" ? "Guest" : session.name || "User";
    const initials = getInitials(displayName);
    const roleClass =
      session.role === "admin"
        ? "pill-emerald"
        : session.role === "teacher"
          ? "pill-cyan"
          : session.role === "student"
            ? "pill-indigo"
            : "pill-amber";
    const roleLabel =
      session.role === "admin"
        ? "College Admin"
        : session.role === "teacher"
          ? `Teacher · ${session.department && session.department !== "All" ? CampusCore.Data.getBranchMeta(session.department).code : "Faculty"}`
          : session.role === "student"
            ? linkedStudent?.rollNo || session.rollNo || "Student"
            : "Portal Sign In";

    const avatarGradient =
      session.role === "admin"
        ? "linear-gradient(135deg, #10B981, #059669)"
        : session.role === "teacher"
          ? "linear-gradient(135deg, #06B6D4, #4F46E5)"
          : "linear-gradient(135deg, #4F46E5, #7C3AED)";

    if (triggerAvatar) {
      triggerAvatar.style.background = activePhoto ? "transparent" : avatarGradient;
      triggerAvatar.innerHTML = activePhoto
        ? `<img src="${escapeHtml(activePhoto)}" alt="${escapeHtml(displayName)}" />`
        : escapeHtml(initials);
    }
    if (triggerName) triggerName.textContent = displayName;
    if (triggerRole) triggerRole.textContent = roleLabel;
    if (authBtn) {
      authBtn.title = permissions.isGuest
        ? "Sign in to CampusCore Portal"
        : `${displayName} (${roleLabel}) — View Profile & Account`;
    }

    if (popoverEl) {
      if (permissions.isGuest) {
        popoverEl.hidden = true;
        popoverEl.innerHTML = "";
        if (authBtn) authBtn.setAttribute("aria-expanded", "false");
      } else {
        const detailRows = [];
        detailRows.push({
          label: "College",
          value: session.collegeName || "—",
        });
        detailRows.push({
          label: "College Code",
          value: session.collegeCode || "—",
          mono: true,
        });

        if (permissions.isAdmin) {
          if (session.employeeId) {
            detailRows.push({ label: "Employee ID", value: session.employeeId, mono: true });
          }
          if (session.designation) {
            detailRows.push({ label: "Designation", value: session.designation });
          }
          if (session.qualification) {
            detailRows.push({ label: "Qualification", value: session.qualification });
          }
          detailRows.push({
            label: "Phone",
            value: session.phone || "Not added yet",
            mono: Boolean(session.phone),
          });
          if (session.supportEmail) {
            detailRows.push({ label: "Desk Email", value: session.supportEmail });
          }
          if (session.officeLocation) {
            detailRows.push({ label: "Office Wing", value: session.officeLocation });
          }
          if (session.officeHours) {
            detailRows.push({ label: "Visiting Hours", value: session.officeHours });
          }
        } else if (permissions.isTeacher) {
          detailRows.push({
            label: "Department",
            value: session.department || "All Departments",
          });
          if (session.designation) {
            detailRows.push({ label: "Designation", value: session.designation });
          }
          if (session.qualification) {
            detailRows.push({ label: "Qualification", value: session.qualification });
          }
          detailRows.push({
            label: "Phone",
            value: session.phone || "Not added yet",
            mono: Boolean(session.phone),
          });
          if (session.specialization) {
            detailRows.push({ label: "Subjects", value: session.specialization });
          }
          if (session.officeHours) {
            detailRows.push({ label: "Cabin / Hours", value: session.officeHours });
          }
        } else if (permissions.isStudent) {
          if (linkedStudent) {
            detailRows.push({
              label: "Roll No",
              value: linkedStudent.rollNo,
              mono: true,
            });
            detailRows.push({
              label: "Branch",
              value: linkedStudent.branch,
            });
            detailRows.push({
              label: "Course",
              value: linkedStudent.course,
            });
            detailRows.push({
              label: "Semester",
              value: linkedStudent.semester,
            });
            detailRows.push({
              label: "CGPA",
              value: Number(linkedStudent.cgpa).toFixed(2),
              mono: true,
            });
            detailRows.push({
              label: "Attendance",
              value: `${linkedStudent.attendance}%`,
              mono: true,
            });
            detailRows.push({
              label: "Mobile",
              value: linkedStudent.mobile || "Not added yet",
              mono: Boolean(linkedStudent.mobile),
            });
            if (linkedStudent.guardianName) {
              detailRows.push({
                label: "Guardian",
                value: linkedStudent.guardianName,
              });
            }
          } else {
            detailRows.push({
              label: "Roll No",
              value: session.rollNo || "Record linking pending",
              mono: Boolean(session.rollNo),
            });
          }
        }

        const canEditThisProfile =
          permissions.isAdmin || permissions.isTeacher || Boolean(linkedStudent);
        const isAdminPreviewing = Boolean(auth.isAdminPreview && auth.adminSupervisor);

        popoverEl.innerHTML = `
          <div class="profile-popover-head">
            <div
              class="profile-popover-avatar${activePhoto ? " avatar-zoomable" : ""}"
              style="background:${activePhoto ? "transparent" : avatarGradient};"
              ${
                activePhoto
                  ? `role="button" tabindex="0" data-zoom-photo="${escapeHtml(activePhoto)}" data-zoom-name="${escapeHtml(displayName)}" data-zoom-sub="${escapeHtml(roleLabel)}" title="Click to view full photo"`
                  : ""
              }
            >
              ${
                activePhoto
                  ? `<img src="${escapeHtml(activePhoto)}" alt="${escapeHtml(displayName)}" />`
                  : escapeHtml(initials)
              }
            </div>
            <div class="profile-popover-identity">
              <div class="profile-popover-name">${escapeHtml(displayName)}</div>
              <div class="profile-popover-email">${escapeHtml(linkedStudent?.email || session.email || "—")}</div>
              <div style="margin-top:5px;">
                <span class="pill ${roleClass}" style="font-size:10.5px; padding:2px 8px;">${escapeHtml(roleLabel)}</span>
              </div>
            </div>
          </div>

          <div class="profile-popover-details">
            ${detailRows
              .map(
                (row) => `
                <div class="profile-detail-row">
                  <span class="profile-detail-label">${escapeHtml(row.label)}</span>
                  <span class="profile-detail-val ${row.mono ? "mono" : ""}" title="${escapeHtml(row.value)}">${escapeHtml(row.value)}</span>
                </div>`
              )
              .join("")}
          </div>

          <div class="profile-popover-actions">
            ${
              canEditThisProfile
                ? `<button type="button" class="profile-menu-item" role="menuitem" data-profile-action="edit">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                    <span>Edit Profile Details</span>
                  </button>`
                : ""
            }
            ${
              isAdminPreviewing
                ? `<button type="button" class="profile-menu-item is-accent" role="menuitem" data-profile-action="return-admin">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
                    <span>Return to Admin Console</span>
                  </button>`
                : ""
            }
            <div class="profile-menu-divider" role="separator"></div>
            <button type="button" class="profile-menu-item is-danger" role="menuitem" data-profile-action="logout">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
              <span>Sign Out</span>
            </button>
          </div>
        `;
      }
    }

    const portalLabel = document.getElementById("sidebar-portal-label");
    if (portalLabel) {
      portalLabel.textContent = permissions.isAdmin
        ? "Admin Portal"
        : permissions.isTeacher
          ? "Teacher Portal"
          : permissions.isStudent
            ? "Student Portal"
            : "Menu";
    }

    const toggleShow = (id, allowed) => {
      const el = document.getElementById(id);
      if (el) el.hidden = !allowed;
    };

    toggleShow("sidebar-nav-admin", permissions.canViewAdminPortal);
    toggleShow("sidebar-nav-admin-accounts", permissions.canManageAccounts);
    toggleShow("sidebar-nav-teacher", permissions.canViewTeacherPortal);
    toggleShow("sidebar-nav-student", permissions.canViewStudentPortal);
    toggleShow("sidebar-nav-overview", Boolean(permissions.canViewOverview));
    toggleShow("sidebar-nav-directory", Boolean(permissions.canViewDirectory));
    toggleShow("sidebar-nav-attendance", Boolean(permissions.canViewAttendanceRegister));
    toggleShow("sidebar-nav-fees", Boolean(permissions.canViewFeeRecords));
    toggleShow("sidebar-nav-departments", Boolean(permissions.canViewDepartments));
    toggleShow("sidebar-departments-section", Boolean(permissions.canViewDepartments));
    toggleShow("sidebar-nav-audit", Boolean(permissions.canViewAuditLog));
    toggleShow("sidebar-nav-rules", Boolean(permissions.canViewCampusRules));
    toggleShow("toggle-add-rule-btn", Boolean(permissions.canManageCampusRules));
    if (!permissions.canManageCampusRules) {
      const rulePanel = document.getElementById("add-rule-panel");
      if (rulePanel) rulePanel.hidden = true;
    }

    toggleShow("topbar-search-container", !permissions.isStudent);
    toggleShow("mobile-search-trigger", !permissions.isStudent);

    const viewSwitcher = document.querySelector(".view-switcher");
    if (viewSwitcher) viewSwitcher.hidden = permissions.isStudent;

    toggleShow("empty-enroll-btn", permissions.canAddStudent);
    toggleShow("topbar-export-csv-btn", permissions.canExportData);
    toggleShow("export-csv-btn", permissions.canExportData);
    toggleShow("analytics-export-btn", permissions.canExportData);
    toggleShow("attendance-export-btn", permissions.canExportData);
    toggleShow("fees-export-btn", permissions.canViewFeeRecords);
    toggleShow("teacher-export-btn", permissions.canExportData);
    toggleShow("open-add-branch-btn", permissions.canAddBranch);
    toggleShow("attendance-mark-all-btn", permissions.isStaff);
    toggleShow("open-post-notice-btn", permissions.canPostNotice);
    toggleShow("notices-page-post-btn", permissions.canPostNotice);

    const auditBadge = document.getElementById("sidebar-audit-badge");
    if (auditBadge) auditBadge.textContent = (state.auditLog || []).length;

    const accountsBadge = document.getElementById("sidebar-accounts-badge");
    if (accountsBadge) accountsBadge.textContent = (state.accountsDirectory || []).length;

    const noticesBadge = document.getElementById("sidebar-notices-badge");
    if (noticesBadge) noticesBadge.textContent = (state.notices || []).length;

    const topPortability = document.getElementById("topbar-portability");
    if (topPortability) topPortability.hidden = !permissions.canExportData;

    if (!permissions.canAddBranch) {
      const branchPanel = document.getElementById("add-branch-panel");
      if (branchPanel) branchPanel.hidden = true;
    }

    const emptyNote = document.getElementById("login-empty-note");
    if (emptyNote) {
      emptyNote.hidden = (auth.usersCount || 0) > 0;
    }

    const noticeBanner = document.getElementById("rbac-notice-banner");
    if (noticeBanner) {
      if (auth.isAdminPreview && auth.adminSupervisor) {
        const portalKind = session.role === "teacher" ? "Teacher Workspace" : "Student Portal";
        const extra =
          session.role === "teacher" && session.department
            ? ` (${session.department})`
            : session.role === "student" && session.rollNo
              ? ` (${session.rollNo})`
              : "";
        noticeBanner.hidden = false;
        noticeBanner.className = "rbac-notice-banner is-teacher";
        noticeBanner.innerHTML = `
          <div class="rbac-notice-text">
            <span class="pill pill-emerald">Admin Access</span>
            <span>Viewing <strong>${escapeHtml(session.name)}</strong>'s ${portalKind}${escapeHtml(extra)} as Admin <strong>${escapeHtml(auth.adminSupervisor.name)}</strong>.</span>
          </div>
          <div class="rbac-notice-actions">
            <button type="button" class="btn-primary-cta btn-sm" data-exit-admin-access="true">
              &larr; Return to Admin Console
            </button>
          </div>
        `;
      } else {
        noticeBanner.hidden = true;
        noticeBanner.innerHTML = "";
      }
    }
  }

  function getCgpaStyle(cgpa) {
    if (cgpa >= 8.5) return { pill: "pill-emerald", color: "var(--accent-emerald)" };
    if (cgpa >= 7.0) return { pill: "pill-cyan", color: "var(--accent-cyan)" };
    if (cgpa >= 5.5) return { pill: "pill-amber", color: "var(--accent-amber)" };
    return { pill: "pill-rose", color: "var(--accent-rose)" };
  }

  function getAttendanceColor(att) {
    if (att >= 85) return "var(--accent-emerald)";
    if (att >= 75) return "var(--accent-cyan)";
    if (att >= 60) return "var(--accent-amber)";
    return "var(--accent-rose)";
  }

  function renderStatusPill(status) {
    const meta = CampusCore.Data.STATUS_META[status] || {
      pillClass: "pill-indigo",
    };
    return `<span class="pill ${meta.pillClass}"><span class="pill-dot"></span>${escapeHtml(status)}</span>`;
  }

  function renderFeePill(feeStatus) {
    const meta = CampusCore.Data.FEE_META[feeStatus] || {
      pillClass: "pill-emerald",
    };
    return `<span class="pill ${meta.pillClass}">${escapeHtml(feeStatus || "Paid")}</span>`;
  }

  function renderShell(state, fullMetrics) {
    const shell = document.getElementById("app-shell");
    const collapseBtn = document.getElementById("sidebar-collapse-btn");
    shell.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
    shell.classList.toggle("compact-mode", Boolean(state.settings?.compactMode));
    if (collapseBtn) {
      collapseBtn.setAttribute("aria-expanded", String(!state.sidebarCollapsed));
      const collapseLabel = state.sidebarCollapsed
        ? "Expand sidebar"
        : "Collapse sidebar";
      collapseBtn.dataset.tooltip = collapseLabel;
      if (!collapseBtn.dataset.nativeTitleSuppressed) {
        collapseBtn.title = collapseLabel;
      }
    }

    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    if (themeToggleBtn) {
      themeToggleBtn.querySelectorAll("[data-theme-opt]").forEach((opt) => {
        const active = opt.dataset.themeOpt === state.theme;
        opt.classList.toggle("active", active);
        opt.setAttribute("aria-pressed", String(active));
      });
    }

    document.getElementById("topbar-title").textContent =
      VIEW_TITLES[state.activeView] || "Dashboard";

    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      const isActive = btn.dataset.view === state.activeView;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    [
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
    ].forEach((viewName) => {
      const section = document.getElementById(`view-${viewName}`);
      if (!section) return;
      const active = state.activeView === viewName;
      section.hidden = !active;
      section.classList.toggle("active", active);
    });

    document.getElementById("sidebar-total-badge").textContent =
      fullMetrics.total;
    document.getElementById("sidebar-pending-fees-badge").textContent =
      fullMetrics.pendingFeeTotal;

    syncBranchDropdowns(state.branches || CampusCore.Data.getBranches());
    syncCourseDropdowns(state.students || []);
    renderRbacControls(state);

    const branchListEl = document.getElementById("sidebar-branch-counters");
    branchListEl.innerHTML = fullMetrics.branchBreakdown
      .map((branch) => {
        const isActive =
          state.activeView === "directory" &&
          state.filters.branch === branch.name;
        return `
          <li>
            <button
              type="button"
              class="branch-counter-btn ${isActive ? "active" : ""}"
              data-branch-filter="${escapeHtml(branch.name)}"
              title="${escapeHtml(branch.name)} (${branch.count})"
            >
              <span class="branch-dot" style="background:${branch.color};"></span>
              <span class="branch-code-pill" style="--branch-accent:${branch.hex || branch.color};" aria-hidden="true">${escapeHtml(branch.code)}</span>
              <span class="branch-counter-name">${escapeHtml(branch.shortName)}</span>
              <span class="branch-counter-value mono">${branch.count}</span>
            </button>
          </li>
        `;
      })
      .join("");

    const tableBtn = document.getElementById("switch-table-view");
    const cardBtn = document.getElementById("switch-card-view");
    tableBtn.classList.toggle("active", state.viewMode === "table");
    tableBtn.setAttribute("aria-pressed", String(state.viewMode === "table"));
    cardBtn.classList.toggle("active", state.viewMode === "cards");
    cardBtn.setAttribute("aria-pressed", String(state.viewMode === "cards"));

    const searchInput = document.getElementById("global-search-input");
    if (searchInput.value !== state.filters.search) {
      searchInput.value = state.filters.search;
    }
    const hasSearch = Boolean(state.filters.search.trim());
    document.getElementById("search-clear-btn").hidden = !hasSearch;
    document.getElementById("search-kbd").hidden = hasSearch;
    const mobSearchBtn = document.getElementById("mobile-search-trigger");
    if (mobSearchBtn) {
      mobSearchBtn.classList.toggle("has-query", hasSearch);
    }

    const contextBar = document.getElementById("search-context-bar");
    if (hasSearch && state.activeView === "overview") {
      contextBar.hidden = false;
      document.getElementById(
        "search-context-text"
      ).textContent = `Showing results for "${state.filters.search.trim()}" (${state.filteredStudents.length} matching student${state.filteredStudents.length === 1 ? "" : "s"}).`;
    } else {
      contextBar.hidden = true;
    }
  }

  function renderOverview(state, fullMetrics) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const isGuest = !perms.canViewSensitive;
    const minAttPct = state.settings?.minAttendancePct || 75;
    const isFiltered = state.filteredStudents.length !== state.students.length;
    const metrics = isFiltered
      ? CampusCore.Analytics.computeMetrics(state.filteredStudents, { minAttendancePct: minAttPct })
      : fullMetrics;

    const totalSafe = metrics.total || 1;
    const csBranch = metrics.branchBreakdown.find(
      (b) => b.name === "Computer Science"
    ) || { count: 0, share: 0 };
    const otherBranches = metrics.branchBreakdown.filter(
      (b) => b.name !== "Computer Science"
    );
    const honorPct = Math.round((metrics.honorCount / totalSafe) * 100);
    const attCompliant = state.filteredStudents.filter(
      (s) => s.status !== "Archived" && s.attendance >= minAttPct
    ).length;
    const attCompliantPct = Math.round((attCompliant / totalSafe) * 100);

    const palette = CampusCore.Data.getThemePalette();
    document.getElementById("overview-kpis").innerHTML = `
      <article class="kpi-card" style="--kpi-accent: var(--accent-indigo); --kpi-top-grad: linear-gradient(90deg, var(--accent-indigo), var(--accent-violet)); --kpi-icon-bg: var(--accent-indigo-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Total Students</span>
          <span class="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </span>
        </div>
        <div class="kpi-value">${metrics.total}</div>
        <div class="kpi-foot">
          <span>${metrics.statusCounts.Active} Active &bull; ${metrics.statusCounts.Graduated} Alumni</span>
          <span class="pill pill-indigo mono">${metrics.activeRate}% Active</span>
        </div>
      </article>

      <article class="kpi-card" style="--kpi-accent: var(--accent-cyan); --kpi-top-grad: linear-gradient(90deg, var(--accent-cyan), var(--accent-indigo)); --kpi-icon-bg: var(--accent-cyan-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Computer Science</span>
          <span class="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="4" rx="2"/><line x1="2" x2="22" y1="20" y2="20"/></svg>
          </span>
        </div>
        <div class="kpi-value">${csBranch.count}</div>
        <div class="kpi-foot">
          <span>CS Students</span>
          <span class="pill pill-cyan mono">${csBranch.share}% of Total</span>
        </div>
        <div class="kpi-branch-strip">
          ${otherBranches
            .map(
              (b) =>
                `<span class="kpi-branch-tag" title="${escapeHtml(b.name)}">${b.code}: ${b.count}</span>`
            )
            .join("")}
        </div>
      </article>

      <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan)); --kpi-icon-bg: var(--accent-emerald-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Average CGPA</span>
          <span class="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          </span>
        </div>
        <div class="kpi-value">${isGuest ? "&bull;&bull;&bull;&bull;" : metrics.avgCgpa.toFixed(2)}</div>
        <div class="kpi-foot">
          ${
            isGuest
              ? renderLockedBadge()
              : `<span>${metrics.honorCount} Distinction (&ge;8.5)</span>
                 <span class="pill pill-emerald mono">${honorPct}%</span>`
          }
        </div>
      </article>

      <article class="kpi-card" style="--kpi-accent: var(--accent-amber); --kpi-top-grad: linear-gradient(90deg, var(--accent-amber), var(--accent-rose)); --kpi-icon-bg: var(--accent-amber-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Average Attendance</span>
          <span class="kpi-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </span>
        </div>
        <div class="kpi-value">${Math.round(metrics.avgAttendance)}%</div>
        <div class="kpi-foot">
          <span>${attCompliant}/${metrics.total} Above 75%</span>
          <span class="pill ${attCompliantPct >= 75 ? "pill-emerald" : "pill-amber"} mono">${attCompliantPct}%</span>
        </div>
      </article>
    `;

    document.getElementById("overview-dist-scope").textContent = isFiltered
      ? `Filtered: ${metrics.total} of ${state.students.length}`
      : `All ${metrics.total} Students`;

    const donutRadius = 54;
    const donutCirc = 2 * Math.PI * donutRadius;
    let donutOffset = 0;
    const branchArcs =
      metrics.total === 0
        ? `<circle cx="73" cy="73" r="${donutRadius}" fill="none" stroke="${palette.track}" stroke-width="16" />`
        : metrics.branchBreakdown
            .map((b) => {
              if (b.count === 0) return "";
              const sliceLen = (b.count / metrics.total) * donutCirc;
              const dash = `${sliceLen} ${donutCirc - sliceLen}`;
              const curOffset = -donutOffset;
              donutOffset += sliceLen;
              return `
                <circle
                  cx="73"
                  cy="73"
                  r="${donutRadius}"
                  fill="none"
                  stroke="${b.color}"
                  stroke-width="16"
                  stroke-dasharray="${dash}"
                  stroke-dashoffset="${curOffset}"
                  transform="rotate(-90 73 73)"
                />
              `;
            })
            .join("");

    document.getElementById("overview-branch-donut").innerHTML = `
      <div class="overview-donut-wrap">
        <svg width="146" height="146" viewBox="0 0 146 146" aria-label="Students by branch chart">
          <circle cx="73" cy="73" r="${donutRadius}" fill="none" stroke="${palette.track}" stroke-width="16" />
          ${branchArcs}
        </svg>
        <div class="donut-center">
          <span class="donut-total" style="font-size:23px;">${metrics.total}</span>
          <span class="donut-caption">${metrics.activeBranches} Branches</span>
        </div>
      </div>
    `;

    document.getElementById("overview-branch-bars").innerHTML =
      metrics.branchBreakdown
        .map(
          (b) => `
      <div class="branch-bar-item">
        <div class="branch-bar-head">
          <span class="branch-bar-name">
            <span class="branch-dot" style="background:${b.color}"></span>
            ${escapeHtml(b.shortName)}
          </span>
          <span class="branch-bar-metrics mono">
            <span>${b.count > 0 ? `${b.avgCgpa.toFixed(2)} CGPA` : "—"}</span>
            <strong>${b.count} (${b.share}%)</strong>
          </span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${b.share}%; background:${b.color};"></div>
        </div>
      </div>
    `
        )
        .join("");

    document.getElementById("overview-course-pills").innerHTML =
      metrics.courseBreakdown
        .map(
          (c) => `
          <span class="course-mini-chip">
            <span>${escapeHtml(c.course)}</span>
            <strong>${c.count}</strong>
            <span class="mono" style="font-size:11px; color:var(--text-muted)">(${c.share}%)</span>
          </span>
        `
        )
        .join("");

    document.getElementById(
      "overview-active-rate"
    ).textContent = `${metrics.activeRate}% Active`;

    const feePaidPct = Math.round((metrics.feeCounts.Paid / totalSafe) * 100);
    document.getElementById("overview-cohort-health").innerHTML = `
      <div class="status-tiles">
        <div class="status-tile">
          <div class="status-tile-label">
            <span class="branch-dot" style="background:var(--accent-emerald)"></span>Active
          </div>
          <div class="status-tile-val" style="color:var(--pill-emerald-text)">${metrics.statusCounts.Active}</div>
        </div>
        <div class="status-tile">
          <div class="status-tile-label">
            <span class="branch-dot" style="background:var(--accent-amber)"></span>On Leave
          </div>
          <div class="status-tile-val" style="color:var(--pill-amber-text)">${metrics.statusCounts["On Leave"]}</div>
        </div>
        <div class="status-tile">
          <div class="status-tile-label">
            <span class="branch-dot" style="background:var(--accent-rose)"></span>Fees Due
          </div>
          <div class="status-tile-val" style="color:var(--pill-rose-text)">${metrics.pendingFeeTotal}</div>
        </div>
      </div>

      <div class="health-bars">
        <div class="health-row">
          <div class="health-row-head">
            <span>Attendance &ge; ${state.settings?.minAttendancePct || 75}%</span>
            <span class="mono">${attCompliant}/${metrics.total} (${attCompliantPct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${attCompliantPct}%; background: linear-gradient(90deg, var(--accent-cyan), var(--accent-emerald));"></div>
          </div>
        </div>
        <div class="health-row">
          <div class="health-row-head">
            <span>Fees Paid</span>
            ${
              isGuest
                ? renderLockedBadge("Staff Only")
                : `<span class="mono">${metrics.feeCounts.Paid}/${metrics.total} (${feePaidPct}%)</span>`
            }
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${isGuest ? 0 : feePaidPct}%; background: linear-gradient(90deg, var(--accent-indigo), var(--accent-emerald));"></div>
          </div>
        </div>
      </div>
    `;

    const performersEl = document.getElementById("overview-top-performers");
    if (metrics.topPerformers.length === 0) {
      performersEl.innerHTML = `<div class="empty-mini">No students added yet.</div>`;
    } else {
      performersEl.innerHTML = metrics.topPerformers
        .map((student, idx) => {
          const branchMeta = CampusCore.Data.getBranchMeta(student.branch);
          const cgpaStyle = getCgpaStyle(student.cgpa);
          return `
            <div class="roster-row-card" data-view-student="${student.id}" tabindex="0" role="button">
              <div class="roster-row-left">
                <span class="rank-badge">#${idx + 1}</span>
                ${renderAvatar(student, branchMeta)}
                <div class="roster-identity">
                  <div class="roster-name">${escapeHtml(student.name)}</div>
                  <div class="roster-sub"><span class="mono">${escapeHtml(student.rollNo)}</span> &bull; ${escapeHtml(branchMeta.shortName)} &bull; ${escapeHtml(student.semester)}</div>
                </div>
              </div>
              <div class="roster-metrics">
                ${
                  isGuest
                    ? renderLockedBadge("Staff Only")
                    : `<span class="cgpa-chip ${cgpaStyle.pill}">${student.cgpa.toFixed(2)} CGPA</span>`
                }
              </div>
            </div>
          `;
        })
        .join("");
    }

    document.getElementById(
      "overview-watchlist-count"
    ).textContent = `${metrics.watchlist.length} Flagged`;
    const watchlistEl = document.getElementById("overview-watchlist");
    if (metrics.watchlist.length === 0) {
      watchlistEl.innerHTML = `<div class="empty-mini">All students have regular attendance and paid fees.</div>`;
    } else {
      watchlistEl.innerHTML = metrics.watchlist
        .slice(0, 4)
        .map((student) => {
          const branchMeta = CampusCore.Data.getBranchMeta(student.branch);
          const attColor = getAttendanceColor(student.attendance);
          return `
            <div class="roster-row-card" data-view-student="${student.id}" tabindex="0" role="button">
              <div class="roster-row-left">
                ${renderAvatar(student, branchMeta)}
                <div class="roster-identity">
                  <div class="roster-name">${escapeHtml(student.name)}</div>
                  <div class="roster-sub"><span class="mono">${escapeHtml(student.rollNo)}</span> &bull; ${escapeHtml(branchMeta.shortName)}</div>
                </div>
              </div>
              <div class="roster-metrics">
                <span class="mono" style="font-size:12px; color:${attColor}; font-weight:600;">${student.attendance}%</span>
                ${isGuest ? renderLockedBadge("Staff Only") : renderFeePill(student.feeStatus)}
              </div>
            </div>
          `;
        })
        .join("");
    }

    renderOverviewNotices(state);
  }

  function renderOverviewNotices(state) {
    const notices = Array.isArray(state.notices) ? [...state.notices] : [];
    const countEl = document.getElementById("overview-notices-count");
    const listEl = document.getElementById("overview-notices-list");
    if (!countEl || !listEl) return;

    const urgentCount = notices.filter((n) => n.priority === "Urgent").length;
    countEl.textContent = urgentCount > 0
      ? `${notices.length} Active (${urgentCount} Urgent)`
      : `${notices.length} Active`;

    if (notices.length === 0) {
      listEl.innerHTML = `<div class="empty-mini">No campus notices posted yet.</div>`;
      return;
    }

    notices.sort((a, b) => {
      if (a.priority === "Urgent" && b.priority !== "Urgent") return -1;
      if (a.priority !== "Urgent" && b.priority === "Urgent") return 1;
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    listEl.innerHTML = notices
      .slice(0, 3)
      .map((notice) => renderNoticeCardMarkup(notice))
      .join("");
  }

  function renderNoticeCardMarkup(notice) {
    const isUrgent = notice.priority === "Urgent";
    const canDel = CampusCore.Store.canDeleteNotice(notice);
    const audienceLabel = notice.audience || "All Campus";
    const audiencePillClass =
      audienceLabel === "All Campus"
        ? "pill-cyan"
        : CampusCore.Data.getBranchMeta(audienceLabel).pillClass || "pill-indigo";
    return `
      <article class="notice-item ${isUrgent ? "is-urgent" : ""}">
        <div class="notice-head">
          <div class="notice-badges">
            <span class="pill ${isUrgent ? "pill-rose" : "pill-indigo"}">
              <span class="pill-dot"></span>${isUrgent ? "Urgent" : "Notice"}
            </span>
            <span class="pill ${audiencePillClass}">${escapeHtml(audienceLabel)}</span>
          </div>
          <span class="mono notice-date">${escapeHtml(notice.date || "")}</span>
        </div>
        <h4 class="notice-title">${escapeHtml(notice.title)}</h4>
        ${
          notice.body
            ? `<p class="notice-body">${escapeHtml(notice.body)}</p>`
            : ""
        }
        <div class="notice-footer">
          <span class="notice-author">Posted by <strong>${escapeHtml(notice.postedBy || "Admin Office")}</strong> (${escapeHtml(notice.postedRole || "Admin")})</span>
          ${
            canDel
              ? `<button type="button" class="notice-delete-btn" data-delete-notice="${escapeHtml(notice.id)}" title="Delete notice">Remove</button>`
              : ""
          }
        </div>
      </article>
    `;
  }

  function renderNoticesPage(state) {
    const filters = state.noticeFilters || { search: "", priority: "", audience: "" };
    const searchEl = document.getElementById("notice-search-input");
    const prioEl = document.getElementById("notice-filter-priority");
    const audEl = document.getElementById("notice-filter-audience");
    if (searchEl && searchEl.value !== filters.search) searchEl.value = filters.search;
    if (prioEl) prioEl.value = filters.priority || "";
    if (audEl) audEl.value = filters.audience || "";

    const notices = Array.isArray(state.filteredNotices)
      ? state.filteredNotices
      : state.notices || [];
    const countEl = document.getElementById("notices-view-count");
    if (countEl) {
      const urgent = notices.filter((n) => n.priority === "Urgent").length;
      countEl.textContent =
        urgent > 0 ? `${notices.length} Shown (${urgent} Urgent)` : `${notices.length} Shown`;
    }

    const listEl = document.getElementById("notices-page-list");
    if (!listEl) return;
    if (notices.length === 0) {
      listEl.innerHTML = `<div class="surface-card empty-mini" style="grid-column:1 / -1;">No notices match your current search or filter.</div>`;
      return;
    }
    listEl.innerHTML = notices.map((n) => renderNoticeCardMarkup(n)).join("");
  }

  function renderDirectoryPagination(pagination, totalFiltered) {
    const barEl = document.getElementById("directory-pagination");
    if (!barEl) return;

    if (totalFiltered === 0) {
      barEl.hidden = true;
      return;
    }

    barEl.hidden = false;
    const p = pagination || {
      page: 1,
      pageSize: 10,
      totalPages: 1,
      totalItems: totalFiltered,
      startItem: 1,
      endItem: totalFiltered,
    };

    const rangeEl = document.getElementById("pagination-range-text");
    if (rangeEl) {
      rangeEl.textContent = `Showing ${p.startItem}–${p.endItem} of ${p.totalItems} student${p.totalItems === 1 ? "" : "s"}`;
    }

    const sizeEl = document.getElementById("pagination-size-select");
    if (sizeEl && String(sizeEl.value) !== String(p.pageSize)) {
      sizeEl.value = String(p.pageSize);
    }

    const prevBtn = document.getElementById("pagination-prev-btn");
    const nextBtn = document.getElementById("pagination-next-btn");
    if (prevBtn) prevBtn.disabled = p.page <= 1;
    if (nextBtn) nextBtn.disabled = p.page >= p.totalPages;

    const pagesEl = document.getElementById("pagination-pages");
    if (pagesEl) {
      const pages = [];
      if (p.totalPages <= 7) {
        for (let i = 1; i <= p.totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        if (p.page > 3) pages.push("...");
        const start = Math.max(2, p.page - 1);
        const end = Math.min(p.totalPages - 1, p.page + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (p.page < p.totalPages - 2) pages.push("...");
        pages.push(p.totalPages);
      }

      pagesEl.innerHTML = pages
        .map((item) => {
          if (item === "...") {
            return `<span class="page-ellipsis" aria-hidden="true">&hellip;</span>`;
          }
          const isActive = item === p.page;
          return `<button type="button" class="page-btn ${isActive ? "active" : ""}" data-page-num="${item}" ${isActive ? 'aria-current="page"' : ""}>${item}</button>`;
        })
        .join("");
    }
  }

  function renderDirectory(state) {
    const { students, filteredStudents, filters, viewMode, selectedIds } = state;
    const selectedSet = new Set(selectedIds || []);
    const pageList = Array.isArray(state.paginatedStudents)
      ? state.paginatedStudents
      : filteredStudents;

    document.getElementById("filter-branch").value = filters.branch;
    document.getElementById("filter-course").value = filters.course;
    document.getElementById("filter-status").value = filters.status;
    if (document.getElementById("filter-batch").value !== filters.batch) {
      document.getElementById("filter-batch").value = filters.batch;
    }
    document.getElementById("sort-select").value = filters.sort;

    const activeChips = [];
    if (filters.search.trim()) {
      activeChips.push({
        key: "search",
        label: "Search",
        value: filters.search.trim(),
      });
    }
    if (filters.branch) {
      activeChips.push({ key: "branch", label: "Branch", value: filters.branch });
    }
    if (filters.course) {
      activeChips.push({ key: "course", label: "Course", value: filters.course });
    }
    if (filters.status) {
      activeChips.push({ key: "status", label: "Status", value: filters.status });
    }
    if (filters.batch.trim()) {
      activeChips.push({
        key: "batch",
        label: "Batch",
        value: filters.batch.trim(),
      });
    }

    const chipsContainer = document.getElementById("active-filter-chips");
    chipsContainer.hidden = activeChips.length === 0;
    chipsContainer.innerHTML = activeChips
      .map(
        (chip) => `
        <span class="filter-chip">
          <span class="filter-chip-key">${escapeHtml(chip.label)}:</span>
          <span>${escapeHtml(chip.value)}</span>
          <button
            type="button"
            class="filter-chip-clear"
            data-clear-filter="${escapeHtml(chip.key)}"
            aria-label="Clear ${escapeHtml(chip.label)} filter"
          >&times;</button>
        </span>
      `
      )
      .join("");

    const activeCount = activeChips.length;
    const activePill = document.getElementById("active-filter-pill");
    activePill.hidden = activeCount === 0;
    document.getElementById("active-filter-count").textContent = activeCount;

    const archivedTotal = students.filter((s) => s.status === "Archived").length;
    const activeTotal = students.length - archivedTotal;
    const archivedBadge = document.getElementById("archived-count-badge");
    if (archivedBadge) archivedBadge.textContent = archivedTotal;

    document
      .querySelectorAll("#status-quick-pills [data-status-pill]")
      .forEach((pillBtn) => {
        pillBtn.classList.toggle(
          "active",
          pillBtn.dataset.statusPill === (filters.status || "")
        );
      });

    document.getElementById("directory-count-text").textContent =
      filters.status === "Archived"
        ? `Showing ${filteredStudents.length} of ${archivedTotal} archived student${archivedTotal === 1 ? "" : "s"}`
        : `Showing ${filteredStudents.length} of ${activeTotal} student${activeTotal === 1 ? "" : "s"}`;

    const [sortCol, sortDir] = String(filters.sort || "id-asc").split("-");
    document.querySelectorAll(".sort-header-btn[data-sort-col]").forEach((btn) => {
      const col = btn.dataset.sortCol;
      const isSorted = col === sortCol;
      btn.classList.toggle("is-sorted", isSorted);
      const indicator = btn.querySelector(".sort-indicator");
      if (indicator) {
        indicator.textContent = isSorted ? (sortDir === "asc" ? "▲" : "▼") : "⇅";
      }
    });

    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const canBulk = perms.isAdmin;
    const viewingArchived = filters.status === "Archived";

    const selectAllEl = document.getElementById("select-all-checkbox");
    if (selectAllEl) {
      const visibleSelectedCount = pageList.filter((s) =>
        selectedSet.has(s.id)
      ).length;
      selectAllEl.disabled = !canBulk || pageList.length === 0;
      selectAllEl.checked =
        canBulk &&
        pageList.length > 0 &&
        visibleSelectedCount === pageList.length;
      selectAllEl.indeterminate =
        canBulk &&
        visibleSelectedCount > 0 &&
        visibleSelectedCount < pageList.length;
    }

    const bulkBar = document.getElementById("bulk-action-bar");
    const showBulk = canBulk && selectedSet.size > 0 && state.activeView === "directory";
    bulkBar.hidden = !showBulk;
    document.getElementById("bulk-selected-count").textContent =
      selectedSet.size;
    const bulkRestoreBtn = document.getElementById("bulk-restore-btn");
    const bulkDeleteBtn = document.getElementById("bulk-delete-btn");
    if (bulkRestoreBtn) bulkRestoreBtn.hidden = !(canBulk && viewingArchived);
    if (bulkDeleteBtn) {
      bulkDeleteBtn.textContent = viewingArchived
        ? "Delete Permanently"
        : "Archive Selected";
    }

    const tableWrapper = document.getElementById("directory-table-wrapper");
    const cardGrid = document.getElementById("students-card-grid");
    const emptyState = document.getElementById("directory-empty");

    if (filteredStudents.length === 0) {
      tableWrapper.hidden = true;
      cardGrid.hidden = true;
      emptyState.hidden = false;
      renderDirectoryPagination(state.pagination, 0);
      return;
    }

    emptyState.hidden = true;

    if (viewMode === "table") {
      tableWrapper.hidden = false;
      cardGrid.hidden = true;
      renderTableRows(pageList, selectedSet, perms);
    } else {
      tableWrapper.hidden = true;
      cardGrid.hidden = false;
      renderCardGrid(pageList, selectedSet, perms);
    }

    renderDirectoryPagination(state.pagination, filteredStudents.length);
  }

  function renderTableRows(list, selectedSet = new Set(), perms = CampusCore.Store.getPermissions()) {
    const isGuest = !perms.canViewSensitive;
    const canBulk = perms.isAdmin;
    const tbody = document.getElementById("students-table-body");
    tbody.innerHTML = list
      .map((s) => {
        const branchMeta = CampusCore.Data.getBranchMeta(s.branch);
        const cgpaStyle = getCgpaStyle(s.cgpa);
        const attColor = getAttendanceColor(s.attendance);
        const isSelected = canBulk && selectedSet.has(s.id);
        const canEditThis = CampusCore.Store.canEditStudentRecord(s);
        const emailText = isGuest ? maskEmail(s.email) : s.email;
        const phoneText = isGuest ? maskPhone(s.mobile) : s.mobile;
        return `
          <tr class="${isSelected ? "row-selected" : ""}">
            <td class="td-check">
              <input
                type="checkbox"
                class="custom-checkbox"
                data-select-student="${s.id}"
                ${isSelected ? "checked" : ""}
                ${canBulk ? "" : "disabled"}
                aria-label="Select ${escapeHtml(s.name)}"
              />
            </td>
            <td>
              <button type="button" class="student-cell-btn" data-view-student="${s.id}">
                ${renderAvatar(s, branchMeta)}
                <div class="student-cell-meta">
                  <div class="student-cell-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</div>
                  <div class="student-cell-email" title="${escapeHtml(emailText)}">${escapeHtml(emailText)}</div>
                </div>
              </button>
            </td>
            <td>
              <div class="roll-stack">
                <span class="roll-primary">${escapeHtml(s.rollNo)}</span>
                <span class="id-sub">${escapeHtml(s.admissionNo || "")} &bull; ${escapeHtml(s.semester)}</span>
              </div>
            </td>
            <td>
              <div class="branch-batch-stack">
                <span class="pill ${branchMeta.pillClass}">${escapeHtml(branchMeta.shortName)}</span>
                <div class="course-meta"><span class="mono">${escapeHtml(s.batch)}</span> &bull; ${escapeHtml(s.course)}</div>
              </div>
            </td>
            <td class="mono" style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">
              ${escapeHtml(phoneText)}
            </td>
            <td>
              ${
                isGuest
                  ? renderLockedBadge("Staff Only")
                  : `<span class="pill ${cgpaStyle.pill} mono">${s.cgpa.toFixed(2)}</span>`
              }
            </td>
            <td>
              <div class="attendance-cell">
                <div class="attendance-bar">
                  <div class="attendance-bar-fill" style="width:${s.attendance}%; background:${attColor};"></div>
                </div>
                <span class="mono" style="font-size:12px; color:${attColor}; font-weight:600;">${s.attendance}%</span>
              </div>
            </td>
            <td>${isGuest ? renderLockedBadge("Staff Only") : renderFeePill(s.feeStatus)}</td>
            <td>${renderStatusPill(s.status)}</td>
            <td class="td-actions">
              <div class="row-actions">
                <button type="button" class="action-icon-btn" data-view-student="${s.id}" title="${perms.canPrintRecord ? "View & Print Record" : "View Profile"}" aria-label="View details for ${escapeHtml(s.name)}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                ${
                  s.status === "Archived"
                    ? `${
                        CampusCore.Store.canRestoreStudent(s)
                          ? `<button type="button" class="action-icon-btn restore" data-restore-student="${s.id}" title="Restore Student" aria-label="Restore ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                            </button>`
                          : ""
                      }
                      ${
                        perms.canDeleteStudent
                          ? `<button type="button" class="action-icon-btn delete" data-permanent-delete-student="${s.id}" title="Delete Permanently" aria-label="Permanently delete ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                            </button>`
                          : ""
                      }`
                    : `${
                        canEditThis
                          ? `<button type="button" class="action-icon-btn edit" data-edit-student="${s.id}" title="${perms.isTeacher ? "Edit CGPA & Attendance" : "Edit Details"}" aria-label="Edit ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                            </button>`
                          : ""
                      }
                      ${
                        perms.canArchiveStudent
                          ? `<button type="button" class="action-icon-btn delete" data-archive-student="${s.id}" title="Archive Student" aria-label="Archive ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
                            </button>`
                          : ""
                      }`
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderCardGrid(list, selectedSet = new Set(), perms = CampusCore.Store.getPermissions()) {
    const isGuest = !perms.canViewSensitive;
    const canBulk = perms.isAdmin;
    const grid = document.getElementById("students-card-grid");
    grid.innerHTML = list
      .map((s) => {
        const branchMeta = CampusCore.Data.getBranchMeta(s.branch);
        const cgpaStyle = getCgpaStyle(s.cgpa);
        const attColor = getAttendanceColor(s.attendance);
        const isSelected = canBulk && selectedSet.has(s.id);
        const canEditThis = CampusCore.Store.canEditStudentRecord(s);
        const emailText = isGuest ? maskEmail(s.email) : s.email;
        const phoneText = isGuest ? maskPhone(s.mobile) : s.mobile;
        return `
          <article class="student-grid-card ${isSelected ? "card-selected" : ""}" style="--card-accent:${branchMeta.color};">
            <div class="sg-card-head">
              <div class="sg-identity">
                ${renderAvatar(s, branchMeta)}
                <button type="button" class="sg-name-btn" data-view-student="${s.id}">
                  <div class="sg-name">${escapeHtml(s.name)}</div>
                  <div class="sg-roll">${escapeHtml(s.rollNo)} &bull; ${escapeHtml(s.semester)}</div>
                </button>
              </div>
              <div class="sg-head-right">
                ${renderStatusPill(s.status)}
                ${
                  canBulk
                    ? `<input
                        type="checkbox"
                        class="custom-checkbox"
                        data-select-student="${s.id}"
                        ${isSelected ? "checked" : ""}
                        aria-label="Select ${escapeHtml(s.name)}"
                      />`
                    : ""
                }
              </div>
            </div>

            <div class="sg-metrics-strip">
              <div>
                <div class="sg-metric-label">CGPA</div>
                ${
                  isGuest
                    ? `<div style="margin-top:4px;">${renderLockedBadge()}</div>`
                    : `<div class="sg-metric-val" style="color:${cgpaStyle.color}">${s.cgpa.toFixed(2)} <span style="font-size:11px; color:var(--text-muted)">/ 10</span></div>`
                }
              </div>
              <div>
                <div class="sg-metric-label">Attendance</div>
                <div class="attendance-cell" style="margin-top:5px;">
                  <div class="attendance-bar">
                    <div class="attendance-bar-fill" style="width:${s.attendance}%; background:${attColor};"></div>
                  </div>
                  <span class="mono" style="font-size:12.5px; color:${attColor}; font-weight:600;">${s.attendance}%</span>
                </div>
              </div>
            </div>

            <div class="sg-details-grid">
              <div class="sg-detail-item">
                <div class="sg-detail-label">Branch</div>
                <div class="sg-detail-value">${escapeHtml(branchMeta.shortName)}</div>
              </div>
              <div class="sg-detail-item">
                <div class="sg-detail-label">Course</div>
                <div class="sg-detail-value">${escapeHtml(s.course)}</div>
              </div>
              <div class="sg-detail-item">
                <div class="sg-detail-label">Batch</div>
                <div class="sg-detail-value mono">${escapeHtml(s.batch)}</div>
              </div>
              <div class="sg-detail-item">
                <div class="sg-detail-label">Fee Status</div>
                <div class="sg-detail-value">${isGuest ? renderLockedBadge("Staff Only") : renderFeePill(s.feeStatus)}</div>
              </div>
              <div class="sg-detail-item">
                <div class="sg-detail-label">Phone</div>
                <div class="copy-inline-row">
                  <span class="sg-detail-value mono">${escapeHtml(phoneText)}</span>
                  ${
                    isGuest
                      ? ""
                      : `<button
                          type="button"
                          class="copy-btn"
                          data-copy-text="${escapeHtml(s.mobile)}"
                          data-copy-label="phone"
                          title="Copy phone number"
                          aria-label="Copy phone number"
                        >${COPY_ICON_SVG}</button>`
                  }
                </div>
              </div>
              <div class="sg-detail-item">
                <div class="sg-detail-label">Email</div>
                <div class="copy-inline-row">
                  <span class="sg-detail-value" title="${escapeHtml(emailText)}">${escapeHtml(emailText)}</span>
                  ${
                    isGuest
                      ? ""
                      : `<button
                          type="button"
                          class="copy-btn"
                          data-copy-text="${escapeHtml(s.email)}"
                          data-copy-label="email"
                          title="Copy email address"
                          aria-label="Copy email address"
                        >${COPY_ICON_SVG}</button>`
                  }
                </div>
              </div>
            </div>

            <div class="sg-card-footer">
              <button type="button" class="btn-ghost-sm" data-view-student="${s.id}">
                ${perms.canPrintRecord ? "View &amp; Print &rarr;" : "View Details &rarr;"}
              </button>
              <div class="row-actions">
                ${
                  s.status === "Archived"
                    ? `${
                        CampusCore.Store.canRestoreStudent(s)
                          ? `<button type="button" class="action-icon-btn restore" data-restore-student="${s.id}" title="Restore Student" aria-label="Restore ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                            </button>`
                          : ""
                      }
                      ${
                        perms.canDeleteStudent
                          ? `<button type="button" class="action-icon-btn delete" data-permanent-delete-student="${s.id}" title="Delete Permanently" aria-label="Permanently delete ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                            </button>`
                          : ""
                      }`
                    : `${
                        canEditThis
                          ? `<button type="button" class="action-icon-btn edit" data-edit-student="${s.id}" title="${perms.isTeacher ? "Edit CGPA & Attendance" : "Edit Details"}" aria-label="Edit ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                            </button>`
                          : ""
                      }
                      ${
                        perms.canArchiveStudent
                          ? `<button type="button" class="action-icon-btn delete" data-archive-student="${s.id}" title="Archive Student" aria-label="Archive ${escapeHtml(s.name)}">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
                            </button>`
                          : ""
                      }`
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function formatIsoDateLabel(isoDate) {
    const parts = String(isoDate || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const formatted = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return isoDate === todayIso ? `${formatted} (Today)` : formatted;
  }

  function renderAttendance(state) {
    const list = state.attendanceStudents || [];
    const selectedDate = state.dailyAttendance?.date || state.attendanceFilters?.date || "";
    const marks = state.dailyAttendance?.marks || {};
    const dateBadge = document.getElementById("attendance-date-badge");
    if (dateBadge) {
      dateBadge.textContent = formatIsoDateLabel(selectedDate);
    }

    const datePicker = document.getElementById("att-date-picker");
    if (datePicker && datePicker.value !== selectedDate) {
      datePicker.value = selectedDate;
    }

    document.getElementById("att-filter-branch").value =
      state.attendanceFilters.branch;
    if (
      document.getElementById("att-filter-batch").value !==
      state.attendanceFilters.batch
    ) {
      document.getElementById("att-filter-batch").value =
        state.attendanceFilters.batch;
    }

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let unmarkedCount = 0;

    list.forEach((s) => {
      const m = marks[s.id];
      if (m === "Present") presentCount += 1;
      else if (m === "Late") lateCount += 1;
      else if (m === "Absent") absentCount += 1;
      else if (m === "Excused") excusedCount += 1;
      else unmarkedCount += 1;
    });

    document.getElementById("attendance-tally").innerHTML = `
      <span class="mono" style="color:var(--pill-emerald-text); font-weight:600;">Present: ${presentCount}</span>
      <span class="mono" style="color:var(--pill-amber-text); font-weight:600;">Late: ${lateCount}</span>
      <span class="mono" style="color:var(--pill-rose-text); font-weight:600;">Absent: ${absentCount}</span>
      <span class="mono" style="color:var(--pill-cyan-text); font-weight:600;">Excused: ${excusedCount}</span>
      <span class="mono" style="color:var(--text-muted);">Pending: ${unmarkedCount}</span>
    `;

    const tbody = document.getElementById("attendance-table-body");
    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding:34px; color:var(--text-muted);">
            No active students match the selected branch or batch.
          </td>
        </tr>
      `;
      return;
    }

    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    tbody.innerHTML = list
      .map((s) => {
        const branchMeta = CampusCore.Data.getBranchMeta(s.branch);
        const attColor = getAttendanceColor(s.attendance);
        const dateMark = marks[s.id];
        const canMark = CampusCore.Store.canMarkStudentAttendance(s);
        const loggedRatio =
          s.loggedTotalDays > 0
            ? ` · ${s.loggedPresentDays}/${s.loggedTotalDays} register`
            : "";
        let actionHtml = "";
        if (perms.isGuest) {
          actionHtml = renderLockedBadge("Login to Mark");
        } else if (!canMark) {
          actionHtml = `<span class="pill" style="color:var(--text-muted); background:var(--surface-subtle);">Dept Locked</span>`;
        } else {
          actionHtml = `
            <div class="att-btn-group">
              <button type="button" class="att-btn present ${dateMark === "Present" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Present">Present</button>
              <button type="button" class="att-btn late ${dateMark === "Late" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Late">Late</button>
              <button type="button" class="att-btn absent ${dateMark === "Absent" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Absent">Absent</button>
              <button type="button" class="att-btn excused ${dateMark === "Excused" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Excused">Excused</button>
            </div>
          `;
        }
        return `
          <tr>
            <td>
              <button type="button" class="student-cell-btn" data-view-student="${s.id}">
                ${renderAvatar(s, branchMeta)}
                <div>
                  <div class="student-cell-name">${escapeHtml(s.name)}</div>
                  <div class="student-cell-email">${escapeHtml(s.course)} &bull; ${escapeHtml(s.batch)}</div>
                </div>
              </button>
            </td>
            <td class="mono" style="font-weight:600;">${escapeHtml(s.rollNo)}</td>
            <td>
              <span class="pill ${branchMeta.pillClass}">${escapeHtml(branchMeta.shortName)}</span>
              <div class="course-meta">${escapeHtml(s.semester)}</div>
            </td>
            <td>
              <div class="attendance-cell">
                <div class="attendance-bar">
                  <div class="attendance-bar-fill" style="width:${s.attendance}%; background:${attColor};"></div>
                </div>
                <span class="mono" style="font-size:12.5px; color:${attColor}; font-weight:600;">
                  ${s.attendance}%
                </span>
                <span class="mono" style="font-size:11px; color:var(--text-muted);">
                  (${s.classesAttended}/${s.classesHeld}${loggedRatio})
                </span>
              </div>
            </td>
            <td class="td-actions">${actionHtml}</td>
          </tr>
        `;
      })
      .join("");

    renderAttendanceDaywiseRegister(state);
  }

  function formatShortDayHeader(isoStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoStr || ""))) return isoStr;
    const [y, m, d] = isoStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  }

  function renderDayStatusChip(mark) {
    if (mark === "Present") return `<span class="att-day-chip is-present" title="Present">P</span>`;
    if (mark === "Late") return `<span class="att-day-chip is-late" title="Late">L</span>`;
    if (mark === "Absent") return `<span class="att-day-chip is-absent" title="Absent">A</span>`;
    if (mark === "Excused") return `<span class="att-day-chip is-excused" title="Excused">E</span>`;
    return `<span class="att-day-chip is-none" title="Not Marked">&mdash;</span>`;
  }

  function renderAttendanceDaywiseRegister(state) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const scopeEl = document.getElementById("attendance-register-scope");
    const lockedEl = document.getElementById("attendance-register-locked");
    const wrapEl = document.getElementById("attendance-register-table-wrap");
    const headEl = document.getElementById("attendance-register-head");
    const bodyEl = document.getElementById("attendance-register-body");
    if (!headEl || !bodyEl || !lockedEl || !wrapEl) return;

    if (perms.isGuest) {
      if (scopeEl) scopeEl.textContent = "Staff Only";
      lockedEl.hidden = false;
      wrapEl.hidden = true;
      return;
    }

    lockedEl.hidden = true;
    wrapEl.hidden = false;
    if (scopeEl) {
      scopeEl.textContent = perms.isAdmin
        ? "All Campus"
        : perms.department && perms.department !== "All"
          ? `${perms.department} Dept`
          : "All Departments";
    }

    const recentDates = Array.isArray(state.attendanceDates) ? state.attendanceDates : [];
    const log = state.attendanceLog || {};
    const students = (state.attendanceStudents || []).filter((s) =>
      perms.isAdmin || !perms.department || perms.department === "All" || s.branch === perms.department
    );

    headEl.innerHTML = `
      <tr>
        <th scope="col">Student</th>
        <th scope="col">Register Totals (P/L/A/E)</th>
        <th scope="col">Overall %</th>
        ${recentDates
          .map((d) => `<th scope="col" class="mono" style="font-size:11px; text-align:center;">${escapeHtml(formatShortDayHeader(d))}</th>`)
          .join("")}
        <th scope="col" class="th-actions">Day-Wise Log</th>
      </tr>
    `;

    if (students.length === 0) {
      bodyEl.innerHTML = `
        <tr>
          <td colspan="${4 + recentDates.length}" style="text-align:center; padding:28px; color:var(--text-muted);">
            No students match your department/filter for the register.
          </td>
        </tr>
      `;
      return;
    }

    bodyEl.innerHTML = students
      .map((s) => {
        const branchMeta = CampusCore.Data.getBranchMeta(s.branch);
        const attColor = getAttendanceColor(s.attendance);
        const pCount = s.loggedStrictPresentDays ?? 0;
        const lCount = s.loggedLateDays ?? 0;
        const aCount = s.loggedAbsentDays ?? 0;
        const eCount = s.loggedExcusedDays ?? 0;
        return `
          <tr>
            <td>
              <div class="student-cell-btn" style="cursor:default;">
                ${renderAvatar(s, branchMeta)}
                <div>
                  <div class="student-cell-name">${escapeHtml(s.name)}</div>
                  <div class="student-cell-email mono">${escapeHtml(s.rollNo)} &bull; ${escapeHtml(branchMeta.code)}</div>
                </div>
              </div>
            </td>
            <td class="mono" style="font-size:12px;">
              <span style="color:var(--pill-emerald-text); font-weight:600;">${pCount}P</span> /
              <span style="color:var(--pill-amber-text); font-weight:600;">${lCount}L</span> /
              <span style="color:var(--pill-rose-text); font-weight:600;">${aCount}A</span> /
              <span style="color:var(--pill-cyan-text); font-weight:600;">${eCount}E</span>
            </td>
            <td>
              <span class="mono" style="font-weight:700; color:${attColor};">${s.attendance}%</span>
              <span class="mono" style="font-size:11px; color:var(--text-muted);">(${s.classesAttended}/${s.classesHeld})</span>
            </td>
            ${recentDates
              .map((d) => `<td style="text-align:center;">${renderDayStatusChip(log[d]?.[s.id])}</td>`)
              .join("")}
            <td class="td-actions">
              <button type="button" class="btn-secondary-sm" style="height:30px; padding:0 10px; font-size:12px;" data-view-att-history="${s.id}">
                View Day Log
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function formatCurrency(val) {
    return `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;
  }

  function renderFees(state, fullMetrics) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const isGuest = !perms.canViewSensitive;
    const totalSafe = fullMetrics.total || 1;
    const paidPct = Math.round((fullMetrics.feeCounts.Paid / totalSafe) * 100);

    document.getElementById("fee-summary-cards").innerHTML = `
      <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan)); --kpi-icon-bg: var(--accent-emerald-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Fees Collected</span>
          ${isGuest ? renderLockedBadge("Staff Only") : `<span class="pill pill-emerald mono">${paidPct}% Paid</span>`}
        </div>
        <div class="kpi-value">${isGuest ? "&bull;&bull;&bull;&bull;" : formatCurrency(fullMetrics.totalCollected)}</div>
        <div class="kpi-foot"><span>${isGuest ? "Staff Only" : `${fullMetrics.feeCounts.Paid} fully paid students`}</span></div>
      </article>

      <article class="kpi-card" style="--kpi-accent: var(--accent-amber); --kpi-top-grad: linear-gradient(90deg, var(--accent-amber), var(--accent-indigo)); --kpi-icon-bg: var(--accent-amber-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Partial Payments</span>
          <span class="pill pill-amber mono">Installments</span>
        </div>
        <div class="kpi-value">${isGuest ? "&bull;&bull;" : fullMetrics.feeCounts.Partial}</div>
        <div class="kpi-foot"><span>${isGuest ? "Staff Only" : `${fullMetrics.feeCounts.Pending} unpaid students`}</span></div>
      </article>

      <article class="kpi-card" style="--kpi-accent: var(--accent-rose); --kpi-top-grad: linear-gradient(90deg, var(--accent-rose), var(--accent-amber)); --kpi-icon-bg: var(--accent-rose-soft);">
        <div class="kpi-top">
          <span class="kpi-label">Total Balance Due</span>
          <span class="pill pill-rose mono">Receivable</span>
        </div>
        <div class="kpi-value">${isGuest ? "&bull;&bull;&bull;&bull;" : formatCurrency(fullMetrics.totalDue)}</div>
        <div class="kpi-foot"><span>Across ${isGuest ? "—" : fullMetrics.pendingFeeTotal} pending/partial accounts</span></div>
      </article>
    `;

    document.getElementById("fee-filter-branch").value =
      state.feeFilters.branch;
    document.getElementById("fee-filter-status").value =
      state.feeFilters.feeStatus;
    document.getElementById("fee-filter-semester").value =
      state.feeFilters.semester;

    const list = state.feeStudents || [];
    const tbody = document.getElementById("fee-table-body");
    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding:34px; color:var(--text-muted);">
            No fee records match the selected filters.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list
      .map((s) => {
        const branchMeta = CampusCore.Data.getBranchMeta(s.branch);
        const phoneText = isGuest ? maskPhone(s.mobile) : s.mobile;
        const hasReceipt = s.paidAmount > 0 && Boolean(s.lastReceiptNo);
        const hasBalance = (s.balanceDue || 0) > 0;

        let feeActionHtml = "";
        if (isGuest) {
          feeActionHtml = renderLockedBadge("Staff Only");
        } else if (!perms.canEditFees) {
          feeActionHtml = `<span class="pill" style="color:var(--text-muted); background:var(--surface-subtle);">Admin Only</span>`;
        } else {
          feeActionHtml = `
            <div class="row-actions">
              ${
                hasBalance
                  ? `<button type="button" class="fee-action-btn" data-open-payment="${s.id}">Record Payment</button>`
                  : `<span class="pill pill-emerald" style="font-size:11px;">Settled</span>`
              }
              ${
                hasReceipt
                  ? `<button type="button" class="btn-secondary-sm" style="height:30px; padding:0 10px; font-size:12px;" data-print-receipt="${s.id}" title="View & Print Fee Receipt">Print Receipt</button>`
                  : ""
              }
            </div>
          `;
        }

        const breakdownHtml = isGuest
          ? renderLockedBadge("Staff Only")
          : `
            <div class="fee-breakdown-cell">
              <div class="fee-breakdown-amounts">${formatCurrency(s.paidAmount)} / ${formatCurrency(s.totalFee)}</div>
              <div class="fee-breakdown-sub">
                ${
                  hasBalance
                    ? `<span style="color:var(--pill-rose-text); font-weight:600;">Due: ${formatCurrency(s.balanceDue)}</span>`
                    : `<span style="color:var(--pill-emerald-text); font-weight:600;">Zero Balance</span>`
                }
                ${s.lastReceiptNo ? ` &bull; <span class="mono">${escapeHtml(s.lastReceiptNo)}</span> (${escapeHtml(s.paymentMode || "UPI")})` : ""}
              </div>
            </div>
          `;

        return `
          <tr>
            <td>
              <button type="button" class="student-cell-btn" data-view-student="${s.id}">
                ${renderAvatar(s, branchMeta)}
                <div>
                  <div class="student-cell-name">${escapeHtml(s.name)}</div>
                  <div class="student-cell-email">${escapeHtml(phoneText)}</div>
                </div>
              </button>
            </td>
            <td class="mono" style="font-weight:600;">${escapeHtml(s.rollNo)}</td>
            <td>
              <span class="pill ${branchMeta.pillClass}">${escapeHtml(branchMeta.shortName)}</span>
              <div class="course-meta">${escapeHtml(s.semester)} &bull; <span class="mono">${escapeHtml(s.batch)}</span></div>
            </td>
            <td>${breakdownHtml}</td>
            <td>${isGuest ? renderLockedBadge("Staff Only") : renderFeePill(s.feeStatus)}</td>
            <td class="td-actions">${feeActionHtml}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderDepartments(metrics, state = {}) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const isGuest = !perms.canViewSensitive;
    const palette = CampusCore.Data.getThemePalette();

    const deptSub = document.getElementById("dept-matrix-subtitle");
    if (deptSub) {
      deptSub.textContent = `Overview of all ${metrics.branchBreakdown.length} college departments`;
    }

    const deptActionTh = document.getElementById("dept-matrix-action-th");
    if (deptActionTh) deptActionTh.hidden = !perms.canRemoveBranch;
    const branchTotal = metrics.branchBreakdown.length;

    // 1. Department Breakdown Table
    document.getElementById("analytics-branch-matrix").innerHTML =
      metrics.branchBreakdown
        .map((b) => {
          const attColor = getAttendanceColor(b.avgAttendance);
          return `
          <tr>
            <td>
              <span class="pill ${b.pillClass}">${escapeHtml(b.name)}</span>
            </td>
            <td class="mono"><strong>${b.count}</strong></td>
            <td class="mono">${isGuest ? renderLockedBadge("Staff Only") : b.count > 0 ? b.avgCgpa.toFixed(2) : "—"}</td>
            <td>
              ${
                b.count > 0
                  ? `<div class="attendance-cell">
                      <div class="attendance-bar">
                        <div class="attendance-bar-fill" style="width:${Math.round(b.avgAttendance)}%; background:${attColor};"></div>
                      </div>
                      <span class="mono" style="font-size:12.5px; color:${attColor}; font-weight:600;">${Math.round(b.avgAttendance)}%</span>
                    </div>`
                  : `<span style="color:var(--text-muted)">—</span>`
              }
            </td>
            <td>
              ${
                isGuest
                  ? renderLockedBadge("Staff Only")
                  : b.pendingFees > 0
                    ? `<span class="pill pill-rose mono">${b.pendingFees} Due</span>`
                    : `<span class="pill pill-emerald mono">All Paid</span>`
              }
            </td>
            <td>
              ${
                b.topStudent
                  ? `<span style="font-weight:500;">${escapeHtml(b.topStudent.name)}</span> ${isGuest ? "" : `<span class="mono" style="font-size:11.5px; color:var(--pill-emerald-text)">(${b.topStudent.cgpa.toFixed(2)})</span>`}`
                  : `<span style="color:var(--text-muted)">No students</span>`
              }
            </td>
            ${
              perms.canRemoveBranch
                ? `<td class="td-actions">
                    <button
                      type="button"
                      class="btn-danger-sm"
                      style="height:28px; padding:0 10px; font-size:12px;"
                      data-remove-branch="${escapeHtml(b.name)}"
                      ${branchTotal <= 1 ? "disabled title=\"Keep at least one branch\"" : `title="Remove ${escapeHtml(b.name)}"`}
                    >
                      Remove
                    </button>
                  </td>`
                : ""
            }
          </tr>
        `;
        })
        .join("");

    // 2. Batch Summary Table
    const batchBody = document.getElementById("department-batch-matrix");
    if (metrics.batchBreakdown.length === 0) {
      batchBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No batches available.</td></tr>`;
    } else {
      batchBody.innerHTML = metrics.batchBreakdown
        .map(
          (row) => `
          <tr>
            <td class="mono" style="font-weight:600;">${escapeHtml(row.batch)}</td>
            <td class="mono">${row.count}</td>
            <td class="mono">${isGuest ? "&bull;&bull;&bull;&bull;" : row.avgCgpa.toFixed(2)}</td>
            <td class="mono">${Math.round(row.avgAttendance)}%</td>
            <td>
              ${
                isGuest
                  ? renderLockedBadge("Staff Only")
                  : row.pendingFees > 0
                    ? `<span class="pill pill-amber mono">${row.pendingFees} Due</span>`
                    : `<span class="pill pill-emerald mono">Cleared</span>`
              }
            </td>
          </tr>
        `
        )
        .join("");
    }

    // 3. SVG Status Donut
    const total = metrics.total;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    const segments = [
      { label: "Active", count: metrics.statusCounts.Active, color: palette.emerald },
      { label: "On Leave", count: metrics.statusCounts["On Leave"], color: palette.amber },
      { label: "Graduated", count: metrics.statusCounts.Graduated, color: palette.indigo },
    ];

    let cumulativeOffset = 0;
    const arcsSvg =
      total === 0
        ? `<circle cx="85" cy="85" r="${radius}" fill="none" stroke="${palette.track}" stroke-width="18" />`
        : segments
            .map((seg) => {
              if (seg.count === 0) return "";
              const sliceLength = (seg.count / total) * circumference;
              const dashArray = `${sliceLength} ${circumference - sliceLength}`;
              const offset = -cumulativeOffset;
              cumulativeOffset += sliceLength;
              return `
                <circle
                  cx="85"
                  cy="85"
                  r="${radius}"
                  fill="none"
                  stroke="${seg.color}"
                  stroke-width="18"
                  stroke-dasharray="${dashArray}"
                  stroke-dashoffset="${offset}"
                  transform="rotate(-90 85 85)"
                />
              `;
            })
            .join("");

    document.getElementById("analytics-status-donut").innerHTML = `
      <div class="donut-svg-wrap">
        <svg width="170" height="170" viewBox="0 0 170 170" aria-label="Student status chart">
          <circle cx="85" cy="85" r="${radius}" fill="none" stroke="${palette.track}" stroke-width="18" />
          ${arcsSvg}
        </svg>
        <div class="donut-center">
          <span class="donut-total">${total}</span>
          <span class="donut-caption">Total Students</span>
        </div>
      </div>
      <div class="donut-legend">
        ${segments
          .map((seg) => {
            const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
            return `
              <div class="legend-item">
                <span class="legend-left">
                  <span class="branch-dot" style="background:${seg.color}"></span>
                  ${seg.label}
                </span>
                <span class="legend-right">${seg.count} (${pct}%)</span>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    // 4. CGPA & Attendance Bands
    const totalSafe = total || 1;
    const renderTierRows = (tiers) =>
      tiers
        .map((t) => {
          const pct = Math.round((t.count / totalSafe) * 100);
          return `
            <div class="tier-row">
              <span class="tier-label">${escapeHtml(t.label)}</span>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%; background:${t.color};"></div>
              </div>
              <span class="tier-count">${t.count}</span>
            </div>
          `;
        })
        .join("");

    document.getElementById("analytics-tiers").innerHTML = `
      <div>
        <div class="tier-group-title">CGPA Divisions</div>
        <div class="tier-list">${renderTierRows(metrics.cgpaTiers)}</div>
      </div>
      <div>
        <div class="tier-group-title">Attendance Brackets</div>
        <div class="tier-list">${renderTierRows(metrics.attendanceTiers)}</div>
      </div>
    `;

    // 5. Course Breakdown
    document.getElementById("analytics-course-split").innerHTML = `
      <div class="program-chips-grid">
        ${metrics.courseBreakdown
          .map(
            (c) => `
            <div class="program-chip-card">
              <div class="program-chip-name">${escapeHtml(c.course)}</div>
              <div class="program-chip-count">${c.count}</div>
              <div class="sg-detail-label" style="margin-top:2px;">${c.share}% of students</div>
            </div>
          `
          )
          .join("")}
      </div>
    `;
  }

  function renderDetailModal(student) {
    const perms = CampusCore.Store.getPermissions();
    const isOwnStudentRecord =
      perms.isStudent &&
      CampusCore.Store.getLinkedStudent()?.id === Number(student.id);
    const isGuest = !perms.canViewSensitive && !isOwnStudentRecord;
    const canEditThis = CampusCore.Store.canEditStudentRecord(student);
    const branchMeta = CampusCore.Data.getBranchMeta(student.branch);
    const cgpaStyle = getCgpaStyle(student.cgpa);
    const attColor = getAttendanceColor(student.attendance);

    let standing = "Needs Help";
    let standingPill = "pill-rose";
    if (student.cgpa >= 9.0) {
      standing = "Distinction";
      standingPill = "pill-emerald";
    } else if (student.cgpa >= 8.0) {
      standing = "First Class";
      standingPill = "pill-cyan";
    } else if (student.cgpa >= 6.5) {
      standing = "Second Class";
      standingPill = "pill-indigo";
    }

    const ringRadius = 42;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const dashFilled = (student.attendance / 100) * ringCircumference;
    const cgpaPct = Math.min(100, Math.max(0, (student.cgpa / 10) * 100));
    const emailDisplay = isGuest ? maskEmail(student.email) : student.email;
    const phoneDisplay = isGuest ? maskPhone(student.mobile) : student.mobile;

    const college = getCollegeBranding();
    document.getElementById("detail-modal-header").innerHTML = `
      ${renderAvatar(student, branchMeta, "avatar-detail", {
        zoomable: true,
        subtitle: `${student.rollNo} · ${student.branch}`,
      })}
      <div>
        <div class="drawer-kicker" style="margin-bottom:2px;">${escapeHtml(college.label)} &bull; ${escapeHtml(college.year)}</div>
        <h2 class="modal-title" id="detail-modal-name">${escapeHtml(student.name)}</h2>
        <div class="sg-roll">${escapeHtml(student.rollNo)} &bull; ${escapeHtml(student.semester)} &bull; ${escapeHtml(branchMeta.shortName)}</div>
      </div>
    `;

    document.getElementById("detail-modal-body").innerHTML = `
      <div class="profile-hero-grid">
        <div class="attendance-ring-card">
          <div class="attendance-ring-wrap">
            <svg width="108" height="108" viewBox="0 0 108 108" aria-label="Attendance ${student.attendance}%">
              <circle cx="54" cy="54" r="${ringRadius}" fill="none" stroke="var(--track-bg)" stroke-width="9" />
              <circle
                cx="54"
                cy="54"
                r="${ringRadius}"
                fill="none"
                stroke="${attColor}"
                stroke-width="9"
                stroke-linecap="round"
                stroke-dasharray="${dashFilled} ${ringCircumference - dashFilled}"
                transform="rotate(-90 54 54)"
              />
            </svg>
            <div class="attendance-ring-center">
              <span class="attendance-ring-val" style="color:${attColor};">${student.attendance}%</span>
              <span class="attendance-ring-sub">Attendance</span>
            </div>
          </div>
          <span class="mono" style="font-size:11.5px; color:var(--text-muted);">${student.classesAttended}/${student.classesHeld} classes</span>
        </div>

        <div class="perf-summary-card">
          <div>
            <div class="perf-summary-head">
              <span class="detail-stat-label">Academic &amp; Fee Summary</span>
              ${renderStatusPill(student.status)}
            </div>
            ${
              isGuest
                ? `<div style="margin-top:12px;">${renderLockedBadge()}</div>`
                : `<div class="detail-stat-val mono" style="font-size:24px; color:${cgpaStyle.color}; margin-top:6px;">
                    ${student.cgpa.toFixed(2)} <span style="font-size:13px; color:var(--text-muted);">/ 10.00 CGPA</span>
                  </div>
                  <div class="cgpa-scale-track">
                    <div class="cgpa-scale-fill" style="width:${cgpaPct}%; background:${cgpaStyle.color};"></div>
                  </div>`
            }
          </div>

          <div class="perf-insights-row">
            ${
              isGuest
                ? `${renderLockedBadge("Fee & Standing Locked")}
                   <span class="pill ${branchMeta.pillClass}">${escapeHtml(student.course)}</span>
                   <span class="pill pill-indigo mono">${escapeHtml(student.batch)}</span>
                   <span class="pill pill-cyan">${escapeHtml(student.semester)}</span>`
                : `<span class="pill ${standingPill}">${standing}</span>
                   ${renderFeePill(student.feeStatus)}
                   <span class="pill ${branchMeta.pillClass}">${escapeHtml(student.course)}</span>
                   <span class="pill pill-indigo mono">${escapeHtml(student.batch)}</span>
                   <span class="pill pill-cyan">${escapeHtml(student.semester)}</span>`
            }
          </div>
        </div>
      </div>

      <div class="detail-grid detail-grid-3">
        <div class="detail-stat-box">
          <div class="detail-stat-label">Admission No</div>
          <div class="detail-stat-val mono">${escapeHtml(student.admissionNo || "—")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Roll No</div>
          <div class="detail-stat-val mono">${escapeHtml(student.rollNo || "—")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Department / Branch</div>
          <div class="detail-stat-val">${escapeHtml(student.branch)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Course</div>
          <div class="detail-stat-val">${escapeHtml(student.course)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Semester</div>
          <div class="detail-stat-val">${escapeHtml(student.semester)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Academic Batch</div>
          <div class="detail-stat-val mono">${escapeHtml(student.batch || "—")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Email Address</div>
          <div class="copy-inline-row">
            <span class="detail-stat-val" style="margin-top:0; font-size:13px;">${escapeHtml(emailDisplay)}</span>
            ${
              isGuest
                ? ""
                : `<button
                    type="button"
                    class="copy-btn no-print"
                    data-copy-text="${escapeHtml(student.email)}"
                    data-copy-label="email"
                    title="Copy email address"
                    aria-label="Copy email address"
                  >${COPY_ICON_SVG}</button>`
            }
          </div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Phone Number</div>
          <div class="copy-inline-row">
            <span class="detail-stat-val mono" style="margin-top:0;">${escapeHtml(phoneDisplay)}</span>
            ${
              isGuest
                ? ""
                : `<button
                    type="button"
                    class="copy-btn no-print"
                    data-copy-text="${escapeHtml(student.mobile)}"
                    data-copy-label="phone"
                    title="Copy phone number"
                    aria-label="Copy phone number"
                  >${COPY_ICON_SVG}</button>`
            }
          </div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Date of Birth</div>
          <div class="detail-stat-val mono">${escapeHtml(isGuest ? "••••-••-••" : (student.dob ? formatIsoDateLabel(student.dob) : "Not provided"))}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Gender</div>
          <div class="detail-stat-val">${escapeHtml(isGuest ? "Staff Only" : (student.gender || "—"))}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Blood Group</div>
          <div class="detail-stat-val mono">${escapeHtml(isGuest ? "—" : (student.bloodGroup || "Not provided"))}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Admission Category</div>
          <div class="detail-stat-val">${escapeHtml(isGuest ? "Staff Only" : (student.category || "General"))}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Hostel Status</div>
          <div class="detail-stat-val">${escapeHtml(student.hostelStatus || "Day Scholar")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Scholarship</div>
          <div class="detail-stat-val">${escapeHtml(student.scholarship || "None")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Admission Date</div>
          <div class="detail-stat-val mono">${escapeHtml(student.admissionDate ? formatIsoDateLabel(student.admissionDate) : "—")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Active Backlogs</div>
          <div class="detail-stat-val mono">${isGuest ? "•" : (student.backlogs ?? 0)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Fee Balance Due</div>
          <div class="detail-stat-val mono">${isGuest ? "Staff Only" : formatCurrency(student.balanceDue)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Guardian Name</div>
          <div class="detail-stat-val">${escapeHtml(student.guardianName || "Not provided")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Guardian Relation</div>
          <div class="detail-stat-val">${escapeHtml(student.guardianRelation || "Guardian")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Guardian Phone</div>
          <div class="copy-inline-row">
            <span class="detail-stat-val mono" style="margin-top:0;">
              ${escapeHtml(isGuest ? maskPhone(student.guardianPhone) : (student.guardianPhone || "—"))}
            </span>
            ${
              isGuest || !student.guardianPhone
                ? ""
                : `<button
                    type="button"
                    class="copy-btn no-print"
                    data-copy-text="${escapeHtml(student.guardianPhone)}"
                    data-copy-label="guardian phone"
                    title="Copy guardian phone"
                    aria-label="Copy guardian phone"
                  >${COPY_ICON_SVG}</button>`
            }
          </div>
        </div>
        <div class="detail-stat-box ${!isGuest && student.remarks ? "detail-span-2" : "detail-span-full"}">
          <div class="detail-stat-label">Residential Address</div>
          <div class="detail-stat-val" style="font-size:13px; line-height:1.4;">
            ${escapeHtml(isGuest ? "Hidden in Guest Mode" : (student.address || "Not provided"))}
          </div>
        </div>
        ${
          !isGuest && student.remarks
            ? `<div class="detail-stat-box">
                <div class="detail-stat-label">Remarks / Note</div>
                <div class="detail-stat-val" style="font-size:13px; line-height:1.4;">${escapeHtml(student.remarks)}</div>
              </div>`
            : ""
        }
      </div>
      ${
        isGuest
          ? ""
          : `<div style="margin-top:14px; display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap;" class="no-print">
              ${
                perms.canAccessUserPortals
                  ? `<button type="button" class="btn-primary-cta btn-sm" data-access-student-portal="${student.id}">
                      Open Student Portal
                    </button>`
                  : ""
              }
              <button type="button" class="btn-secondary-sm" data-view-att-history="${student.id}">
                View Day-Wise Attendance Register
              </button>
            </div>`
      }
    `;

    const delBtn = document.getElementById("detail-delete-btn");
    const restoreBtn = document.getElementById("detail-restore-btn");
    const printBtn = document.getElementById("detail-print-btn");
    const editBtn = document.getElementById("detail-edit-btn");
    const loginBtn = document.getElementById("detail-auth-btn");
    const isArchived = student.status === "Archived";
    if (restoreBtn) {
      restoreBtn.hidden = !CampusCore.Store.canRestoreStudent(student);
    }
    if (delBtn) {
      if (isArchived) {
        delBtn.hidden = !perms.canDeleteStudent;
        delBtn.textContent = "Delete Permanently";
        delBtn.dataset.mode = "permanent";
      } else {
        delBtn.hidden = !perms.canArchiveStudent;
        delBtn.textContent = "Archive Student";
        delBtn.dataset.mode = "archive";
      }
    }
    if (printBtn) printBtn.hidden = !perms.canPrintRecord;
    if (editBtn) {
      editBtn.hidden = isArchived || !canEditThis;
      editBtn.textContent = perms.isTeacher
        ? "Edit CGPA & Attendance"
        : "Edit Details";
    }
    if (loginBtn) loginBtn.hidden = !isGuest;
  }

  function showToast(message, variant = "success", options = {}) {
    const {
      duration = options.actionLabel ? 5000 : 3400,
      actionLabel = null,
      onAction = null,
    } = options;

    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast toast-${variant}`;
    toast.style.setProperty("--toast-duration", `${duration}ms`);

    const mainWrap = document.createElement("div");
    mainWrap.className = "toast-main";
    mainWrap.innerHTML = `
      <span class="toast-dot" aria-hidden="true"></span>
      <span>${escapeHtml(message)}</span>
    `;
    toast.appendChild(mainWrap);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 220);
    };

    if (actionLabel && typeof onAction === "function") {
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "toast-undo-btn";
      actionBtn.textContent = actionLabel;
      actionBtn.addEventListener("click", () => {
        if (dismissed) return;
        dismiss();
        onAction();
      });
      toast.appendChild(actionBtn);

      const progressBar = document.createElement("div");
      progressBar.className = "toast-progress";
      progressBar.setAttribute("aria-hidden", "true");
      toast.appendChild(progressBar);
    }

    container.appendChild(toast);

    const timerId = setTimeout(dismiss, duration);
    toast.addEventListener("click", (e) => {
      if (e.target.closest(".toast-undo-btn")) {
        clearTimeout(timerId);
      }
    });
  }

  function getAuditPillClass(action) {
    if (action.includes("Deleted")) return "pill-rose";
    if (action.includes("Archived")) return "pill-amber";
    if (action.includes("Restored") || action.includes("Enrolled") || action.includes("Fee")) return "pill-emerald";
    if (action.includes("Attendance")) return "pill-cyan";
    return "pill-indigo";
  }

  function renderAuditLog(state) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    if (!perms.canViewAuditLog) return;

    const filters = state.auditFilters || { search: "", action: "" };
    const searchEl = document.getElementById("audit-search-input");
    const actionEl = document.getElementById("audit-action-filter");
    if (searchEl && searchEl.value !== filters.search) {
      searchEl.value = filters.search;
    }
    if (actionEl) actionEl.value = filters.action || "";

    const rows = state.filteredAuditLog || [];
    const pillEl = document.getElementById("audit-count-pill");
    if (pillEl) {
      pillEl.textContent = `${rows.length} event${rows.length === 1 ? "" : "s"}`;
    }

    const tbody = document.getElementById("audit-table-body");
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding:34px; color:var(--text-muted);">
            No staff activity recorded yet matching the current filter.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rows
      .map((entry) => {
        const dt = new Date(entry.timestamp);
        const formatted = Number.isNaN(dt.getTime())
          ? entry.timestamp
          : dt.toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
        const roleBadge =
          entry.actorRole === "admin"
            ? "pill-emerald"
            : entry.actorRole === "teacher"
              ? "pill-cyan"
              : "pill-archived";
        return `
          <tr>
            <td class="mono" style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">
              ${escapeHtml(formatted)}
            </td>
            <td>
              <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                <span style="font-weight:600;">${escapeHtml(entry.actorName)}</span>
                <span class="pill ${roleBadge}" style="font-size:10px; padding:1px 6px;">${escapeHtml(String(entry.actorRole || "").toUpperCase())}</span>
              </div>
            </td>
            <td>
              <span class="pill ${getAuditPillClass(entry.action)}">${escapeHtml(entry.action)}</span>
            </td>
            <td style="font-weight:500;">${escapeHtml(entry.target)}</td>
            <td style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(entry.details)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderSettings(state) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    const settings = state.settings || CampusCore.Data.DEFAULT_SETTINGS;

    const themeBadge = document.getElementById("settings-theme-badge");
    if (themeBadge) {
      themeBadge.textContent = state.theme === "light" ? "Light Mode" : "Dark Mode";
    }

    const compactToggle = document.getElementById("settings-compact-toggle");
    if (compactToggle) compactToggle.checked = Boolean(settings.compactMode);

    const defView = document.getElementById("settings-default-view");
    if (defView) defView.value = state.viewMode || "table";

    const pageSizeEl = document.getElementById("settings-page-size");
    if (pageSizeEl && state.pagination) {
      pageSizeEl.value = String(state.pagination.pageSize || 10);
    }

    const campusInput = document.getElementById("setting-campus-name");
    const yearInput = document.getElementById("setting-academic-year");
    const minAttInput = document.getElementById("setting-min-attendance");
    const defFeeInput = document.getElementById("setting-default-fee");
    const instNotice = document.getElementById("settings-inst-notice");
    const roleBadge = document.getElementById("settings-inst-role-badge");
    const saveBtn = document.getElementById("settings-save-inst-btn");
    const resetBtn = document.getElementById("settings-reset-btn");

    const canEditInst = Boolean(perms.canManageInstitutionSettings);
    if (campusInput && document.activeElement !== campusInput) {
      campusInput.value = settings.campusName || "";
    }
    if (yearInput && document.activeElement !== yearInput) {
      yearInput.value = settings.academicYear || "";
    }
    if (minAttInput && document.activeElement !== minAttInput) {
      minAttInput.value = String(settings.minAttendancePct ?? 75);
    }
    if (defFeeInput && document.activeElement !== defFeeInput) {
      defFeeInput.value = String(settings.defaultTotalFee ?? 85000);
    }

    [campusInput, yearInput, minAttInput, defFeeInput, saveBtn, resetBtn].forEach((el) => {
      if (el) el.disabled = !canEditInst;
    });
    if (instNotice) instNotice.hidden = canEditInst;
    if (roleBadge) {
      roleBadge.textContent = canEditInst ? "Admin Editable" : "Read-Only";
      roleBadge.className = canEditInst ? "pill pill-emerald" : "pill pill-amber";
    }

    const sessPill = document.getElementById("settings-session-summary");
    if (sessPill) {
      const s = state.auth?.session;
      sessPill.textContent =
        s && s.role !== "guest" ? `${s.role.toUpperCase()} · ${s.name}` : "Guest Mode";
    }

    const appearanceCard = document.getElementById("settings-appearance-card");
    if (appearanceCard) appearanceCard.hidden = false;

    const dirPrefs = document.getElementById("settings-directory-prefs");
    if (dirPrefs) dirPrefs.hidden = Boolean(perms.isStudent);

    const accInfoEl = document.getElementById("settings-account-info");
    const accBadgeEl = document.getElementById("settings-account-badge");
    const activeSess = state.auth?.session;
    if (accInfoEl && accBadgeEl) {
      if (activeSess && activeSess.role !== "guest") {
        const extra =
          activeSess.role === "teacher" && activeSess.department
            ? ` • ${activeSess.department}`
            : activeSess.role === "student" && activeSess.rollNo
              ? ` • ${activeSess.rollNo}`
              : "";
        accInfoEl.textContent = `${activeSess.name} (${settings.campusName || activeSess.collegeName || activeSess.collegeCode}${extra})`;
        accBadgeEl.textContent = `${activeSess.role.toUpperCase()}${activeSess.collegeCode ? ` · ${activeSess.collegeCode}` : ""}`;
      } else {
        accInfoEl.textContent = "Not signed in";
        accBadgeEl.textContent = "Guest";
      }
    }

    const instCard = document.getElementById("settings-inst-card");
    const dataCard = document.getElementById("settings-data-card");
    if (instCard) instCard.hidden = !perms.isAdmin;
    if (dataCard) dataCard.hidden = !perms.isAdmin;

    const expBtn = document.getElementById("settings-export-csv-btn");
    const jsonBtn = document.getElementById("settings-json-btn");
    if (expBtn) expBtn.disabled = !perms.canExportData;
    if (jsonBtn) jsonBtn.disabled = !perms.canImportJson;
  }

  function renderAttendanceHistoryModal(history) {
    if (!history || !history.student) return;
    const { student, dates, totals } = history;
    const titleEl = document.getElementById("att-history-title");
    const bodyEl = document.getElementById("att-history-body");
    if (titleEl) {
      titleEl.textContent = `${student.name} (${student.rollNo})`;
    }
    if (!bodyEl) return;

    const attColor = getAttendanceColor(student.attendance);
    bodyEl.innerHTML = `
      <div class="att-history-summary">
        <div class="att-history-stat">
          <div class="detail-stat-label">Present</div>
          <div class="detail-stat-val mono" style="color:var(--pill-emerald-text);">${totals.strictPresentDays}</div>
        </div>
        <div class="att-history-stat">
          <div class="detail-stat-label">Late</div>
          <div class="detail-stat-val mono" style="color:var(--pill-amber-text);">${totals.lateDays}</div>
        </div>
        <div class="att-history-stat">
          <div class="detail-stat-label">Absent</div>
          <div class="detail-stat-val mono" style="color:var(--pill-rose-text);">${totals.absentDays}</div>
        </div>
        <div class="att-history-stat">
          <div class="detail-stat-label">Excused</div>
          <div class="detail-stat-val mono" style="color:var(--pill-cyan-text);">${totals.excusedDays}</div>
        </div>
        <div class="att-history-stat">
          <div class="detail-stat-label">Overall</div>
          <div class="detail-stat-val mono" style="color:${attColor};">${student.attendance}%</div>
        </div>
      </div>

      <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
        Cumulative Total: <span class="mono">${student.classesAttended}/${student.classesHeld}</span> classes (Base ${student.baseClassesAttended}/${student.baseClassesHeld} + ${totals.totalMarkedDays} marked register days)
      </div>

      <div class="att-history-list">
        ${
          dates.length === 0
            ? `<div class="empty-mini">No day-wise attendance dates recorded yet for this student.</div>`
            : dates
                .map((item) => {
                  const pillCls =
                    item.status === "Present"
                      ? "pill-emerald"
                      : item.status === "Late"
                        ? "pill-amber"
                        : item.status === "Absent"
                          ? "pill-rose"
                          : "pill-cyan";
                  return `
                    <div class="att-history-row">
                      <div>
                        <div class="mono" style="font-weight:600; font-size:13px;">${escapeHtml(formatIsoDateLabel(item.date))}</div>
                        <div class="mono" style="font-size:11px; color:var(--text-muted);">${escapeHtml(item.date)}</div>
                      </div>
                      <div style="display:flex; align-items:center; gap:10px;">
                        <span class="pill ${pillCls}">${escapeHtml(item.status)}</span>
                        <button type="button" class="btn-ghost-sm" data-jump-att-date="${escapeHtml(item.date)}">
                          Open Date
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join("")
        }
      </div>
    `;
  }

  let adminAccountsPage = 1;
  const ADMIN_ACCOUNTS_PAGE_SIZE = 8;

  function setAdminAccountsPage(page) {
    adminAccountsPage = Math.max(1, Number(page) || 1);
  }

  function renderAdminPanel(state, fullMetrics) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    if (!perms.isAdmin) return;

    const session = state.auth?.session || {};
    const settings = state.settings || CampusCore.Data.DEFAULT_SETTINGS;
    const titleEl = document.getElementById("admin-console-campus-title");
    if (titleEl) {
      const collegeLabel = settings.campusName || session.collegeName || "CampusCore";
      titleEl.textContent = `${collegeLabel} — Administration Console`;
    }
    const codePill = document.getElementById("admin-college-code-pill");
    if (codePill) {
      codePill.textContent = `Code: ${session.collegeCode || "—"}`;
    }

    const accounts = state.accountsDirectory || [];
    const roleCounts = {
      admin: accounts.filter((a) => a.role === "admin").length,
      teacher: accounts.filter((a) => a.role === "teacher").length,
      student: accounts.filter((a) => a.role === "student").length,
      blocked: accounts.filter((a) => a.isBlocked).length,
    };

    const roleTabs = document.getElementById("admin-accounts-role-tabs");
    const activeFilterVal = String(document.getElementById("admin-accounts-filter")?.value || "all");
    if (roleTabs) {
      const labels = {
        all: `All Accounts (${accounts.length})`,
        admin: `Admins (${roleCounts.admin})`,
        teacher: `Teachers (${roleCounts.teacher})`,
        student: `Students (${roleCounts.student})`,
        blocked: `Blocked (${roleCounts.blocked})`,
      };
      roleTabs.querySelectorAll("[data-acc-role-tab]").forEach((btn) => {
        const key = btn.dataset.accRoleTab;
        if (labels[key]) btn.textContent = labels[key];
        const isActive = key === activeFilterVal;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      });
    }

    const kpisEl = document.getElementById("admin-panel-kpis");
    if (kpisEl) {
      kpisEl.innerHTML = `
        <article class="kpi-card" style="--kpi-accent: var(--accent-indigo); --kpi-top-grad: linear-gradient(90deg, var(--accent-indigo), var(--accent-violet)); --kpi-icon-bg: var(--accent-indigo-soft);">
          <div class="kpi-top"><span class="kpi-label">Active / Archived</span><span class="pill pill-indigo mono">${fullMetrics.activeBranches} Depts</span></div>
          <div class="kpi-value">${fullMetrics.total}</div>
          <div class="kpi-foot"><span>${fullMetrics.archivedCount} archived records</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-rose); --kpi-top-grad: linear-gradient(90deg, var(--accent-rose), var(--accent-amber)); --kpi-icon-bg: var(--accent-rose-soft);">
          <div class="kpi-top"><span class="kpi-label">Fees Receivable</span><span class="pill pill-rose mono">${fullMetrics.pendingFeeTotal} Due</span></div>
          <div class="kpi-value">${formatCurrency(fullMetrics.totalDue)}</div>
          <div class="kpi-foot"><span>Collected: ${formatCurrency(fullMetrics.totalCollected)}</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan)); --kpi-icon-bg: var(--accent-emerald-soft);">
          <div class="kpi-top"><span class="kpi-label">Portal Accounts</span><span class="pill ${roleCounts.blocked > 0 ? "pill-rose" : "pill-emerald"} mono">${roleCounts.blocked > 0 ? `${roleCounts.blocked} Blocked` : `${accounts.length} Total`}</span></div>
          <div class="kpi-value">${accounts.length}</div>
          <div class="kpi-foot"><span>${roleCounts.admin} Admin &bull; ${roleCounts.teacher} Teacher &bull; ${roleCounts.student} Student</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-cyan); --kpi-top-grad: linear-gradient(90deg, var(--accent-cyan), var(--accent-indigo)); --kpi-icon-bg: var(--accent-cyan-soft);">
          <div class="kpi-top"><span class="kpi-label">Campus Notices</span><span class="pill pill-cyan mono">${(state.auditLog || []).length} Audits</span></div>
          <div class="kpi-value">${(state.notices || []).length}</div>
          <div class="kpi-foot"><span>Academic Year: ${escapeHtml(settings.academicYear || "2026–27")}</span></div>
        </article>
      `;
    }

    const adminProfileCard = document.getElementById("admin-profile-card");
    if (adminProfileCard) {
      const avatarHtml = renderAvatar(
        { name: session.name || "Admin", photo: session.photo || "" },
        { gradient: "linear-gradient(135deg, #10B981, #059669)" },
        "avatar-detail",
        {
          zoomable: true,
          subtitle: session.designation || "College Administrator",
        }
      );
      adminProfileCard.innerHTML = `
        <header class="card-header">
          <div style="display:flex; align-items:center; gap:12px; min-width:0;">
            ${avatarHtml}
            <div style="min-width:0;">
              <h2 class="card-title">College Administrator Profile</h2>
              <p class="card-subtitle">Official administrative authority &amp; campus contact directory</p>
            </div>
          </div>
          <button type="button" class="btn-secondary-sm" data-open-self-profile="true">
            Edit Admin Details
          </button>
        </header>
        <div class="detail-grid detail-grid-3">
          <div class="detail-stat-box">
            <div class="detail-stat-label">Administrator Name</div>
            <div class="detail-stat-val">${escapeHtml(session.name || "—")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Employee / Admin ID</div>
            <div class="detail-stat-val mono">${escapeHtml(session.employeeId || "Not assigned")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Designation</div>
            <div class="detail-stat-val">${escapeHtml(session.designation || "College Administrator")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Qualification</div>
            <div class="detail-stat-val">${escapeHtml(session.qualification || "Not added")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Official Phone</div>
            <div class="detail-stat-val mono">${escapeHtml(session.phone || "Not added")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Desk / Support Email</div>
            <div class="detail-stat-val" style="font-size:13px;">${escapeHtml(session.supportEmail || session.email || "—")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Office / Wing</div>
            <div class="detail-stat-val">${escapeHtml(session.officeLocation || "Main Admin Block")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Visiting Hours</div>
            <div class="detail-stat-val">${escapeHtml(session.officeHours || "Not added")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Login Email</div>
            <div class="detail-stat-val mono" style="font-size:12.5px;">${escapeHtml(session.email || "—")}</div>
          </div>
          ${
            session.responsibilities
              ? `<div class="detail-stat-box detail-span-full">
                  <div class="detail-stat-label">Governance &amp; Responsibilities</div>
                  <div class="detail-stat-val" style="font-size:13px;">${escapeHtml(session.responsibilities)}</div>
                </div>`
              : ""
          }
        </div>
      `;
    }

    // Batch Lifecycle Controls
    const allBatches = CampusCore.Store.getBatches();
    const batchCountPill = document.getElementById("admin-batch-count-pill");
    if (batchCountPill) {
      batchCountPill.textContent = `${allBatches.length} Batch${allBatches.length === 1 ? "" : "es"}`;
    }
    const batchSelect = document.getElementById("admin-batch-select");
    const batchMetaEl = document.getElementById("admin-batch-meta");
    if (batchSelect) {
      const prevBatch = batchSelect.value;
      if (allBatches.length === 0) {
        batchSelect.innerHTML = `<option value="">No batches available</option>`;
      } else {
        batchSelect.innerHTML = allBatches
          .map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
          .join("");
        batchSelect.value = allBatches.includes(prevBatch) ? prevBatch : allBatches[0];
      }

      const selectedBatch = batchSelect.value;
      const batchStudents = selectedBatch
        ? (state.students || []).filter((s) => s.batch === selectedBatch)
        : [];
      const activeInBatch = batchStudents.filter((s) => s.status !== "Archived");
      const gradCount = batchStudents.filter((s) => s.status === "Graduated").length;
      const archCount = batchStudents.filter((s) => s.status === "Archived").length;
      const batchDue = activeInBatch.reduce((acc, s) => acc + (Number(s.balanceDue) || 0), 0);

      if (batchMetaEl) {
        batchMetaEl.innerHTML = selectedBatch
          ? `<strong>Batch <span class="mono">${escapeHtml(selectedBatch)}</span>:</strong> ${batchStudents.length} total (${activeInBatch.length} non-archived, ${gradCount} graduated, ${archCount} archived) &bull; Fees Due: <strong class="mono">${formatCurrency(batchDue)}</strong>`
          : "No academic batches found in student records.";
      }

      [
        "admin-batch-view-btn",
        "admin-batch-graduate-btn",
        "admin-batch-archive-btn",
        "admin-batch-delete-btn",
      ].forEach((btnId) => {
        const btn = document.getElementById(btnId);
        if (btn) btn.disabled = batchStudents.length === 0;
      });
    }

    // Department & Branch Controls
    const branchesListEl = document.getElementById("admin-branches-list");
    if (branchesListEl) {
      const branches = state.branches || CampusCore.Data.getBranches();
      const canRemove = branches.length > 1;
      branchesListEl.innerHTML = branches
        .map((b) => {
          const cnt = (state.students || []).filter(
            (s) => s.status !== "Archived" && s.branch === b.name
          ).length;
          return `
            <div class="admin-branch-item">
              <div class="admin-branch-info">
                <span class="pill ${b.pillClass}">${escapeHtml(b.code || b.shortName)}</span>
                <div>
                  <div style="font-weight:600; font-size:13.5px;">${escapeHtml(b.name)}</div>
                  <div class="admin-branch-count mono">${cnt} active student${cnt === 1 ? "" : "s"}</div>
                </div>
              </div>
              <button
                type="button"
                class="btn-danger-sm"
                style="height:28px; padding:0 10px; font-size:12px;"
                data-remove-branch="${escapeHtml(b.name)}"
                ${canRemove ? "" : "disabled title=\"Keep at least one branch\""}
              >
                Remove
              </button>
            </div>
          `;
        })
        .join("");
    }

    const pendingBody = document.getElementById("admin-pending-fees-body");
    if (pendingBody) {
      const pendingStudents = (state.students || [])
        .filter((s) => s.status !== "Archived" && (s.balanceDue || 0) > 0)
        .sort((a, b) => (b.balanceDue || 0) - (a.balanceDue || 0))
        .slice(0, 6);
      if (pendingStudents.length === 0) {
        pendingBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">All active students have zero fee dues.</td></tr>`;
      } else {
        pendingBody.innerHTML = pendingStudents
          .map((s) => `
            <tr>
              <td>
                <button type="button" class="student-cell-btn" data-view-student="${s.id}">
                  <div>
                    <div class="student-cell-name">${escapeHtml(s.name)}</div>
                    <div class="student-cell-email mono">${escapeHtml(s.rollNo)} &bull; ${escapeHtml(s.semester)}</div>
                  </div>
                </button>
              </td>
              <td class="mono" style="color:var(--pill-rose-text); font-weight:600;">${formatCurrency(s.balanceDue)}</td>
              <td>${renderFeePill(s.feeStatus)}</td>
              <td class="td-actions">
                <button type="button" class="fee-action-btn" data-open-payment="${s.id}">Record Payment</button>
              </td>
            </tr>
          `)
          .join("");
      }
    }

    const accCount = document.getElementById("admin-accounts-count");
    if (accCount) {
      accCount.textContent =
        roleCounts.blocked > 0
          ? `${accounts.length} Accounts · ${roleCounts.blocked} Blocked`
          : `${accounts.length} Account${accounts.length === 1 ? "" : "s"}`;
    }

    const syncStudentsBtn = document.getElementById("admin-sync-students-btn");
    if (syncStudentsBtn) {
      const accEmails = new Set(accounts.map((a) => String(a.email || "").toLowerCase()));
      const accRolls = new Set(
        accounts.filter((a) => a.rollNo).map((a) => String(a.rollNo || "").toLowerCase())
      );
      const missingCount = (state.students || []).filter((s) => {
        const em = String(s.email || "").trim().toLowerCase();
        const rl = String(s.rollNo || "").trim().toLowerCase();
        return em && !accEmails.has(em) && !(rl && accRolls.has(rl));
      }).length;
      syncStudentsBtn.textContent =
        missingCount > 0 ? `Sync Student Logins (+${missingCount})` : "Student Logins Synced";
      syncStudentsBtn.disabled = missingCount === 0;
    }

    const searchQuery = String(document.getElementById("admin-accounts-search")?.value || "")
      .trim()
      .toLowerCase();
    const roleFilter = String(document.getElementById("admin-accounts-filter")?.value || "all");
    const roleRank = { admin: 0, teacher: 1, student: 2 };
    const filteredAccounts = accounts
      .filter((u) => {
        if (roleFilter === "blocked" && !u.isBlocked) return false;
        if (["admin", "teacher", "student"].includes(roleFilter) && u.role !== roleFilter) {
          return false;
        }
        if (!searchQuery) return true;
        const haystack = [
          u.name,
          u.email,
          u.rollNo,
          u.employeeId,
          u.id,
          u.department,
          u.role,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(searchQuery);
      })
      .sort((a, b) => {
        const rankDiff = (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9);
        if (rankDiff !== 0) return rankDiff;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });

    const totalAccPages = Math.max(1, Math.ceil(filteredAccounts.length / ADMIN_ACCOUNTS_PAGE_SIZE));
    if (adminAccountsPage > totalAccPages) adminAccountsPage = totalAccPages;
    const accStart = (adminAccountsPage - 1) * ADMIN_ACCOUNTS_PAGE_SIZE;
    const pageAccounts = filteredAccounts.slice(accStart, accStart + ADMIN_ACCOUNTS_PAGE_SIZE);

    const accBody = document.getElementById("admin-accounts-table-body");
    if (accBody) {
      if (pageAccounts.length === 0) {
        accBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">${
          accounts.length === 0
            ? "No accounts registered yet."
            : "No portal accounts match your search or filter."
        }</td></tr>`;
      } else {
        const currentId = state.auth?.session?.id;
        accBody.innerHTML = pageAccounts
          .map((u) => {
            const rolePill =
              u.role === "admin"
                ? "pill-emerald"
                : u.role === "teacher"
                  ? "pill-cyan"
                  : "pill-indigo";
            const scopeText =
              u.role === "teacher"
                ? u.department || "All"
                : u.role === "student"
                  ? u.department || "Student"
                  : "Full Campus";
            const userIdCode =
              u.role === "student"
                ? u.rollNo || u.id
                : u.employeeId || u.id;
            const isSelf = u.id === currentId;
            const isBlocked = Boolean(u.isBlocked);
            const hasPwd = Boolean(u.portalPassword);
            const credHtml = hasPwd
              ? `
                <div class="admin-cred-cell">
                  <span class="admin-cred-value" data-account-pwd-display="${escapeHtml(u.id)}" data-pwd="${escapeHtml(u.portalPassword)}" data-revealed="false">&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;</span>
                  <button type="button" class="admin-cred-btn" data-toggle-account-pwd="${escapeHtml(u.id)}" title="Show / Hide Password">Show</button>
                  <button type="button" class="admin-cred-btn" data-copy-credentials="${escapeHtml(u.id)}" title="Copy College Code, User ID & Password">Copy</button>
                  <button type="button" class="admin-cred-btn" data-reset-account-pwd="${escapeHtml(u.id)}" title="Reset or change password">Reset</button>
                </div>
              `
              : `
                <div class="admin-cred-cell">
                  <span class="admin-cred-missing">Legacy login</span>
                  <button type="button" class="admin-cred-btn" data-reset-account-pwd="${escapeHtml(u.id)}" title="Set visible password for this user">Set Password</button>
                </div>
              `;
            return `
              <tr class="${isBlocked ? "admin-account-row-blocked" : ""}">
                <td>
                  <div style="font-weight:600;">${escapeHtml(u.name)}</div>
                  <div style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(u.email)}</div>
                </td>
                <td>
                  <span class="mono admin-userid-chip">${escapeHtml(userIdCode)}</span>
                </td>
                <td>
                  <span class="pill ${rolePill}">${escapeHtml(u.role.toUpperCase())}</span>
                  <div class="course-meta" style="margin-top:4px;">${escapeHtml(scopeText)}</div>
                </td>
                <td>
                  <span class="pill ${isBlocked ? "pill-rose" : "pill-emerald"}" style="font-size:11px;">${isBlocked ? "Blocked" : "Active"}</span>
                </td>
                <td>${credHtml}</td>
                <td class="td-actions">
                  <div class="row-actions row-actions-inline">
                    ${
                      isSelf
                        ? `<span class="pill pill-emerald" style="font-size:11px;">You</span>`
                        : `${
                            u.role === "teacher" || u.role === "student"
                              ? `<button type="button" class="btn-secondary-sm" style="height:28px; padding:0 9px; font-size:11.5px;" data-access-account="${escapeHtml(u.id)}" ${isBlocked ? "disabled" : ""} title="${isBlocked ? "Unblock user first to open panel" : `Open ${escapeHtml(u.name)}'s portal`}">Open Panel</button>`
                              : ""
                          }<button type="button" class="${isBlocked ? "btn-restore-sm" : "btn-warn-sm"}" style="height:28px; padding:0 9px; font-size:11.5px;" data-toggle-block-account="${escapeHtml(u.id)}" title="${isBlocked ? "Restore login access" : "Block portal login access"}">${isBlocked ? "Unblock" : "Block"}</button><button type="button" class="btn-danger-sm" style="height:28px; padding:0 9px; font-size:11.5px;" data-delete-account="${escapeHtml(u.id)}">Remove</button>`
                    }
                  </div>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }

    const accPag = document.getElementById("admin-accounts-pagination");
    if (accPag) {
      if (filteredAccounts.length <= ADMIN_ACCOUNTS_PAGE_SIZE) {
        accPag.innerHTML =
          filteredAccounts.length > 0
            ? `<span class="admin-accounts-pag-info">Showing ${filteredAccounts.length} of ${accounts.length} account(s)</span>`
            : "";
      } else {
        const endIdx = Math.min(filteredAccounts.length, accStart + pageAccounts.length);
        accPag.innerHTML = `
          <span class="admin-accounts-pag-info">Showing ${accStart + 1}–${endIdx} of ${filteredAccounts.length} filtered (${accounts.length} total)</span>
          <div class="admin-accounts-pag-btns">
            <button type="button" class="btn-secondary-sm" data-acc-page="${adminAccountsPage - 1}" ${adminAccountsPage <= 1 ? "disabled" : ""}>Prev</button>
            <span class="mono" style="font-size:12px; color:var(--text-secondary);">Page ${adminAccountsPage} / ${totalAccPages}</span>
            <button type="button" class="btn-secondary-sm" data-acc-page="${adminAccountsPage + 1}" ${adminAccountsPage >= totalAccPages ? "disabled" : ""}>Next</button>
          </div>
        `;
      }
    }
  }

  function renderTeacherPanel(state) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    if (!perms.isTeacher) return;

    const session = state.auth?.session || {};
    const dept = session.department && session.department !== "All" ? session.department : "";
    const minAttPct = state.settings?.minAttendancePct || 75;
    const todayDate = state.dailyAttendance?.date || new Date().toISOString().slice(0, 10);
    const todayMarks = state.attendanceLog?.[todayDate] || {};

    const deptStudents = (state.students || []).filter(
      (s) => s.status !== "Archived" && s.status !== "Graduated" && (!dept || s.branch === dept)
    );
    const markedToday = deptStudents.filter((s) => Boolean(todayMarks[s.id])).length;
    const avgCgpa =
      deptStudents.length > 0
        ? (deptStudents.reduce((a, s) => a + (Number(s.cgpa) || 0), 0) / deptStudents.length).toFixed(2)
        : "0.00";
    const lowAttCount = deptStudents.filter((s) => s.attendance < minAttPct).length;

    const teacherAvatarEl = document.getElementById("teacher-workspace-avatar");
    if (teacherAvatarEl) {
      const branchMeta = CampusCore.Data.getBranchMeta(dept || "Computer Science");
      teacherAvatarEl.innerHTML = renderAvatar(
        { name: session.name || "Faculty", photo: session.photo || "" },
        branchMeta,
        "avatar-detail",
        {
          zoomable: true,
          subtitle: `${session.designation || "Faculty"} · ${dept || "All Departments"}`,
        }
      );
    }
    const headingEl = document.getElementById("teacher-workspace-heading");
    const subEl = document.getElementById("teacher-workspace-sub");
    if (headingEl) headingEl.textContent = `${session.name || "Faculty"} — Teacher Workspace`;
    if (subEl) {
      const collegeText = session.collegeName ? `${session.collegeName} (${session.collegeCode}) • ` : "";
      subEl.textContent = `${collegeText}${dept || "All Departments"} • Mark class attendance, update CGPA, and publish department circulars`;
    }

    const kpisEl = document.getElementById("teacher-panel-kpis");
    if (kpisEl) {
      kpisEl.innerHTML = `
        <article class="kpi-card" style="--kpi-accent: var(--accent-cyan); --kpi-top-grad: linear-gradient(90deg, var(--accent-cyan), var(--accent-indigo)); --kpi-icon-bg: var(--accent-cyan-soft);">
          <div class="kpi-top"><span class="kpi-label">Department Students</span><span class="pill pill-cyan">${escapeHtml(dept || "All Depts")}</span></div>
          <div class="kpi-value">${deptStudents.length}</div>
          <div class="kpi-foot"><span>Active in your classes</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan)); --kpi-icon-bg: var(--accent-emerald-soft);">
          <div class="kpi-top"><span class="kpi-label">Attendance Marked</span><span class="pill pill-emerald mono">${escapeHtml(todayDate)}</span></div>
          <div class="kpi-value">${markedToday}/${deptStudents.length}</div>
          <div class="kpi-foot"><span>Marked on selected date</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-indigo); --kpi-top-grad: linear-gradient(90deg, var(--accent-indigo), var(--accent-violet)); --kpi-icon-bg: var(--accent-indigo-soft);">
          <div class="kpi-top"><span class="kpi-label">Dept Avg CGPA</span><span class="pill pill-indigo mono">/ 10.0</span></div>
          <div class="kpi-value">${avgCgpa}</div>
          <div class="kpi-foot"><span>Academic cohort mean</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-amber); --kpi-top-grad: linear-gradient(90deg, var(--accent-amber), var(--accent-rose)); --kpi-icon-bg: var(--accent-amber-soft);">
          <div class="kpi-top"><span class="kpi-label">Below ${minAttPct}% Att</span><span class="pill pill-amber mono">Alert</span></div>
          <div class="kpi-value">${lowAttCount}</div>
          <div class="kpi-foot"><span>Students needing follow-up</span></div>
        </article>
      `;
    }

    const dateLabel = document.getElementById("teacher-today-date-label");
    if (dateLabel) {
      dateLabel.textContent = `Selected Date: ${formatIsoDateLabel(todayDate)} (${dept || "All Departments"})`;
    }

    const queueBody = document.getElementById("teacher-today-queue-body");
    if (queueBody) {
      if (deptStudents.length === 0) {
        queueBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:24px; color:var(--text-muted);">No active students assigned to ${escapeHtml(dept || "this view")}.</td></tr>`;
      } else {
        queueBody.innerHTML = deptStudents
          .slice(0, 12)
          .map((s) => {
            const mark = todayMarks[s.id];
            const attColor = getAttendanceColor(s.attendance);
            return `
              <tr>
                <td>
                  <div style="font-weight:600;">${escapeHtml(s.name)}</div>
                  <div class="mono" style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(s.rollNo)} &bull; ${escapeHtml(s.semester)}</div>
                </td>
                <td class="mono" style="color:${attColor}; font-weight:700;">${s.attendance}%</td>
                <td class="td-actions">
                  <div class="att-btn-group">
                    <button type="button" class="att-btn present ${mark === "Present" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Present">P</button>
                    <button type="button" class="att-btn late ${mark === "Late" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Late">L</button>
                    <button type="button" class="att-btn absent ${mark === "Absent" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Absent">A</button>
                    <button type="button" class="att-btn excused ${mark === "Excused" ? "active" : ""}" data-mark-attendance="${s.id}" data-mark="Excused">E</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }

    const rosterBody = document.getElementById("teacher-dept-students-body");
    if (rosterBody) {
      if (deptStudents.length === 0) {
        rosterBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">No department students found.</td></tr>`;
      } else {
        rosterBody.innerHTML = deptStudents
          .slice(0, 12)
          .map((s) => {
            const cgpaStyle = getCgpaStyle(s.cgpa);
            const attColor = getAttendanceColor(s.attendance);
            return `
              <tr>
                <td>
                  <button type="button" class="student-cell-btn" data-view-student="${s.id}">
                    <div>
                      <div class="student-cell-name">${escapeHtml(s.name)}</div>
                      <div class="student-cell-email mono">${escapeHtml(s.rollNo)} &bull; ${escapeHtml(s.batch)}</div>
                    </div>
                  </button>
                </td>
                <td class="mono" style="color:${cgpaStyle.color}; font-weight:600;">${Number(s.cgpa).toFixed(2)}</td>
                <td class="mono" style="color:${attColor}; font-weight:600;">${s.attendance}%</td>
                <td class="td-actions">
                  <div class="row-actions">
                    <button type="button" class="btn-secondary-sm" style="height:28px; padding:0 9px; font-size:11.5px;" data-edit-student="${s.id}">Edit</button>
                    <button type="button" class="btn-ghost-sm" style="padding:4px 8px; font-size:11.5px;" data-view-att-history="${s.id}">Day Log</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }
  }

  function renderStudentPortal(state, fullMetrics) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    if (!perms.isStudent) return;

    const session = state.auth?.session || {};
    const settings = state.settings || CampusCore.Data.DEFAULT_SETTINGS;
    const minAttPct = settings.minAttendancePct || 75;
    const student = state.linkedStudent;

    const heroEl = document.getElementById("student-portal-hero");
    const kpisEl = document.getElementById("student-portal-kpis");
    const attListEl = document.getElementById("student-portal-attendance-list");
    const attSubEl = document.getElementById("student-portal-att-sub");
    const attBadgeEl = document.getElementById("student-portal-att-badge");
    const noticesEl = document.getElementById("student-portal-notices");
    const collegeEl = document.getElementById("student-portal-college-info");

    if (student) {
      const branchMeta = CampusCore.Data.getBranchMeta(student.branch);
      const cgpaStyle = getCgpaStyle(student.cgpa);
      const attColor = getAttendanceColor(student.attendance);
      const attOk = student.attendance >= minAttPct;

      if (heroEl) {
        heroEl.innerHTML = `
          <div class="student-portal-hero-top">
            <div class="detail-header-identity">
              ${renderAvatar(student, branchMeta, "avatar-detail", {
                zoomable: true,
                subtitle: `${student.rollNo} · ${student.branch}`,
              })}
              <div>
                <div class="modal-kicker">${escapeHtml(settings.campusName || "CampusCore")} &bull; ${escapeHtml(settings.academicYear || "2026–27")}</div>
                <h2 class="modal-title">${escapeHtml(student.name)}</h2>
                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
                  <span class="pill ${branchMeta.pillClass}">${escapeHtml(student.branch)}</span>
                  <span class="pill pill-indigo">${escapeHtml(student.course)}</span>
                  <span class="pill pill-cyan">${escapeHtml(student.semester)}</span>
                </div>
              </div>
            </div>
            <div class="analytics-header-actions">
              ${renderStatusPill(student.status)}
              <button type="button" class="btn-secondary-sm" data-view-student="${student.id}">View &amp; Print ID Sheet</button>
              ${
                student.lastReceiptNo
                  ? `<button type="button" class="btn-primary-cta btn-sm" data-print-receipt="${student.id}">Print Fee Receipt</button>`
                  : ""
              }
            </div>
          </div>
          <div class="detail-grid detail-grid-3" style="margin-top:12px;">
            <div class="detail-stat-box">
              <div class="detail-stat-label">Roll No</div>
              <div class="detail-stat-val mono">${escapeHtml(student.rollNo)}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Admission No</div>
              <div class="detail-stat-val mono">${escapeHtml(student.admissionNo || "—")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Academic Batch</div>
              <div class="detail-stat-val mono">${escapeHtml(student.batch || "—")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Hostel Status</div>
              <div class="detail-stat-val">${escapeHtml(student.hostelStatus || "Day Scholar")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Scholarship</div>
              <div class="detail-stat-val">${escapeHtml(student.scholarship || "None")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Guardian Name</div>
              <div class="detail-stat-val">${escapeHtml(student.guardianName || "—")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Guardian Relation</div>
              <div class="detail-stat-val">${escapeHtml(student.guardianRelation || "Guardian")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Guardian Phone</div>
              <div class="detail-stat-val mono">${escapeHtml(student.guardianPhone || "—")}</div>
            </div>
            <div class="detail-stat-box">
              <div class="detail-stat-label">Blood Group</div>
              <div class="detail-stat-val mono">${escapeHtml(student.bloodGroup || "—")}</div>
            </div>
          </div>
        `;
      }

      if (kpisEl) {
        kpisEl.innerHTML = `
          <article class="kpi-card" style="--kpi-accent: var(--accent-indigo); --kpi-top-grad: linear-gradient(90deg, var(--accent-indigo), var(--accent-violet));">
            <div class="kpi-top"><span class="kpi-label">My CGPA</span><span class="pill ${cgpaStyle.pill} mono">/ 10.00</span></div>
            <div class="kpi-value">${Number(student.cgpa).toFixed(2)}</div>
            <div class="kpi-foot"><span>${escapeHtml(student.semester)} standing</span></div>
          </article>
          <article class="kpi-card" style="--kpi-accent: var(--accent-cyan); --kpi-top-grad: linear-gradient(90deg, var(--accent-cyan), var(--accent-emerald));">
            <div class="kpi-top"><span class="kpi-label">My Attendance</span><span class="pill ${attOk ? "pill-emerald" : "pill-rose"} mono">${attOk ? "Compliant" : `Below ${minAttPct}%`}</span></div>
            <div class="kpi-value" style="color:${attColor};">${student.attendance}%</div>
            <div class="kpi-foot"><span class="mono">${student.classesAttended}/${student.classesHeld} classes</span></div>
          </article>
          <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan));">
            <div class="kpi-top"><span class="kpi-label">Fee Status</span>${renderFeePill(student.feeStatus)}</div>
            <div class="kpi-value">${formatCurrency(student.balanceDue)}</div>
            <div class="kpi-foot"><span>Paid ${formatCurrency(student.paidAmount)} / ${formatCurrency(student.totalFee)}</span></div>
          </article>
          <article class="kpi-card" style="--kpi-accent: var(--accent-amber); --kpi-top-grad: linear-gradient(90deg, var(--accent-amber), var(--accent-rose));">
            <div class="kpi-top"><span class="kpi-label">Active Backlogs</span><span class="pill ${(student.backlogs || 0) === 0 ? "pill-emerald" : "pill-amber"} mono">${(student.backlogs || 0) === 0 ? "All Clear" : "Pending"}</span></div>
            <div class="kpi-value">${student.backlogs ?? 0}</div>
            <div class="kpi-foot"><span>${escapeHtml(student.remarks || "Good academic standing")}</span></div>
          </article>
        `;
      }

      if (attBadgeEl) attBadgeEl.textContent = `${student.attendance}% Overall`;
      if (attSubEl) {
        attSubEl.textContent = `${student.classesAttended}/${student.classesHeld} attended (Minimum required: ${minAttPct}%)`;
      }

      const history = CampusCore.Store.getStudentAttendanceHistory(student.id);
      if (attListEl && history) {
        attListEl.innerHTML = `
          <div class="att-history-summary">
            <div class="att-history-stat"><div class="detail-stat-label">Present</div><div class="detail-stat-val mono" style="color:var(--pill-emerald-text);">${history.totals.strictPresentDays}</div></div>
            <div class="att-history-stat"><div class="detail-stat-label">Late</div><div class="detail-stat-val mono" style="color:var(--pill-amber-text);">${history.totals.lateDays}</div></div>
            <div class="att-history-stat"><div class="detail-stat-label">Absent</div><div class="detail-stat-val mono" style="color:var(--pill-rose-text);">${history.totals.absentDays}</div></div>
            <div class="att-history-stat"><div class="detail-stat-label">Excused</div><div class="detail-stat-val mono" style="color:var(--pill-cyan-text);">${history.totals.excusedDays}</div></div>
            <div class="att-history-stat"><div class="detail-stat-label">Register Days</div><div class="detail-stat-val mono">${history.totals.totalMarkedDays}</div></div>
          </div>
          <div class="att-history-list">
            ${
              history.dates.length === 0
                ? `<div class="empty-mini">No daily register dates logged yet for this semester.</div>`
                : history.dates
                    .map((d) => {
                      const cls =
                        d.status === "Present"
                          ? "pill-emerald"
                          : d.status === "Late"
                            ? "pill-amber"
                            : d.status === "Absent"
                              ? "pill-rose"
                              : "pill-cyan";
                      return `
                        <div class="att-history-row">
                          <span class="mono" style="font-size:13px; font-weight:600;">${escapeHtml(formatIsoDateLabel(d.date))}</span>
                          <span class="pill ${cls}">${escapeHtml(d.status)}</span>
                        </div>
                      `;
                    })
                    .join("")
            }
          </div>
        `;
      }
    } else {
      if (heroEl) {
        heroEl.innerHTML = `
          <div class="student-portal-hero-top">
            <div>
              <div class="modal-kicker">${escapeHtml(settings.campusName || "CampusCore")} &bull; Student Portal</div>
              <h2 class="modal-title">Welcome, ${escapeHtml(session.name || "Student")}</h2>
              <p class="card-subtitle">
                Account Email: <strong>${escapeHtml(session.email || "—")}</strong>
                ${session.rollNo ? ` &bull; Roll No: <span class="mono">${escapeHtml(session.rollNo)}</span>` : ""}
              </p>
            </div>
            <span class="pill pill-amber">Record Linking Pending</span>
          </div>
          <p style="margin-top:10px; font-size:13px; color:var(--text-secondary);">
            Your login account is active, and campus notices &amp; college information are available below. Once the Admin Office enrolls a student record matching your Email or Roll No, your personal CGPA, attendance log, and fee receipts will appear here automatically.
          </p>
        `;
      }
      if (kpisEl) kpisEl.innerHTML = "";
      if (attBadgeEl) attBadgeEl.textContent = "Not Linked";
      if (attListEl) {
        attListEl.innerHTML = `<div class="empty-mini">No enrolled student record linked to ${escapeHtml(session.email || "this account")} yet.</div>`;
      }
    }

    if (noticesEl) {
      const myBranch = student?.branch || "";
      const relevantNotices = (state.notices || []).filter(
        (n) => !n.audience || n.audience === "All Campus" || (myBranch && n.audience === myBranch)
      );
      noticesEl.innerHTML =
        relevantNotices.length === 0
          ? `<div class="empty-mini">No circulars for your department right now.</div>`
          : relevantNotices.slice(0, 4).map((n) => renderNoticeCardMarkup(n)).join("");
    }

    if (collegeEl) {
      const branches = state.branches || CampusCore.Data.getBranches();
      collegeEl.innerHTML = `
        <header class="card-header">
          <div>
            <h2 class="card-title">College Information &amp; Academic Guidelines</h2>
            <p class="card-subtitle">${escapeHtml(settings.campusName || "CampusCore")} &bull; Session ${escapeHtml(settings.academicYear || "2026–27")}</p>
          </div>
          <span class="pill pill-emerald mono">Min Attendance: ${minAttPct}%</span>
        </header>
        <div class="detail-grid detail-grid-3">
          <div class="detail-stat-box">
            <div class="detail-stat-label">Institution Name</div>
            <div class="detail-stat-val">${escapeHtml(settings.campusName || "CampusCore Institute of Technology")}</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Minimum Attendance</div>
            <div class="detail-stat-val mono">${minAttPct}% Required</div>
          </div>
          <div class="detail-stat-box">
            <div class="detail-stat-label">Standard Semester Fee</div>
            <div class="detail-stat-val mono">${formatCurrency(settings.defaultTotalFee || 85000)}</div>
          </div>
          <div class="detail-stat-box detail-span-full">
            <div class="detail-stat-label">Active Campus Departments (${branches.length})</div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;">
              ${branches
                .map(
                  (b) =>
                    `<span class="pill ${b.pillClass || "pill-indigo"}"><span class="mono" style="font-weight:700;">${escapeHtml(b.code)}</span> ${escapeHtml(b.name)}</span>`
                )
                .join("")}
            </div>
          </div>
        </div>
      `;
    }
  }

  function renderRules(state) {
    const perms = state.auth?.permissions || CampusCore.Store.getPermissions();
    if (!perms.canViewCampusRules) return;

    const session = state.auth?.session || {};
    const settings = state.settings || CampusCore.Data.DEFAULT_SETTINGS;
    const minAtt = settings.minAttendancePct ?? 75;
    const defFee = settings.defaultTotalFee ?? 85000;

    const kickerEl = document.getElementById("rules-college-kicker");
    if (kickerEl) {
      kickerEl.textContent = `${settings.campusName || session.collegeName || "CampusCore"}${session.collegeCode ? ` (${session.collegeCode})` : ""} • Rules & Discipline`;
    }

    const rules = (state.rules || []).filter((r) => {
      if (perms.isAdmin) return true;
      if (perms.isTeacher) return r.audience !== "Students Only";
      if (perms.isStudent) return r.audience !== "Faculty Only";
      return true;
    });

    const stripEl = document.getElementById("rules-policy-strip");
    if (stripEl) {
      stripEl.innerHTML = `
        <article class="kpi-card" style="--kpi-accent: var(--accent-indigo); --kpi-top-grad: linear-gradient(90deg, var(--accent-indigo), var(--accent-cyan));">
          <div class="kpi-top"><span class="kpi-label">Institution</span><span class="pill pill-indigo mono">${escapeHtml(session.collegeCode || "CAMPUS")}</span></div>
          <div class="kpi-value" style="font-size:17px; line-height:1.3;">${escapeHtml(settings.campusName || session.collegeName || "CampusCore")}</div>
          <div class="kpi-foot"><span>Session ${escapeHtml(settings.academicYear || "2026–27")}</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-emerald); --kpi-top-grad: linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan));">
          <div class="kpi-top"><span class="kpi-label">Min Attendance Required</span><span class="pill pill-emerald mono">Mandatory</span></div>
          <div class="kpi-value mono">${minAtt}%</div>
          <div class="kpi-foot"><span>Required for semester exams</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-cyan); --kpi-top-grad: linear-gradient(90deg, var(--accent-cyan), var(--accent-indigo));">
          <div class="kpi-top"><span class="kpi-label">Standard Semester Fee</span><span class="pill pill-cyan mono">Accounts</span></div>
          <div class="kpi-value mono">${formatCurrency(defFee)}</div>
          <div class="kpi-foot"><span>Keep official receipt numbers</span></div>
        </article>
        <article class="kpi-card" style="--kpi-accent: var(--accent-amber); --kpi-top-grad: linear-gradient(90deg, var(--accent-amber), var(--accent-rose));">
          <div class="kpi-top"><span class="kpi-label">Active Guidelines</span><span class="pill pill-amber mono">${perms.isAdmin ? "Admin Editable" : "Follow Strictly"}</span></div>
          <div class="kpi-value mono">${rules.length}</div>
          <div class="kpi-foot"><span>${perms.isStudent ? "Student rules & discipline" : perms.isTeacher ? "Faculty & campus policies" : "Published campus guidelines"}</span></div>
        </article>
      `;
    }

    const catPills = {
      Attendance: "pill-emerald",
      Discipline: "pill-rose",
      Academics: "pill-indigo",
      Finance: "pill-cyan",
      Documentation: "pill-amber",
    };

    const gridEl = document.getElementById("rules-list-grid");
    if (gridEl) {
      if (rules.length === 0) {
        gridEl.innerHTML = `<div class="surface-card" style="grid-column:1/-1; text-align:center; padding:32px; color:var(--text-muted);">No campus rules published yet.</div>`;
      } else {
        gridEl.innerHTML = rules
          .map((r) => {
            const pCls = catPills[r.category] || "pill-indigo";
            return `
              <article class="rule-card">
                <div class="rule-card-head">
                  <span class="pill ${pCls}">${escapeHtml(r.category)}</span>
                  <span class="pill pill-archived" style="font-size:11px;">${escapeHtml(r.audience)}</span>
                </div>
                <h3 class="rule-card-title">${escapeHtml(r.title)}</h3>
                <p class="rule-card-desc">${escapeHtml(r.description)}</p>
                <div class="rule-card-foot">
                  <span>Applies to: <strong>${escapeHtml(r.audience)}</strong></span>
                  ${
                    perms.canManageCampusRules
                      ? `<button type="button" class="btn-danger-sm" style="height:26px; padding:0 9px; font-size:11.5px;" data-remove-rule="${escapeHtml(r.id)}">Remove</button>`
                      : ""
                  }
                </div>
              </article>
            `;
          })
          .join("");
      }
    }
  }

  function renderAll(state) {
    const minAttPct = state.settings?.minAttendancePct || 75;
    const fullMetrics = CampusCore.Analytics.computeMetrics(state.students, {
      minAttendancePct: minAttPct,
    });
    const liveMetrics =
      state.filteredStudents.length === state.students.length
        ? fullMetrics
        : CampusCore.Analytics.computeMetrics(state.filteredStudents, {
            minAttendancePct: minAttPct,
          });

    renderShell(state, fullMetrics);
    renderOverview(state, fullMetrics);
    renderAdminPanel(state, fullMetrics);
    renderTeacherPanel(state);
    renderStudentPortal(state, fullMetrics);
    renderNoticesPage(state);
    renderDirectory(state);
    renderAttendance(state);
    renderFees(state, fullMetrics);
    renderDepartments(liveMetrics, state);
    renderAuditLog(state);
    renderRules(state);
    renderSettings(state);
  }

  function renderReceiptModal(student) {
    const branchMeta = CampusCore.Data.getBranchMeta(student.branch);
    const college = getCollegeBranding();
    const kickerEl = document.getElementById("receipt-college-kicker");
    if (kickerEl) {
      kickerEl.textContent = `${college.label} · ${college.year} · Official Fee Receipt`;
    }
    const body = document.getElementById("receipt-modal-body");
    if (!body) return;
    const receiptDate = student.lastPaymentDate
      ? formatIsoDateLabel(student.lastPaymentDate)
      : formatIsoDateLabel(new Date().toISOString().slice(0, 10));

    body.innerHTML = `
      <div class="receipt-head-banner">
        <div>
          <div class="detail-stat-label">Institution</div>
          <div class="detail-stat-val" style="font-size:14px;">${escapeHtml(college.name)}</div>
        </div>
        <div style="text-align:right;">
          <div class="detail-stat-label">College Code &amp; Session</div>
          <div class="detail-stat-val mono">${escapeHtml(college.code || "—")} &bull; ${escapeHtml(college.year)}</div>
        </div>
      </div>

      <div class="receipt-head-banner" style="margin-top:-4px;">
        <div>
          <div class="detail-stat-label">Receipt Number</div>
          <div class="detail-stat-val mono" style="font-size:15px;">${escapeHtml(student.lastReceiptNo || "REC-PENDING")}</div>
        </div>
        <div style="text-align:right;">
          <div class="detail-stat-label">Payment Date</div>
          <div class="detail-stat-val mono">${escapeHtml(receiptDate)}</div>
        </div>
      </div>

      <div class="receipt-grid">
        <div class="detail-stat-box">
          <div class="detail-stat-label">Student Name</div>
          <div class="detail-stat-val">${escapeHtml(student.name)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Roll No</div>
          <div class="detail-stat-val mono">${escapeHtml(student.rollNo)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Admission No</div>
          <div class="detail-stat-val mono">${escapeHtml(student.admissionNo || "—")}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Department</div>
          <div class="detail-stat-val">${escapeHtml(branchMeta.name)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Course</div>
          <div class="detail-stat-val">${escapeHtml(student.course)}</div>
        </div>
        <div class="detail-stat-box">
          <div class="detail-stat-label">Semester</div>
          <div class="detail-stat-val">${escapeHtml(student.semester)}</div>
        </div>
        <div class="detail-stat-box detail-span-full">
          <div class="detail-stat-label">Payment Mode</div>
          <div class="detail-stat-val mono">${escapeHtml(student.paymentMode || "UPI")}</div>
        </div>
      </div>

      <div class="receipt-totals-box">
        <div class="receipt-total-row">
          <span>Total Semester Fee</span>
          <span class="mono">${formatCurrency(student.totalFee)}</span>
        </div>
        <div class="receipt-total-row">
          <span>Latest Payment Recorded</span>
          <span class="mono" style="color:var(--pill-emerald-text); font-weight:600;">${formatCurrency(student.lastPaymentAmount || student.paidAmount)}</span>
        </div>
        <div class="receipt-total-row">
          <span>Total Paid to Date</span>
          <span class="mono">${formatCurrency(student.paidAmount)}</span>
        </div>
        <div class="receipt-total-row is-highlight">
          <span>Balance Due</span>
          <div style="display:flex; align-items:center; gap:10px;">
            ${renderFeePill(student.feeStatus)}
            <span class="mono">${formatCurrency(student.balanceDue)}</span>
          </div>
        </div>
        ${
          student.lastPaymentNote
            ? `<div style="font-size:12px; color:var(--text-muted); padding-top:4px;">Note: ${escapeHtml(student.lastPaymentNote)}</div>`
            : ""
        }
      </div>
    `;
  }

  CampusCore.Render = {
    renderAll,
    renderAdminPanel,
    setAdminAccountsPage,
    renderDetailModal,
    renderReceiptModal,
    renderAttendanceHistoryModal,
    showToast,
  };
})();
