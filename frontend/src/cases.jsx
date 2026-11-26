import { useEffect, useMemo, useState } from "react";

import {
    getCases,
    createCase,
    uploadReferenceImages,
    getReferenceImageUrl,
} from "./api";

import "./index.css";


function Cases({ onOpenCase, userRole = "viewer", currentUser = null, onOpenKeyModal }) {

    // ======================================================
    // STATE
    // ======================================================

    const [cases, setCases] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [viewerMode, setViewerMode] = useState("public_owner_only");
    const [isInvestigatorServer, setIsInvestigatorServer] = useState(false);

    const isInvestigator = userRole === "investigator" || isInvestigatorServer;

    const [showCreateForm, setShowCreateForm] =
        useState(false);

    const [creating, setCreating] = useState(false);

    const [uploading, setUploading] = useState(false);

    const [selectedCase, setSelectedCase] =
        useState(null);

    const [referenceFiles, setReferenceFiles] =
        useState([]);

    const [createReferenceFiles, setCreateReferenceFiles] =
        useState([]);

    const [searchQuery, setSearchQuery] =
        useState("");


    const [form, setForm] = useState({
        name: "",
        age: "",
        gender: "",
        last_seen_location: "",
        last_seen_date: "",
        description: "",
    });


    // ======================================================
    // LOAD CASES
    // ======================================================

    async function loadCases() {

        try {

            setLoading(true);
            setError("");

            const data = await getCases();

            setCases(
                Array.isArray(data?.cases)
                    ? data.cases
                    : []
            );

            if (data?.viewer_mode) {
                setViewerMode(data.viewer_mode);
            }
            if (typeof data?.is_investigator === "boolean") {
                setIsInvestigatorServer(data.is_investigator);
            }

        } catch (err) {

            console.error(
                "Load cases error:",
                err
            );

            setError(
                err?.message ||
                "Could not load cases."
            );

            setCases([]);

        } finally {

            setLoading(false);

        }
    }


    useEffect(() => {

        loadCases();

    }, []);


    // ======================================================
    // FILTERED CASES
    // ======================================================

    const filteredCases = useMemo(() => {

        const query =
            searchQuery.trim().toLowerCase();

        if (!query) {
            return cases;
        }

        return cases.filter((item) => {

            return [

                item.id,
                item.name,
                item.gender,
                item.last_seen_location,
                item.status,

            ]
                .filter(Boolean)
                .some(value =>
                    String(value)
                        .toLowerCase()
                        .includes(query)
                );

        });

    }, [
        cases,
        searchQuery,
    ]);


    // ======================================================
    // STATISTICS
    // ======================================================

    const totalCases =
        cases.length;

    const readyCases =
        cases.filter(
            item =>
                item.status === "ready"
        ).length;

    const casesWithoutReferences =
        cases.filter(
            item =>
                !item.reference_images ||
                item.reference_images.length === 0
        ).length;


    // ======================================================
    // FORM CHANGE
    // ======================================================

    function handleChange(event) {

        const {
            name,
            value,
        } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
        }));

    }

    function handleCreateReferenceFilesChange(event) {
        const files = Array.from(event.target.files || []);
        if (!files.length) return;

        setCreateReferenceFiles(previous => {
            const combined = [...previous, ...files].slice(0, 5);
            return combined;
        });
    }

    function removeCreateReferenceFile(indexToRemove) {
        setCreateReferenceFiles(previous =>
            previous.filter((_, idx) => idx !== indexToRemove)
        );
    }


    // ======================================================
    // CREATE CASE
    // ======================================================

    async function handleCreateCase(event) {

        event.preventDefault();

        setError("");

        if (!form.name.trim()) {

            setError(
                "Missing person name is required."
            );

            return;
        }


        if (
            form.age !== "" &&
            (
                Number(form.age) < 0 ||
                Number(form.age) > 150
            )
        ) {

            setError(
                "Please enter a valid age."
            );

            return;
        }


        try {

            setCreating(true);

            const payload = {

                name:
                    form.name.trim(),

                age:
                    form.age !== ""
                        ? Number(form.age)
                        : null,

                gender:
                    form.gender || null,

                last_seen_location:
                    form.last_seen_location.trim()
                    || null,

                last_seen_date:
                    form.last_seen_date
                    || null,

                description:
                    form.description.trim()
                    || null,

                created_by_user_id:
                    currentUser?.id || null,

                created_by_email:
                    currentUser?.email || null,

                created_by_name:
                    currentUser?.name || null,

            };


            const result =
                await createCase(payload);


            const newCase =
                result?.case;

            // Upload reference images if any were selected during case registration
            if (newCase?.id && createReferenceFiles.length > 0) {
                try {
                    await uploadReferenceImages(
                        newCase.id,
                        createReferenceFiles
                    );
                } catch (refUploadErr) {
                    console.warn("Reference photos upload notice:", refUploadErr);
                }
            }


            setForm({
                name: "",
                age: "",
                gender: "",
                last_seen_location: "",
                last_seen_date: "",
                description: "",
            });

            setCreateReferenceFiles([]);

            setShowCreateForm(false);

            await loadCases();


            if (newCase) {

                setSelectedCase(
                    newCase
                );

            }

        } catch (err) {

            console.error(
                "Create case error:",
                err
            );

            setError(
                err?.message ||
                "Could not create case."
            );

        } finally {

            setCreating(false);

        }

    }


    // ======================================================
    // REFERENCE FILE SELECTION
    // ======================================================

    function handleReferenceFiles(event) {

        setError("");

        const files =
            Array.from(
                event.target.files || []
            );


        if (!files.length) {

            setReferenceFiles([]);

            return;

        }


        if (files.length > 5) {

            setError(
                "You can select a maximum of 5 reference images."
            );

            event.target.value = "";

            setReferenceFiles([]);

            return;

        }


        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];


        const invalidFile =
            files.find(
                file =>
                    !allowedTypes.includes(
                        file.type
                    )
            );


        if (invalidFile) {

            setError(
                `Unsupported image: ${invalidFile.name}. ` +
                "Only JPG, PNG and WEBP are allowed."
            );

            event.target.value = "";

            setReferenceFiles([]);

            return;

        }


        setReferenceFiles(files);

    }


    // ======================================================
    // UPLOAD REFERENCES
    // ======================================================

    async function handleUploadReferences() {

        setError("");

        if (!selectedCase) {

            setError(
                "Please select a case first."
            );

            return;

        }


        if (!referenceFiles.length) {

            setError(
                "Please select reference images first."
            );

            return;

        }


        try {

            setUploading(true);

            const result =
                await uploadReferenceImages(
                    selectedCase.id,
                    referenceFiles
                );


            setReferenceFiles([]);

            await loadCases();


            setSelectedCase(previous => {

                if (!previous) {
                    return previous;
                }

                return {

                    ...previous,

                    status:
                        result?.status ||
                        "ready",

                    reference_images:
                        result?.reference_images ||
                        previous.reference_images ||
                        [],

                    reference_profile:
                        result?.reference_profile ||
                        previous.reference_profile ||
                        null,

                };

            });


        } catch (err) {

            console.error(
                "Reference upload error:",
                err
            );

            setError(
                err?.message ||
                "Reference image upload failed."
            );

        } finally {

            setUploading(false);

        }

    }


    // ======================================================
    // OPEN CASE
    // ======================================================

    function handleOpenCase(caseItem) {

        if (!caseItem) {
            return;
        }

        if (onOpenCase) {
            onOpenCase(caseItem.id);
        }

    }


    // ======================================================
    // REFERENCES
    // ======================================================

    function handleOpenReferences(caseItem) {

        setError("");

        setSelectedCase(caseItem);

        setReferenceFiles([]);

    }


    function closeReferencePanel() {

        setSelectedCase(null);

        setReferenceFiles([]);

        setError("");

    }


    // ======================================================
    // STATUS
    // ======================================================

    function getStatusLabel(status) {

        if (status === "ready") {
            return "READY";
        }

        if (status === "created") {
            return "CREATED";
        }

        return String(
            status || "UNKNOWN"
        ).toUpperCase();

    }


    // ======================================================
    // REFERENCE IMAGE URL
    // ======================================================

    function getReferenceImage(
        caseItem,
        imagePath
    ) {

        if (
            !caseItem ||
            !imagePath
        ) {
            return "";
        }


        const normalizedPath =
            String(imagePath)
                .replaceAll("\\", "/");


        const filename =
            normalizedPath
                .split("/")
                .pop();


        if (!filename) {
            return "";
        }


        return getReferenceImageUrl(
            caseItem.id,
            filename
        );

    }


    // ======================================================
    // FORMAT DATE
    // ======================================================

    function formatDate(date) {

        if (!date) {
            return "Not provided";
        }

        try {

            return new Date(date)
                .toLocaleDateString(
                    "en-IN",
                    {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    }
                );

        } catch {

            return date;

        }

    }


    // ======================================================
    // RENDER
    // ======================================================

    return (

        <div className="cases-page">

            {/* ==================================================
                PAGE HEADER
            ================================================== */}

            <div className="cases-header">

                <div>

                    <div className="page-label">
                        CASE MANAGEMENT
                    </div>

                    <h1>
                        Missing Person <em>Cases</em>
                    </h1>

                    <p>
                        Register, manage and investigate
                        missing-person cases.
                    </p>

                </div>


                <button
                    type="button"
                    className="new-case-button"
                    onClick={() => {

                        setSelectedCase(null);

                        setForm({
                            name: "",
                            age: "",
                            gender: "",
                            last_seen_location: "",
                            last_seen_date: "",
                            description: "",
                        });

                        setShowCreateForm(true);

                    }}
                >
                    <span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </span>
                    New Case
                </button>

            </div>


            {/* ==================================================
                ERROR
            ================================================== */}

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
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>

                </div>

            )}


            {/* ==================================================
                STATISTICS
            ================================================== */}

            <section className="cases-stats">

                <div className="cases-stat-card">

                    <div className="cases-stat-icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>
                    </div>

                    <div>

                        <span>
                            TOTAL CASES
                        </span>

                        <strong>
                            {totalCases}
                        </strong>

                    </div>

                </div>


                <div className="cases-stat-card">

                    <div className="cases-stat-icon ready">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    </div>

                    <div>

                        <span>
                            AI READY
                        </span>

                        <strong>
                            {readyCases}
                        </strong>

                    </div>

                </div>


                <div className="cases-stat-card">

                    <div className="cases-stat-icon warning">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    </div>

                    <div>

                        <span>
                            NEED REFERENCES
                        </span>

                        <strong>
                            {casesWithoutReferences}
                        </strong>

                    </div>

                </div>

            </section>


            {/* ==================================================
                CREATE FORM
            ================================================== */}

            {showCreateForm && (

                <section className="case-form-card">

                    <div className="case-form-heading">

                        <div>

                            <div className="card-label">
                                NEW INVESTIGATION
                            </div>

                            <h2>
                                Register Missing Person
                            </h2>

                            <p>
                                Add the person's basic information
                                to create an investigation case.
                            </p>

                        </div>


                        <button
                            type="button"
                            className="icon-button"
                            onClick={() => {

                                setShowCreateForm(false);

                                setError("");

                            }}
                        >
                            ×
                        </button>

                    </div>


                    <form
                        onSubmit={
                            handleCreateCase
                        }
                    >

                        <div className="form-grid">

                            <div className="form-field">

                                <label>
                                    Full Name *
                                </label>

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Rahul Sharma"
                                    autoComplete="off"
                                    required
                                />

                            </div>


                            <div className="form-field">

                                <label>
                                    Age
                                </label>

                                <input
                                    name="age"
                                    type="number"
                                    min="0"
                                    max="150"
                                    value={form.age}
                                    onChange={handleChange}
                                    placeholder="Age"
                                />

                            </div>


                            <div className="form-field">

                                <label>
                                    Gender
                                </label>

                                <select
                                    name="gender"
                                    value={form.gender}
                                    onChange={handleChange}
                                >

                                    <option value="">
                                        Select gender
                                    </option>

                                    <option value="Male">
                                        Male
                                    </option>

                                    <option value="Female">
                                        Female
                                    </option>

                                    <option value="Other">
                                        Other
                                    </option>

                                </select>

                            </div>


                            <div className="form-field">

                                <label>
                                    Last Seen Date
                                </label>

                                <input
                                    name="last_seen_date"
                                    type="date"
                                    value={
                                        form.last_seen_date
                                    }
                                    onChange={handleChange}
                                />

                            </div>


                            <div className="form-field full">

                                <label>
                                    Last Seen Location
                                </label>

                                <input
                                    name="last_seen_location"
                                    value={
                                        form.last_seen_location
                                    }
                                    onChange={handleChange}
                                    placeholder="City, area or landmark"
                                />

                            </div>


                            <div className="form-field full">

                                <label>
                                    Description
                                </label>

                                <textarea
                                    name="description"
                                    rows="4"
                                    value={
                                        form.description
                                    }
                                    onChange={handleChange}
                                    placeholder="Clothing, appearance, identifying marks or other useful information..."
                                />

                            </div>

                            <div className="form-field full" style={{ marginTop: "6px" }}>

                                <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span>Reference Photos (Upload 1 to 5 front-facing face photos)</span>
                                    <span style={{ fontSize: "11px", color: "#d4f772", fontWeight: "700" }}>
                                        {createReferenceFiles.length}/5 Selected
                                    </span>
                                </label>

                                <div style={{
                                    border: "1px dashed rgba(212, 247, 114, 0.4)",
                                    borderRadius: "10px",
                                    padding: "20px 16px",
                                    background: "rgba(11, 30, 20, 0.6)",
                                    textAlign: "center"
                                }}>
                                    <input
                                        id="create-case-ref-input"
                                        type="file"
                                        multiple
                                        accept=".jpg,.jpeg,.png,.webp"
                                        style={{ display: "none" }}
                                        onChange={handleCreateReferenceFilesChange}
                                        disabled={creating || createReferenceFiles.length >= 5}
                                    />

                                    <label
                                        htmlFor="create-case-ref-input"
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "8px",
                                            cursor: createReferenceFiles.length >= 5 ? "not-allowed" : "pointer",
                                            padding: "10px 20px",
                                            background: "rgba(212, 247, 114, 0.15)",
                                            color: "#d4f772",
                                            borderRadius: "8px",
                                            fontSize: "13px",
                                            fontWeight: "700",
                                            border: "1px solid rgba(212, 247, 114, 0.35)",
                                            transition: "all 0.2s ease"
                                        }}
                                    >
                                        📷 Choose Reference Photos
                                    </label>

                                    <p style={{ fontSize: "12px", color: "#a0b8a9", margin: "10px 0 0", lineHeight: "1.5" }}>
                                        Upload up to 5 clear photos. ArcFace AI extracts 512-dim facial landmarks & builds the biometric recognition centroid.
                                    </p>

                                    {createReferenceFiles.length > 0 && (
                                        <div style={{
                                            display: "flex",
                                            gap: "12px",
                                            marginTop: "16px",
                                            flexWrap: "wrap",
                                            justifyContent: "center"
                                        }}>
                                            {createReferenceFiles.map((file, idx) => (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        position: "relative",
                                                        width: "72px",
                                                        height: "72px",
                                                        borderRadius: "8px",
                                                        overflow: "hidden",
                                                        border: "2px solid #d4f772",
                                                        boxShadow: "0 4px 12px rgba(0,0,0,0.4)"
                                                    }}
                                                >
                                                    <img
                                                        src={URL.createObjectURL(file)}
                                                        alt={file.name}
                                                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeCreateReferenceFile(idx)}
                                                        title="Remove photo"
                                                        style={{
                                                            position: "absolute",
                                                            top: "3px",
                                                            right: "3px",
                                                            background: "rgba(0,0,0,0.75)",
                                                            color: "#f87171",
                                                            border: "none",
                                                            borderRadius: "50%",
                                                            width: "20px",
                                                            height: "20px",
                                                            fontSize: "11px",
                                                            cursor: "pointer",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            lineHeight: 1
                                                        }}
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                            </div>

                        </div>


                        <div className="form-actions">

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => {

                                    setShowCreateForm(false);

                                    setError("");

                                }}
                            >
                                Cancel
                            </button>


                            <button
                                type="submit"
                                className="primary-button"
                                disabled={creating}
                            >

                                {creating
                                    ? "Creating Case..."
                                    : "Create Case"}

                            </button>

                        </div>

                    </form>

                </section>

            )}


            {/* ==================================================
                CASE LIST HEADER
            ================================================== */}

            <section className="cases-section">

                {!isInvestigator && (
                    <div className="cases-privacy-banner" style={{
                        background: "rgba(212, 247, 114, 0.07)",
                        border: "1px solid rgba(212, 247, 114, 0.22)",
                        borderRadius: "10px",
                        padding: "12px 18px",
                        marginBottom: "20px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span style={{ fontSize: "20px" }}>🔒</span>
                            <div>
                                <div style={{ color: "#d4f772", fontWeight: "600", fontSize: "13px" }}>
                                    Public User Privacy Active
                                </div>
                                <div style={{ color: "#a0b8a9", fontSize: "12px", marginTop: "2px" }}>
                                    Public users can only view cases created by their own account. Investigator Clearance is required to inspect all cases across the system.
                                </div>
                            </div>
                        </div>
                        {onOpenKeyModal && (
                            <button
                                type="button"
                                className="enter-key-inline-btn"
                                onClick={onOpenKeyModal}
                                style={{
                                    background: "rgba(212, 247, 114, 0.15)",
                                    border: "1px solid #d4f772",
                                    color: "#d4f772",
                                    padding: "6px 14px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    cursor: "pointer",
                                }}
                            >
                                Enter Secret Key
                            </button>
                        )}
                    </div>
                )}

                <div className="cases-toolbar">

                    <div>

                        <div className="card-label">
                            {isInvestigator ? "INVESTIGATIONS (CLEARANCE ACTIVE)" : "MY SUBMISSIONS"}
                        </div>

                        <h2>
                            {isInvestigator ? "All Cases (Investigator Access)" : "My Reported Cases"}
                        </h2>

                    </div>


                    <div className="cases-toolbar-actions">

                        <div className="case-search">

                            <span>
                                ⌕
                            </span>

                            <input
                                value={searchQuery}
                                onChange={event =>
                                    setSearchQuery(
                                        event.target.value
                                    )
                                }
                                placeholder="Search cases..."
                            />

                        </div>


                        <button
                            type="button"
                            className="refresh-button"
                            onClick={loadCases}
                            disabled={loading}
                        >
                            ↻ Refresh
                        </button>

                    </div>

                </div>


                {/* ==================================================
                    LOADING
                ================================================== */}

                {loading && (

                    <div className="cases-loading">

                        <div className="loading-spinner" />

                        <strong>
                            Loading investigations
                        </strong>

                        <span>
                            Fetching case information...
                        </span>

                    </div>

                )}


                {/* ==================================================
                    EMPTY
                ================================================== */}

                {!loading &&
                    filteredCases.length === 0 && (

                        <div className="cases-empty">

                            <div className="cases-empty-icon">
                                ◉
                            </div>

                            <strong>
                                {searchQuery
                                    ? "No matching cases"
                                    : (isInvestigator ? "No investigations found" : "No cases submitted by your account")}
                            </strong>

                            <span>
                                {searchQuery
                                    ? "Try another name, case ID or location."
                                    : (isInvestigator
                                        ? "Create your first missing-person investigation."
                                        : "Public users only see cases created by their own account. Click below to register your first missing person.")}
                            </span>

                            {!searchQuery && (

                                <button
                                    type="button"
                                    className="primary-button"
                                    onClick={() =>
                                        setShowCreateForm(true)
                                    }
                                >
                                    + Create First Case
                                </button>

                            )}

                        </div>

                    )}


                {/* ==================================================
                    CASE CARDS
                ================================================== */}

                {!loading &&
                    filteredCases.length > 0 && (

                        <div className="cases-grid">

                            {filteredCases.map(
                                (caseItem) => {

                                    const referenceCount =
                                        caseItem
                                            .reference_images
                                            ?.length || 0;


                                    return (

                                        <article
                                            className="case-card"
                                            key={
                                                caseItem.id
                                            }
                                        >

                                            {/* TOP */}

                                            <div className="case-card-top">

                                                <div>

                                                    <span className="case-card-label">
                                                        CASE
                                                    </span>

                                                    <strong className="case-number">
                                                        #{caseItem.id}
                                                    </strong>

                                                </div>


                                                <span
                                                    className={
                                                        "case-status " +
                                                        (
                                                            caseItem.status ===
                                                                "ready"
                                                                ? "ready"
                                                                : "created"
                                                        )
                                                    }
                                                >

                                                    <span className="status-dot-small" />

                                                    {
                                                        getStatusLabel(
                                                            caseItem.status
                                                        )
                                                    }

                                                </span>

                                            </div>


                                            {/* PERSON */}

                                            <div className="case-person">

                                                <div className="case-avatar">

                                                    {caseItem.name
                                                        ?.charAt(0)
                                                        ?.toUpperCase() ||
                                                        "?"}

                                                </div>


                                                <div>

                                                    <h3>
                                                        {
                                                            caseItem.name
                                                        }
                                                    </h3>

                                                    <p>
                                                        {caseItem.age != null
                                                            ? `${caseItem.age} years`
                                                            : "Age not provided"}

                                                        {" · "}

                                                        {caseItem.gender ||
                                                            "Gender not provided"}
                                                    </p>

                                                    {caseItem.created_by_email && currentUser?.email && caseItem.created_by_email.toLowerCase() === currentUser.email.toLowerCase() ? (
                                                        <span style={{ display: "inline-block", marginTop: "4px", fontSize: "11px", color: "#d4f772", background: "rgba(212, 247, 114, 0.12)", border: "1px solid rgba(212, 247, 114, 0.25)", padding: "1px 7px", borderRadius: "10px" }}>
                                                            ✓ Created by you
                                                        </span>
                                                    ) : caseItem.created_by_name || caseItem.created_by_email ? (
                                                        <span style={{ display: "inline-block", marginTop: "4px", fontSize: "11px", color: "#a0b8a9", background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 255, 255, 0.1)", padding: "1px 7px", borderRadius: "10px" }}>
                                                            👤 Reported by: {caseItem.created_by_name || caseItem.created_by_email}
                                                        </span>
                                                    ) : null}

                                                </div>

                                            </div>


                                            {/* INFORMATION */}

                                            <div className="case-info-grid">

                                                <div>

                                                    <span>
                                                        LAST SEEN
                                                    </span>

                                                    <strong>
                                                        {
                                                            caseItem
                                                                .last_seen_location ||
                                                            "Not provided"
                                                        }
                                                    </strong>

                                                </div>


                                                <div>

                                                    <span>
                                                        DATE
                                                    </span>

                                                    <strong>
                                                        {formatDate(
                                                            caseItem
                                                                .last_seen_date
                                                        )}
                                                    </strong>

                                                </div>

                                            </div>


                                            {/* REFERENCES */}

                                            <div className="case-reference-status">

                                                <div className="reference-status-icon">
                                                    ◉
                                                </div>

                                                <div>

                                                    <strong>
                                                        {referenceCount}{" "}
                                                        reference{" "}
                                                        {referenceCount === 1
                                                            ? "image"
                                                            : "images"}
                                                    </strong>

                                                    <span>
                                                        {referenceCount > 0
                                                            ? "AI profile available"
                                                            : "Upload images to build AI profile"}
                                                    </span>

                                                </div>

                                            </div>


                                            {/* DESCRIPTION */}

                                            {caseItem.description && (

                                                <p className="case-description">

                                                    {caseItem.description}

                                                </p>

                                            )}


                                            {/* ACTIONS */}

                                            <div className="case-card-actions">

                                                <button
                                                    type="button"
                                                    className="case-primary-action"
                                                    onClick={() =>
                                                        handleOpenCase(
                                                            caseItem
                                                        )
                                                    }
                                                >
                                                    View Case
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: "6px" }}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                                </button>


                                                <button
                                                    type="button"
                                                    className="case-secondary-action"
                                                    onClick={() =>
                                                        handleOpenReferences(
                                                            caseItem
                                                        )
                                                    }
                                                >
                                                    References
                                                </button>

                                            </div>

                                        </article>

                                    );

                                }
                            )}

                        </div>

                    )}

            </section>


            {/* ==================================================
                REFERENCE MODAL
            ================================================== */}

            {selectedCase && (

                <div
                    className="reference-modal-overlay"
                    onMouseDown={event => {

                        if (
                            event.target ===
                            event.currentTarget
                        ) {
                            closeReferencePanel();
                        }

                    }}
                >

                    <section
                        className="reference-modal"
                        onMouseDown={event =>
                            event.stopPropagation()
                        }
                    >

                        <div className="reference-modal-header">

                            <div>

                                <div className="card-label">
                                    AI REFERENCE PROFILE
                                </div>

                                <h2>
                                    {selectedCase.name}
                                </h2>

                                <p>
                                    Case #{selectedCase.id}
                                    {" · "}
                                    {selectedCase.age != null
                                        ? `${selectedCase.age} years`
                                        : "Age not provided"}
                                </p>

                            </div>


                            <button
                                type="button"
                                className="modal-close-button"
                                onClick={
                                    closeReferencePanel
                                }
                            >
                                ×
                            </button>

                        </div>


                        {/* REFERENCES */}

                        <div className="reference-section">

                            <div className="reference-section-heading">

                                <div>

                                    <strong>
                                        Registered Images
                                    </strong>

                                    <span>
                                        Used by the AI matching
                                        system.
                                    </span>

                                </div>

                                <div className="reference-count">
                                    <strong>
                                        {
                                            selectedCase
                                                .reference_images
                                                ?.length || 0
                                        }
                                    </strong>

                                    <span>
                                        images
                                    </span>
                                </div>

                            </div>


                            {selectedCase.reference_images?.length > 0 ? (

                                <div className="reference-gallery">

                                    {selectedCase.reference_images.map(
                                        (
                                            imagePath,
                                            index
                                        ) => {

                                            const imageUrl =
                                                getReferenceImage(
                                                    selectedCase,
                                                    imagePath
                                                );


                                            return (

                                                <div
                                                    className="reference-item"
                                                    key={
                                                        `${imagePath}-${index}`
                                                    }
                                                >

                                                    <img
                                                        src={imageUrl}
                                                        alt={
                                                            `Reference ${index + 1}`
                                                        }
                                                        loading="lazy"
                                                        onError={event => {

                                                            event.currentTarget.style.display =
                                                                "none";

                                                        }}
                                                    />

                                                    <div className="reference-number">
                                                        {index + 1}
                                                    </div>

                                                </div>

                                            );

                                        }
                                    )}

                                </div>

                            ) : (

                                <div className="reference-empty">

                                    <div className="reference-empty-icon">
                                        ◉
                                    </div>

                                    <strong>
                                        No reference images yet
                                    </strong>

                                    <span>
                                        Add clear photos of the
                                        missing person to build
                                        the AI profile.
                                    </span>

                                </div>

                            )}

                        </div>


                        {/* UPLOAD */}

                        <div className="reference-upload">

                            <div className="reference-upload-heading">

                                <div>

                                    <strong>
                                        Add Reference Images
                                    </strong>

                                    <span>
                                        Select up to 5 clear
                                        photos.
                                    </span>

                                </div>

                            </div>


                            <label className="reference-file-drop">

                                <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    multiple
                                    onChange={
                                        handleReferenceFiles
                                    }
                                />

                                <div className="reference-upload-icon">
                                    ↑
                                </div>

                                <strong>
                                    Choose images
                                </strong>

                                <span>
                                    JPG, PNG or WEBP
                                </span>

                            </label>

                        </div>


                        {/* SELECTED */}

                        {referenceFiles.length > 0 && (

                            <div className="selected-files">

                                <strong>
                                    {referenceFiles.length}{" "}
                                    selected
                                </strong>


                                {referenceFiles.map(file => (

                                    <span
                                        key={
                                            `${file.name}-${file.size}`
                                        }
                                    >
                                        {file.name}
                                    </span>

                                ))}

                            </div>

                        )}


                        {/* ACTIONS */}

                        <div className="form-actions">

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={
                                    closeReferencePanel
                                }
                            >
                                Close
                            </button>


                            <button
                                type="button"
                                className="primary-button"
                                disabled={
                                    uploading ||
                                    referenceFiles.length === 0
                                }
                                onClick={
                                    handleUploadReferences
                                }
                            >

                                {uploading
                                    ? "Building AI Profile..."
                                    : "Upload & Build Profile"}

                            </button>

                        </div>


                        {selectedCase.reference_profile && (

                            <div className="profile-ready">

                                <span>
                                    ✓
                                </span>

                                <div>

                                    <strong>
                                        AI profile ready
                                    </strong>

                                    <small>
                                        This case is ready for
                                        CCTV face matching.
                                    </small>

                                </div>

                            </div>

                        )}

                    </section>

                </div>

            )}

        </div>

    );

}


export default Cases;