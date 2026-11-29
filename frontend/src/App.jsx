import { useEffect, useState } from "react";
import { useUser, useClerk, useAuth, AuthenticateWithRedirectCallback } from "@clerk/react";

import Cases from "./cases.jsx";
import CaseDetails from "./CaseDetails.jsx";
import Reports from "./Reports.jsx";
import SignIn from "./components/auth/SignIn.jsx";
import SignUp from "./components/auth/SignUp.jsx";
import ForgotPassword from "./components/auth/ForgotPassword.jsx";
import LogoutModal from "./components/auth/LogoutModal.jsx";
import InvestigatorKeyModal from "./components/auth/InvestigatorKeyModal.jsx";
import LandingPage from "./components/LandingPage.jsx";


import {
  getCaseAnalyses,
  getAnalysis,
  getSightings,
  getMatches,
  uploadCCTV,
  getEvidenceImageUrl,
  setAuthTokenGetter,
  setUserRoleGetter,
  setInvestigatorKeyGetter,
  setCurrentUserGetter,
} from "./api";

import "./index.css";


function App() {

  // ======================================================
  // APPLICATION NAVIGATION & CLERK AUTH STATE
  // ======================================================

  let isLoaded = true;
  let isSignedIn = false;
  let clerkUser = null;
  let signOut = async () => {};
  let getToken = null;

  try {
    const userRes = useUser();
    isLoaded = userRes?.isLoaded ?? false;
    isSignedIn = userRes?.isSignedIn ?? false;
    clerkUser = userRes?.user ?? null;
    const clerkRes = useClerk();
    if (clerkRes?.signOut) {
      signOut = clerkRes.signOut;
    }
    const authRes = useAuth();
    if (authRes?.getToken) {
      getToken = authRes.getToken;
    }
  } catch (err) {
    // ClerkProvider not mounted, fallback gracefully
    isLoaded = true;
    isSignedIn = false;
  }

  // Investigator Secret Key & Clearance State
  const [investigatorKey, setInvestigatorKey] = useState(() => {
    return sessionStorage.getItem("missing_person_investigator_key") || "";
  });

  const [userRole, setUserRole] = useState(() => {
    const key = sessionStorage.getItem("missing_person_investigator_key");
    return key ? "investigator" : "viewer";
  });

  const [showKeyModal, setShowKeyModal] = useState(false);

  // Automatically wire Clerk token getter to API client
  useEffect(() => {
    if (getToken) {
      setAuthTokenGetter(getToken);
    }
  }, [getToken]);

  // Sync current user info for case ownership tracking
  useEffect(() => {
    if (clerkUser) {
      setCurrentUserGetter(() => ({
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress || "",
        name: clerkUser.fullName || clerkUser.username || "",
      }));
    } else {
      setCurrentUserGetter(() => null);
    }
  }, [clerkUser]);

  // Sync role and investigator key to API client and storage
  useEffect(() => {
    setInvestigatorKeyGetter(() => investigatorKey);
    setUserRoleGetter(() => (investigatorKey ? "investigator" : "viewer"));
    if (investigatorKey) {
      sessionStorage.setItem("missing_person_investigator_key", investigatorKey);
      setUserRole("investigator");
    } else {
      sessionStorage.removeItem("missing_person_investigator_key");
      setUserRole("viewer");
    }
  }, [investigatorKey]);


  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [currentPage, setCurrentPage] =
    useState("landing");

  const [activeCaseId, setActiveCaseId] =
    useState(null);

  const [selectedCaseId, setSelectedCaseId] =
    useState(null);

  // Sync routing state based on Clerk auth state
  useEffect(() => {
    // Handle SSO callback redirect from Google OAuth
    if (window.location.pathname === "/sso-callback") {
      setCurrentPage("sso-callback");
      return;
    }

    // Landing page is accessible to everyone
    if (currentPage === "landing") return;

    if (!isLoaded) return;

    // If signed in with Clerk, redirect from auth pages
    if (isSignedIn && ["signin", "signup", "forgot-password", "sso-callback"].includes(currentPage)) {
      setCurrentPage(userRole === "investigator" ? "dashboard" : "cases");
    }

    // Protect investigator-only pages: redirect public users to cases
    if (isSignedIn && userRole !== "investigator" && ["dashboard", "reports"].includes(currentPage)) {
      setCurrentPage("cases");
    }
  }, [isLoaded, isSignedIn, currentPage]);



  // ======================================================
  // DASHBOARD STATE
  // ======================================================

  const [caseId, setCaseId] =
    useState("1");

  const [analyses, setAnalyses] =
    useState([]);

  const [selectedAnalysis, setSelectedAnalysis] =
    useState(null);

  const [sightings, setSightings] =
    useState([]);

  const [matches, setMatches] =
    useState([]);

  const [selectedMatchModal, setSelectedMatchModal] =
    useState(null);

  const [matchConfidenceFilter, setMatchConfidenceFilter] =
    useState("all");

  const [loading, setLoading] =
    useState(false);

  const [uploading, setUploading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [selectedFile, setSelectedFile] =
    useState(null);


  // ======================================================
  // LOAD ANALYSES
  // ======================================================

  async function loadAnalyses() {

    if (!caseId) {
      setAnalyses([]);
      return;
    }

    try {

      setLoading(true);
      setError("");

      const data =
        await getCaseAnalyses(caseId);

      setAnalyses(
        Array.isArray(data?.analyses)
          ? data.analyses
          : []
      );

    } catch (err) {

      console.error(
        "Load analyses error:",
        err
      );

      setError(
        err?.message ||
        "Could not load analyses."
      );

      setAnalyses([]);

    } finally {

      setLoading(false);

    }
  }


  // ======================================================
  // LOAD SINGLE ANALYSIS
  // ======================================================

  async function openAnalysis(
    analysisId
  ) {

    if (!analysisId || !caseId) {
      return;
    }

    try {

      setLoading(true);
      setError("");

      const [
        analysisData,
        sightingsData,
        matchesData,
      ] = await Promise.all([

        getAnalysis(
          caseId,
          analysisId
        ),

        getSightings(
          caseId,
          analysisId
        ),

        getMatches(
          caseId,
          analysisId
        ),

      ]);


      setSelectedAnalysis(
        analysisData
      );


      setSightings(
        Array.isArray(
          sightingsData?.confirmed_sightings
        )
          ? sightingsData.confirmed_sightings
          : []
      );

      setMatches(
        Array.isArray(
          matchesData?.potential_matches
        )
          ? matchesData.potential_matches
          : []
      );

    } catch (err) {

      console.error(
        "Open analysis error:",
        err
      );

      setError(
        err?.message ||
        "Could not load analysis."
      );

    } finally {

      setLoading(false);

    }
  }


  // ======================================================
  // LOAD ANALYSES WHEN DASHBOARD CASE CHANGES
  // ======================================================

  useEffect(() => {

    if (
      currentPage === "dashboard" &&
      caseId
    ) {

      loadAnalyses();

    }

  }, [
    currentPage,
    caseId,
  ]);


  // ======================================================
  // OPEN CASE DETAILS
  // ======================================================

  function handleOpenCase(
    selectedCaseIdValue
  ) {

    if (
      selectedCaseIdValue === null ||
      selectedCaseIdValue === undefined
    ) {
      return;
    }


    const id =
      String(selectedCaseIdValue);


    console.log(
      "Opening case details:",
      id
    );


    // Store selected case

    setSelectedCaseId(id);

    setActiveCaseId(id);

    setCaseId(id);


    // Clear dashboard-specific data

    setSelectedAnalysis(null);

    setSightings([]);
    setMatches([]);

    setAnalyses([]);

    setSelectedFile(null);

    setError("");


    // Open Case Details page

    setCurrentPage(
      "case-details"
    );

  }


  // ======================================================
  // OPEN CASES PAGE
  // ======================================================

  function handleOpenCases() {

    setCurrentPage(
      "cases"
    );

    setSelectedAnalysis(null);

    setSightings([]);
    setMatches([]);

    setError("");

  }


  // ======================================================
  // OPEN GENERAL DASHBOARD
  // ======================================================

  function handleOpenDashboard() {

    setCurrentPage(
      "dashboard"
    );

    setError("");

  }


  // ======================================================
  // OPEN CCTV ANALYSIS
  // ======================================================

  function handleOpenCCTV(
    requestedCaseId = null
  ) {

    const id =
      requestedCaseId !== null &&
        requestedCaseId !== undefined
        ? String(requestedCaseId)
        : (
          activeCaseId
            ? String(activeCaseId)
            : String(caseId || "1")
        );


    console.log(
      "Opening CCTV analysis for case:",
      id
    );


    setSelectedCaseId(id);

    setActiveCaseId(id);

    setCaseId(id);


    setSelectedAnalysis(null);

    setSightings([]);
    setMatches([]);

    setAnalyses([]);

    setSelectedFile(null);

    setError("");


    setCurrentPage(
      "dashboard"
    );

  }


  // ======================================================
  // BACK TO CASE DETAILS
  // ======================================================

  function handleBackToCaseDetails() {

    if (!selectedCaseId) {

      setCurrentPage(
        "cases"
      );

      return;
    }


    setError("");

    setCurrentPage(
      "case-details"
    );

  }


  // ======================================================
  // UPLOAD CCTV
  // ======================================================

  async function handleUpload() {

    if (!selectedFile) {

      setError(
        "Please select a CCTV video first."
      );

      return;
    }


    if (!caseId) {

      setError(
        "Please select a case first."
      );

      return;
    }


    try {

      setUploading(true);

      setError("");


      const result =
        await uploadCCTV(
          caseId,
          selectedFile
        );


      console.log(
        "Upload result:",
        result
      );


      setSelectedFile(null);


      // --------------------------------------------------
      // Reset file input
      // --------------------------------------------------

      const fileInput =
        document.getElementById(
          "cctv-file"
        );


      if (fileInput) {
        fileInput.value = "";
      }


      // --------------------------------------------------
      // Refresh analyses
      // --------------------------------------------------

      await loadAnalyses();


      // --------------------------------------------------
      // Open newly created analysis
      // --------------------------------------------------

      if (result?.analysis_id) {

        await openAnalysis(
          result.analysis_id
        );

      }

    } catch (err) {

      console.error(
        "CCTV upload error:",
        err
      );

      setError(
        err?.message ||
        "CCTV analysis failed."
      );

    } finally {

      setUploading(false);

    }
  }


  // ======================================================
  // FORMAT TIMESTAMP
  // ======================================================

  function formatTimestamp(
    seconds
  ) {

    if (
      seconds === null ||
      seconds === undefined
    ) {
      return "--";
    }


    const number =
      Number(seconds);


    if (
      Number.isNaN(number)
    ) {
      return "--";
    }


    return `${number.toFixed(2)} sec`;

  }


  // ======================================================
  // FORMAT PERCENTAGE
  // ======================================================

  function percentage(
    value
  ) {

    if (
      value === null ||
      value === undefined
    ) {
      return "--";
    }


    const number =
      Number(value);


    if (
      Number.isNaN(number)
    ) {
      return "--";
    }


    return `${(
      number * 100
    ).toFixed(1)}%`;

  }


  // ======================================================
  // SIDEBAR
  // ======================================================

  function renderSidebar() {

    return (

      <aside className="sidebar">

        {/* ==================================================
            BRAND
        ================================================== */}

        <div className="brand">

          <div className="brand-icon">
            AI
          </div>


          <div>

            <div className="brand-title">
              Missing Person
            </div>

            <div className="brand-subtitle">
              AI Detection System
            </div>

          </div>

        </div>


        {/* ==================================================
            NAVIGATION
        ================================================== */}

        <nav>

          <div className="nav-section">
            SYSTEM
          </div>

          {/* LANDING PAGE */}

          <button
            type="button"
            className={
              "nav-item " +
              (
                currentPage === "landing"
                  ? "active"
                  : ""
              )
            }
            onClick={() =>
              setCurrentPage("landing")
            }
          >

            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            </span>

            Overview / Home

          </button>



          {/* DASHBOARD (INVESTIGATOR ONLY) */}
          {userRole === "investigator" && (
            <button
              type="button"
              className={
                "nav-item " +
                (
                  currentPage === "dashboard" &&
                    !activeCaseId
                    ? "active"
                    : ""
                )
              }
              onClick={
                handleOpenDashboard
              }
            >
              <span>
                ▣
              </span>
              Dashboard
            </button>
          )}


          {/* CASES */}

          <button
            type="button"
            className={
              "nav-item " +
              (
                currentPage === "cases" ||
                  currentPage === "case-details"
                  ? "active"
                  : ""
              )
            }
            onClick={
              handleOpenCases
            }
          >

            <span>
              ◉
            </span>

            {userRole === "investigator" ? "Cases" : "My Reported Cases"}

          </button>


          {/* INVESTIGATOR ONLY MODULES */}
          {userRole === "investigator" && (
            <>
              {/* CCTV ANALYSIS */}
              <button
                type="button"
                className={
                  "nav-item " +
                  (
                    currentPage === "dashboard" &&
                      activeCaseId
                      ? "active"
                      : ""
                  )
                }
                onClick={() =>
                  handleOpenCCTV(
                    activeCaseId || caseId
                  )
                }
              >
                <span>
                  ◫
                </span>
                CCTV Analysis
              </button>

              {/* ALERTS */}
              <button
                type="button"
                className="nav-item"
                onClick={() => {
                  setError(
                    "Alerts module is coming next."
                  );
                }}
              >
                <span>
                  ⚠
                </span>
                Alerts
              </button>

              <div className="nav-section">
                MANAGEMENT
              </div>

              {/* MISSING PERSONS */}
              <button
                type="button"
                className="nav-item"
                onClick={
                  handleOpenCases
                }
              >
                <span>
                  ◎
                </span>
                Missing Persons
              </button>

              {/* REPORTS */}
              <button
                type="button"
                className={
                  "nav-item " +
                  (
                    currentPage === "reports"
                    ? "active"
                    : ""
                  )
                }
                onClick={() => {
                  setCurrentPage("reports");
                  setError("");
                }}
              >
                <span>
                  ▤
                </span>
                Reports
              </button>
            </>
          )}

        </nav>


        {/* ==================================================
            SYSTEM STATUS & LOGOUT
        ================================================== */}

        <div className="sidebar-bottom" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>

          {/* LOGOUT */}

          <button
            type="button"
            className="nav-item logout-btn"
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "rgba(10, 30, 20, 0.5)",
              border: "1px solid rgba(0, 255, 127, 0.15)",
              color: "rgba(220, 255, 240, 0.8)",
              transition: "all 0.2s ease"
            }}
            onClick={() => {
              setShowLogoutConfirm(true);
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "#00ff7f";
              e.currentTarget.style.borderColor = "rgba(0, 255, 127, 0.4)";
              e.currentTarget.style.boxShadow = "0 0 10px rgba(0, 255, 127, 0.1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "rgba(220, 255, 240, 0.8)";
              e.currentTarget.style.borderColor = "rgba(0, 255, 127, 0.15)";
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            <span>
              ⎋
            </span>
            Logout
          </button>

          <div className="system-status">

            <div className="status-dot" />

            <div>

              <strong>
                System Online
              </strong>

              <span>
                AI engine operational
              </span>

            </div>

          </div>

        </div>

      </aside>

    );

  }


  // ======================================================
  // HEADER
  // ======================================================

  function renderHeader() {

    const isCasesPage =
      currentPage === "cases";


    const isCaseDetailsPage =
      currentPage === "case-details";


    let label =
      "INVESTIGATION";


    let title =
      "CCTV Intelligence Dashboard";


    if (isCasesPage) {

      label =
        "CASE MANAGEMENT";

      title =
        "Missing Person Cases";

    }


    if (isCaseDetailsPage) {

      label =
        "CASE MANAGEMENT";

      title =
        `Case #${selectedCaseId || caseId}`;

    }


    return (

      <header className="header">

        <div>

          <div className="page-label">

            {label}

          </div>


          <h1 className="header-title">
            {isCasesPage ? (
              <>Missing Person <em>Cases</em></>
            ) : isCaseDetailsPage ? (
              <>Case <em>#{selectedCaseId || caseId}</em> Details</>
            ) : (
              <>CCTV <em>Intelligence</em> Dashboard</>
            )}
          </h1>

        </div>


        <div className="header-right">

          <div className="connection">

            <span />

          </div>

          {/* RBAC Clearance Level Badge & Secret Key Login (Only shown when active) */}
          {userRole === "investigator" && (
            <div style={{ display: "flex", alignItems: "center" }}>
              <button
                type="button"
                title="Click to lock session and revoke Investigator clearance"
                onClick={() => {
                  if (window.confirm("Lock session and revoke Investigator clearance? You will return to Public Viewer mode.")) {
                    setInvestigatorKey("");
                  }
                }}
                style={{
                  background: "rgba(212, 247, 114, 0.15)",
                  border: "1px solid rgba(212, 247, 114, 0.45)",
                  color: "#d4f772",
                  borderRadius: "20px",
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  transition: "all 0.2s ease"
                }}
              >
                <span>🛡️ Clearance: Investigator (Active)</span>
                <span style={{ fontSize: "10px", opacity: 0.85, textDecoration: "underline" }}>[Lock]</span>
              </button>
            </div>
          )}

          {clerkUser ? (
            <div className="profile-menu-container">
              <button
                type="button"
                className="profile-badge"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                👤 {clerkUser.fullName || clerkUser.primaryEmailAddress?.emailAddress || "Admin"}
              </button>

              {showProfileDropdown && (
                <div className="profile-dropdown">
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => {
                      alert("Profile Settings");
                      setShowProfileDropdown(false);
                    }}
                  >
                    👤 Profile
                  </button>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => {
                      alert("System Settings");
                      setShowProfileDropdown(false);
                    }}
                  >
                    ⚙️ Settings
                  </button>
                  {userRole !== "investigator" && (
                    <button
                      type="button"
                      className="profile-dropdown-item"
                      style={{ color: "#d4f772" }}
                      onClick={() => {
                        setShowProfileDropdown(false);
                        setShowKeyModal(true);
                      }}
                    >
                      🛡️ Investigator Login
                    </button>
                  )}
                  <div className="profile-dropdown-divider" />
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    style={{ color: "var(--red)" }}
                    onClick={() => {
                      setShowProfileDropdown(false);
                      setShowLogoutConfirm(true);
                    }}
                  >
                    ⎋ Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="signin-btn"
              style={{
                padding: "6px 14px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "600",
                background: "rgba(0, 255, 127, 0.1)",
                border: "1px solid rgba(0, 255, 127, 0.3)",
                color: "#00ff7f",
                cursor: "pointer",
                transition: "all 0.2s ease",
                boxShadow: "0 0 10px rgba(0, 255, 127, 0.05)",
              }}
              onClick={() => {
                setCurrentPage("signin");
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(0, 255, 127, 0.2)";
                e.currentTarget.style.boxShadow = "0 0 15px rgba(0, 255, 127, 0.2)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(0, 255, 127, 0.1)";
                e.currentTarget.style.boxShadow = "0 0 10px rgba(0, 255, 127, 0.05)";
              }}
            >
              Sign In
            </button>
          )}
        </div>

      </header>

    );

  }



  // ======================================================
  // MOBILE / TABLET BURGER DRAWER MENU
  // ======================================================

  function renderMobileMenu() {

    if (!mobileMenuOpen) return null;

    return (

      <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)}>

        <div className="mobile-menu-drawer" onClick={(e) => e.stopPropagation()}>

          <div className="mobile-menu-header">

            <div className="brand" style={{ height: "auto", borderBottom: "none", padding: 0 }}>
              <div className="brand-icon">AI</div>
              <div>
                <div className="brand-title">Missing Person</div>
                <div className="brand-subtitle">AI Detection System</div>
              </div>
            </div>

            <button
              type="button"
              className="mobile-menu-close-btn"
              onClick={() => setMobileMenuOpen(false)}
            >
              ✕
            </button>

          </div>


          <nav className="mobile-menu-nav">

            <div className="nav-section">
              SYSTEM
            </div>

            <button
              type="button"
              className={`nav-item ${currentPage === "landing" ? "active" : ""}`}
              onClick={() => {
                setCurrentPage("landing");
                setMobileMenuOpen(false);
              }}
            >
              Overview / Home
            </button>

            {userRole === "investigator" && (
              <button
                type="button"
                className={`nav-item ${currentPage === "dashboard" ? "active" : ""}`}
                onClick={() => {
                  handleOpenDashboard();
                  setMobileMenuOpen(false);
                }}
              >
                Dashboard
              </button>
            )}

            <button
              type="button"
              className={`nav-item ${currentPage === "cases" || currentPage === "case-details" ? "active" : ""}`}
              onClick={() => {
                handleOpenCases();
                setMobileMenuOpen(false);
              }}
            >
              {userRole === "investigator" ? "Cases" : "My Reported Cases"}
            </button>

          </nav>

        </div>

      </div>

    );

  }


  // ======================================================
  // BOTTOM NAVIGATION (MOBILE & TABLET)
  // ======================================================

  function renderBottomNav() {

    return (

      <nav className="bottom-nav" aria-label="Mobile Navigation">

        <button
          type="button"
          className={`bottom-nav-item ${currentPage === "landing" ? "active" : ""}`}
          onClick={() => {
            setCurrentPage("landing");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <span className="bottom-nav-label">Home</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${currentPage === "cases" ? "active" : ""}`}
          onClick={() => {
            handleOpenCases();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <span className="bottom-nav-label">Cases</span>
        </button>

        {userRole === "investigator" && (
          <button
            type="button"
            className={`bottom-nav-item ${currentPage === "dashboard" ? "active" : ""}`}
            onClick={() => {
              handleOpenDashboard();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="bottom-nav-label">Dashboard</span>
          </button>
        )}

      </nav>

    );

  }



  // ======================================================
  // CASE MANAGEMENT PAGE
  // ======================================================

  function renderCasesPage() {

    return (

      <>

        {renderHeader()}


        <Cases
          onOpenCase={
            handleOpenCase
          }
          userRole={userRole}
          currentUser={clerkUser ? {
            id: clerkUser.id,
            email: clerkUser.primaryEmailAddress?.emailAddress || "",
            name: clerkUser.fullName || clerkUser.username || "",
          } : null}
          onOpenKeyModal={() => setShowKeyModal(true)}
        />

      </>

    );

  }


  // ======================================================
  // CASE DETAILS PAGE
  // ======================================================

  function renderCaseDetailsPage() {

    if (!selectedCaseId) {

      return (

        <>

          {renderHeader()}

          <div className="content">

            <div className="error-box">

              <strong>
                No Case Selected
              </strong>

              <span>
                Please select a case first.
              </span>

              <button
                type="button"
                onClick={
                  handleOpenCases
                }
              >
                Go to Cases
              </button>

            </div>

          </div>

        </>

      );

    }


    return (

      <>

        {renderHeader()}


        <CaseDetails
          caseId={
            selectedCaseId
          }
          userRole={userRole}
          onBack={
            handleOpenCases
          }
          onOpenCCTV={() =>
            handleOpenCCTV(
              selectedCaseId
            )
          }
        />

      </>

    );

  }


  // ======================================================
  // RBAC ACCESS RESTRICTED SCREEN
  // ======================================================

  function renderAccessRestricted(moduleName = "AI CCTV Analysis & Reports") {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
        textAlign: "center",
        padding: "40px 24px",
        background: "rgba(11, 30, 20, 0.75)",
        borderRadius: "16px",
        border: "1px solid rgba(239, 68, 68, 0.35)",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.4)",
        maxWidth: "720px",
        margin: "30px auto"
      }}>
        <div style={{
          width: "64px",
          height: "64px",
          borderRadius: "50%",
          background: "rgba(239, 68, 68, 0.15)",
          border: "2px solid rgba(239, 68, 68, 0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "28px",
          marginBottom: "18px"
        }}>
          🔒
        </div>

        <div style={{
          color: "#f87171",
          fontSize: "12px",
          fontWeight: "800",
          letterSpacing: "1.5px",
          textTransform: "uppercase",
          marginBottom: "10px"
        }}>
          RBAC Security Policy • Clearance Required
        </div>

        <h2 style={{
          color: "#ffffff",
          fontSize: "24px",
          fontFamily: "Lora, serif",
          marginBottom: "12px"
        }}>
          Access Restricted: {moduleName}
        </h2>

        <p style={{
          color: "#a0b8a9",
          fontSize: "14px",
          lineHeight: "1.6",
          maxWidth: "540px",
          marginBottom: "24px"
        }}>
          Under system Role-Based Access Control (RBAC), biometric face matching, live CCTV surveillance processing, and intelligence investigation reports are restricted strictly to authorized Law Enforcement and certified Investigative Officers.
        </p>

        <div style={{
          background: "rgba(239, 68, 68, 0.08)",
          border: "1px solid rgba(239, 68, 68, 0.25)",
          borderRadius: "10px",
          padding: "12px 20px",
          marginBottom: "24px",
          display: "flex",
          gap: "16px",
          justifyContent: "center",
          fontSize: "13px",
          flexWrap: "wrap"
        }}>
          <div>
            <span style={{ color: "#a0b8a9" }}>Your Current Role: </span>
            <strong style={{ color: "#fca5a5" }}>PUBLIC VIEWER (LEVEL 0)</strong>
          </div>
          <div style={{ color: "#ffffff", opacity: 0.3 }}>|</div>
          <div>
            <span style={{ color: "#a0b8a9" }}>Required Clearance: </span>
            <strong style={{ color: "#d4f772" }}>INVESTIGATOR / ADMIN (LEVEL 2)</strong>
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            type="button"
            onClick={() => setShowKeyModal(true)}
            style={{
              background: "#d4f772",
              color: "#0b1e14",
              border: "none",
              padding: "12px 22px",
              borderRadius: "8px",
              fontWeight: "700",
              cursor: "pointer",
              fontSize: "13px"
            }}
          >
            🛡️ Enter Investigator Secret Key
          </button>
          <button
            type="button"
            onClick={() => handleOpenCases()}
            style={{
              background: "transparent",
              color: "#a0b8a9",
              border: "1px solid rgba(160, 184, 169, 0.3)",
              padding: "12px 18px",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: "pointer",
              fontSize: "13px"
            }}
          >
            View Public Missing Persons
          </button>
        </div>
      </div>
    );
  }

  // ======================================================
  // REPORTS PAGE (RBAC PROTECTED)
  // ======================================================

  function renderReportsPage() {
    if (userRole !== "investigator") {
      return (
        <>
          {renderHeader()}
          <div className="content">
            {renderAccessRestricted("Forensic Intelligence Reports")}
          </div>
        </>
      );
    }

    return (
      <>
        {renderHeader()}
        <div className="content">
          <Reports
            onOpenCase={handleOpenCase}
            onOpenCCTV={handleOpenCCTV}
          />
        </div>
      </>
    );
  }

  // ======================================================
  // DASHBOARD PAGE
  // ======================================================

  function renderDashboardPage() {
    if (userRole !== "investigator") {
      return (
        <>
          {renderHeader()}
          <div className="content">
            {renderAccessRestricted("AI CCTV Analysis Engine")}
          </div>
        </>
      );
    }

    return (

      <>

        {renderHeader()}


        <div className="content">


          {/* =================================================
              ERROR
          ================================================= */}

          {error && (

            <div className="error-box">

              <strong>
                Error
              </strong>


              <span>
                {error}
              </span>


              <button
                type="button"
                onClick={() =>
                  setError("")
                }
                aria-label="Close error"
              >
                ×
              </button>

            </div>

          )}


          {/* =================================================
              ACTIVE CASE
          ================================================= */}

          <section className="control-card">

            <div>

              <div className="card-label">
                ACTIVE CASE
              </div>


              <h2>
                Missing Person Case
              </h2>


              {activeCaseId && (

                <p>
                  Currently investigating
                  Case #{activeCaseId}
                </p>

              )}

            </div>


            <div className="case-controls">

              <label>
                Case ID
              </label>


              <input
                value={caseId}
                onChange={(event) => {

                  const value =
                    event.target.value;


                  setCaseId(value);

                  setActiveCaseId(
                    value || null
                  );

                  setSelectedCaseId(
                    value || null
                  );

                  setSelectedAnalysis(
                    null
                  );

                  setSightings([]);

                  setAnalyses([]);

                }}
                placeholder="1"
              />


              <button
                type="button"
                className="secondary-button"
                onClick={() => {

                  setActiveCaseId(
                    caseId
                  );

                  setSelectedCaseId(
                    caseId
                  );

                  setSelectedAnalysis(
                    null
                  );

                  setSightings([]);

                  loadAnalyses();

                }}
                disabled={
                  loading ||
                  !caseId
                }
              >
                Load Case
              </button>

            </div>

          </section>


          {/* =================================================
              STATISTICS
          ================================================= */}

          <section className="stats-grid">


            {/* ANALYSES */}

            <div className="stat-card">

              <div className="stat-icon">
                ◫
              </div>


              <div>

                <span>
                  CCTV ANALYSES
                </span>


                <strong>
                  {analyses.length}
                </strong>

              </div>

            </div>


            {/* SIGHTINGS */}

            <div className="stat-card">

              <div className="stat-icon">
                ◉
              </div>


              <div>

                <span>
                  CONFIRMED SIGHTINGS
                </span>


                <strong>

                  {analyses.reduce(
                    (
                      total,
                      item
                    ) =>
                      total +
                      Number(
                        item.confirmed_sightings ||
                        0
                      ),
                    0
                  )}

                </strong>

              </div>

            </div>


            {/* BEST MATCH */}

            <div className="stat-card">

              <div className="stat-icon">
                %
              </div>


              <div>

                <span>
                  BEST MATCH
                </span>


                <strong>

                  {analyses.length > 0

                    ? percentage(
                      Math.max(
                        ...analyses.map(
                          item =>
                            Number(
                              item.best_similarity ||
                              0
                            )
                        )
                      )
                    )

                    : "--"}

                </strong>

              </div>

            </div>


            {/* STATUS */}

            <div className="stat-card">

              <div className="stat-icon">
                ✓
              </div>


              <div>

                <span>
                  SYSTEM STATUS
                </span>


                <strong className="online">
                  ONLINE
                </strong>

              </div>

            </div>

          </section>


          {/* =================================================
              CCTV UPLOAD
          ================================================= */}

          <section className="upload-card">

            <div className="upload-header">

              <div>

                <div className="card-label">
                  CCTV ANALYSIS
                </div>


                <h2>
                  Analyze New CCTV Footage
                </h2>


                <p>
                  Upload CCTV footage to compare
                  detected faces against the
                  registered missing-person
                  profile.
                </p>

              </div>


              <div className="upload-symbol">
                ↑
              </div>

            </div>


            <div className="upload-area">

              <input
                id="cctv-file"
                type="file"
                accept=".mp4,.avi,.mov,.mkv,.webm"
                onChange={(event) => {

                  setSelectedFile(
                    event.target.files?.[0] ||
                    null
                  );

                }}
              />


              <label
                htmlFor="cctv-file"
                className="file-label"
              >

                <div className="upload-icon">
                  ↑
                </div>


                <strong>

                  {selectedFile
                    ? selectedFile.name
                    : "Select CCTV video"}

                </strong>


                <span>
                  MP4, AVI, MOV, MKV or WEBM
                </span>

              </label>

            </div>


            <button
              type="button"
              className="primary-button"
              disabled={
                uploading ||
                !selectedFile ||
                !caseId
              }
              onClick={
                handleUpload
              }
            >

              {uploading
                ? "Analyzing CCTV..."
                : "Start AI Analysis"}

            </button>

          </section>


          {/* =================================================
              ANALYSIS HISTORY
          ================================================= */}

          <section className="analysis-section">

            <div className="section-header">

              <div>

                <div className="card-label">
                  ANALYSIS HISTORY
                </div>


                <h2>
                  CCTV Analyses
                </h2>

              </div>


              <button
                type="button"
                className="refresh-button"
                onClick={
                  loadAnalyses
                }
                disabled={
                  loading
                }
              >
                ↻ Refresh
              </button>

            </div>


            {/* LOADING */}

            {loading && (

              <div className="loading">
                Loading analysis data...
              </div>

            )}


            {/* EMPTY */}

            {!loading &&
              analyses.length === 0 && (

                <div className="empty">

                  <div>
                    ◫
                  </div>


                  <strong>
                    No CCTV analyses found
                  </strong>


                  <span>
                    Upload a CCTV video to begin.
                  </span>

                </div>

              )}


            {/* LIST */}

            {!loading &&
              analyses.length > 0 && (

                <div className="analysis-list">

                  {analyses.map(
                    (analysis) => (

                      <button
                        type="button"
                        key={
                          analysis.id ||
                          analysis.analysis_id
                        }
                        className={
                          "analysis-row " +
                          (
                            selectedAnalysis
                              ?.analysis
                              ?.analysis_id ===
                              analysis.analysis_id
                              ? "selected"
                              : ""
                          )
                        }
                        onClick={() =>
                          openAnalysis(
                            analysis.analysis_id
                          )
                        }
                      >

                        <div className="analysis-main">

                          <div className="analysis-status">
                            <span />
                          </div>


                          <div>

                            <strong>
                              {
                                analysis.analysis_id
                              }
                            </strong>


                            <small>
                              Video ID #
                              {
                                analysis.video_id
                              }
                            </small>

                          </div>

                        </div>


                        <div className="analysis-metric">

                          <span>
                            POTENTIAL
                          </span>


                          <strong>
                            {
                              analysis.potential_matches ??
                              0
                            }
                          </strong>

                        </div>


                        <div className="analysis-metric">

                          <span>
                            CONFIRMED
                          </span>


                          <strong>
                            {
                              analysis.confirmed_sightings ??
                              0
                            }
                          </strong>

                        </div>


                        <div className="analysis-metric">

                          <span>
                            BEST MATCH
                          </span>


                          <strong>
                            {percentage(
                              analysis.best_similarity
                            )}
                          </strong>

                        </div>


                        <div className="analysis-status-text">

                          <span>
                            {
                              analysis.status ||
                              "UNKNOWN"
                            }
                          </span>

                          →

                        </div>

                      </button>

                    )
                  )}

                </div>

              )}

          </section>


          {/* =================================================
              SELECTED ANALYSIS
          ================================================= */}

          {selectedAnalysis && (

            <section className="result-section">


              <div className="section-header">

                <div>

                  <div className="card-label">
                    ANALYSIS RESULT
                  </div>


                  <h2>
                    Confirmed Sightings
                  </h2>

                </div>


                <div className="completed-badge">
                  ✓ COMPLETED
                </div>

              </div>


              {/* SUMMARY */}

              <div className="result-summary">

                <div>

                  <span>
                    ANALYSIS ID
                  </span>


                  <strong>
                    {
                      selectedAnalysis
                        ?.analysis
                        ?.analysis_id
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    POTENTIAL MATCHES
                  </span>


                  <strong>
                    {
                      selectedAnalysis
                        ?.analysis
                        ?.potential_matches ??
                      0
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    CONFIRMED
                  </span>


                  <strong>
                    {
                      selectedAnalysis
                        ?.analysis
                        ?.confirmed_sightings ??
                      0
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    BEST SIMILARITY
                  </span>


                  <strong>
                    {percentage(
                      selectedAnalysis
                        ?.analysis
                        ?.best_similarity
                    )}
                  </strong>

                </div>

              </div>


              {/* SIGHTINGS */}

              {sightings.length === 0 ? (

                <div className="no-sightings">

                  No confirmed sightings
                  were detected.

                </div>

              ) : (

                <div className="sightings-grid">

                  {sightings.map(
                    (sighting) => {

                      const activeAnalysisCaseId =
                        selectedAnalysis?.analysis?.case_id ||
                        selectedAnalysis?.case_id ||
                        caseId;

                      const imageUrl =
                        getEvidenceImageUrl(
                          activeAnalysisCaseId,
                          selectedAnalysis
                            ?.analysis
                            ?.analysis_id,
                          sighting.evidence_image
                        );


                      return (

                        <article
                          className="sighting-card"
                          key={
                            sighting.sighting_id
                          }
                        >

                          {/* IMAGE */}

                          <div className="evidence-image">

                            <img
                              src={imageUrl}
                              alt={
                                `Evidence ${sighting.sighting_id}`
                              }
                              onError={(event) => {

                                console.error(
                                  "Could not load evidence image:",
                                  imageUrl
                                );

                                event.currentTarget.style.display =
                                  "none";

                              }}
                            />


                            <div className="match-score">

                              {percentage(
                                sighting.best_similarity
                              )}

                            </div>

                          </div>


                          {/* BODY */}

                          <div className="sighting-body">

                            <div className="sighting-title">

                              <strong>
                                Sighting #
                                {
                                  sighting.sighting_id
                                }
                              </strong>


                              <span>
                                CONFIRMED
                              </span>

                            </div>


                            <div className="sighting-data">

                              <div>

                                <span>
                                  START
                                </span>


                                <strong>
                                  {formatTimestamp(
                                    sighting.start_timestamp
                                  )}
                                </strong>

                              </div>


                              <div>

                                <span>
                                  END
                                </span>


                                <strong>
                                  {formatTimestamp(
                                    sighting.end_timestamp
                                  )}
                                </strong>

                              </div>


                              <div>

                                <span>
                                  DURATION
                                </span>


                                <strong>
                                  {formatTimestamp(
                                    sighting.duration_seconds
                                  )}
                                </strong>

                              </div>


                              <div>

                                <span>
                                  CONFIRMATIONS
                                </span>


                                <strong>
                                  {
                                    sighting.confirmation_count ??
                                    0
                                  }
                                </strong>

                              </div>

                            </div>

                          </div>

                        </article>

                      );

                    }
                  )}

                </div>

              )}

              {/* =================================================
                  ALL DETECTED MATCHES IN VIDEO
              ================================================= */}
              {matches && matches.length > 0 && (
                <div className="matches-section">
                  <div className="matches-section-header">
                    <div>
                      <div className="card-label">VIDEO SURVEILLANCE MATCHES</div>
                      <h2>Detected Matches in Video ({matches.length})</h2>
                      <p style={{ color: "#a0b8a9", fontSize: "13px", margin: "4px 0 0" }}>
                        All surveillance video frames where face detection matched the missing person reference profile.
                      </p>
                    </div>

                    <div className="matches-filter-bar">
                      <button
                        type="button"
                        className={`matches-filter-btn ${matchConfidenceFilter === "all" ? "active" : ""}`}
                        onClick={() => setMatchConfidenceFilter("all")}
                      >
                        All ({matches.length})
                      </button>
                      <button
                        type="button"
                        className={`matches-filter-btn ${matchConfidenceFilter === "high" ? "active" : ""}`}
                        onClick={() => setMatchConfidenceFilter("high")}
                      >
                        High Confidence &gt; 70% ({matches.filter(m => (m.similarity || 0) >= 0.7).length})
                      </button>
                      <button
                        type="button"
                        className={`matches-filter-btn ${matchConfidenceFilter === "best" ? "active" : ""}`}
                        onClick={() => setMatchConfidenceFilter("best")}
                      >
                        Top &gt; 75% ({matches.filter(m => (m.similarity || 0) >= 0.75).length})
                      </button>
                    </div>
                  </div>

                  <div className="matches-grid">
                    {(matchConfidenceFilter === "high"
                      ? matches.filter(m => (m.similarity || 0) >= 0.7)
                      : matchConfidenceFilter === "best"
                      ? matches.filter(m => (m.similarity || 0) >= 0.75)
                      : matches
                    ).map((match, idx) => {
                      const activeAnalysisCaseId =
                        selectedAnalysis?.analysis?.case_id ||
                        selectedAnalysis?.case_id ||
                        caseId;

                      const matchImgUrl = getEvidenceImageUrl(
                        activeAnalysisCaseId,
                        selectedAnalysis?.analysis?.analysis_id,
                        match.evidence_image
                      );

                      return (
                        <div
                          key={match.evidence_image || idx}
                          className="match-card"
                          onClick={() => setSelectedMatchModal({ ...match, imageUrl: matchImgUrl })}
                        >
                          <div className="match-card-thumb">
                            <img
                              src={matchImgUrl}
                              alt={`Match frame ${match.frame}`}
                              loading="lazy"
                              onError={(e) => {
                                console.warn("Failed to load match thumbnail:", matchImgUrl);
                              }}
                            />
                            <div className="match-card-similarity">
                              {percentage(match.similarity)}
                            </div>
                          </div>

                          <div className="match-card-info">
                            <div className="match-card-row">
                              <span>Timestamp:</span>
                              <strong>{formatTimestamp(match.timestamp)}</strong>
                            </div>
                            <div className="match-card-row">
                              <span>Frame:</span>
                              <strong>#{match.frame}</strong>
                            </div>
                            {match.bounding_box && (
                              <div className="match-card-row">
                                <span>Box:</span>
                                <strong style={{ fontSize: "11px", color: "#a0b8a9" }}>
                                  {match.bounding_box.width}×{match.bounding_box.height} px
                                </strong>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </section>

          )}

        </div>

      </>

    );

  }

  // ======================================================
  // MAIN RENDER
  // ======================================================

  // Handle SSO callback page (Google OAuth redirect)
  if (currentPage === "sso-callback" || window.location.pathname === "/sso-callback") {

    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: "#0b1e14",
        color: "#d4f772",
        fontFamily: "Outfit, sans-serif",
        flexDirection: "column",
        gap: "16px"
      }}>
        <div style={{
          width: "44px", height: "44px",
          borderRadius: "8px",
          background: "rgba(212,247,114,0.15)",
          border: "1px solid rgba(212,247,114,0.45)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "18px", fontWeight: "800"
        }}>AI</div>
        <p style={{ color: "#a0b8a9", fontSize: "14px" }}>Completing Google sign-in...</p>
        <AuthenticateWithRedirectCallback signInForceRedirectUrl="/" signUpForceRedirectUrl="/" />
      </div>
    );
  }

  if (currentPage === "landing") {
    return (
      <LandingPage
        isSignedIn={isSignedIn}
        user={clerkUser}
        onLaunchApp={() => {
          if (!isSignedIn) {
            setCurrentPage("signin");
          } else if (userRole === "investigator") {
            handleOpenDashboard();
          } else {
            handleOpenCases();
          }
        }}
        onOpenCases={() => {
          if (!isSignedIn) {
            setCurrentPage("signin");
          } else {
            handleOpenCases();
          }
        }}
        onOpenDashboard={() => {
          if (!isSignedIn) {
            setCurrentPage("signin");
          } else if (userRole === "investigator") {
            handleOpenDashboard();
          } else {
            handleOpenCases();
          }
        }}
        onSignIn={() => setCurrentPage("signin")}
      />
    );
  }

  if (currentPage === "signin") {
    return (
      <SignIn
        onNavigate={setCurrentPage}
      />
    );
  }

  if (currentPage === "signup") {
    return (
      <SignUp
        onNavigate={setCurrentPage}
      />
    );
  }

  if (currentPage === "forgot-password") {
    return (
      <ForgotPassword onNavigate={setCurrentPage} />
    );
  }

  return (
    <>
      <div className="app">

        {/* ==================================================
          SIDEBAR
        ================================================== */}

        {renderSidebar()}


        {/* ==================================================
          MAIN
        ================================================== */}

        <main className="main">

          {currentPage === "cases" ? (

            renderCasesPage()

          ) : currentPage === "case-details" ? (

            renderCaseDetailsPage()

          ) : currentPage === "reports" && userRole === "investigator" ? (

            renderReportsPage()

          ) : userRole === "investigator" ? (

            renderDashboardPage()

          ) : (

            renderCasesPage()

          )}

        </main>

        {/* ==================================================
          FIXED BOTTOM NAVIGATION (MOBILE & TABLET)
        ================================================== */}

        {renderBottomNav()}


        {/* ==================================================
          MOBILE DRAWER MENU OVERLAY
        ================================================== */}

        {renderMobileMenu()}

      </div>

      <LogoutModal
        isOpen={showLogoutConfirm}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={async () => {
          try {
            await signOut();
            setCurrentPage("signin");
          } catch (err) {
            console.error("Sign out failed:", err);
          } finally {
            setShowLogoutConfirm(false);
          }
        }}
      />

      <InvestigatorKeyModal
        isOpen={showKeyModal}
        onClose={() => setShowKeyModal(false)}
        onSuccess={(key) => {
          setInvestigatorKey(key);
        }}
      />

      {/* MATCH DETAIL PREVIEW MODAL */}
      {selectedMatchModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px"
          }}
          onClick={() => setSelectedMatchModal(null)}
        >
          <div
            style={{
              background: "#173d2a",
              border: "1px solid rgba(212, 247, 114, 0.4)",
              borderRadius: "14px",
              padding: "24px",
              maxWidth: "700px",
              width: "100%",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.7)",
              color: "#ffffff",
              position: "relative"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", color: "#ffffff", fontFamily: "Lora, serif" }}>
                  Detected Surveillance Match
                </h3>
                <span style={{ fontSize: "12px", color: "#a0b8a9" }}>
                  Frame #{selectedMatchModal.frame} • {formatTimestamp(selectedMatchModal.timestamp)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatchModal(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#a0b8a9",
                  fontSize: "20px",
                  cursor: "pointer"
                }}
              >
                ✕
              </button>
            </div>

            <div style={{
              borderRadius: "8px",
              overflow: "hidden",
              border: "2px solid #d4f772",
              background: "#000",
              maxHeight: "440px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <img
                src={selectedMatchModal.imageUrl}
                alt={`Match detail frame ${selectedMatchModal.frame}`}
                style={{ width: "100%", height: "100%", maxHeight: "440px", objectFit: "contain" }}
              />
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "12px",
              marginTop: "16px",
              background: "rgba(11, 30, 20, 0.7)",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid rgba(212, 247, 114, 0.2)"
            }}>
              <div>
                <div style={{ fontSize: "11px", color: "#8da496" }}>MATCH CONFIDENCE</div>
                <div style={{ fontSize: "16px", fontWeight: "800", color: "#d4f772" }}>
                  {percentage(selectedMatchModal.similarity)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#8da496" }}>TIMESTAMP</div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "#ffffff" }}>
                  {formatTimestamp(selectedMatchModal.timestamp)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#8da496" }}>FRAME NUMBER</div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "#ffffff" }}>
                  #{selectedMatchModal.frame}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );


}


export default App;