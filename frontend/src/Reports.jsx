import React, { useEffect, useState } from "react";
import { getCases, getCaseReport, getReferenceImageUrl } from "./api";
import "./index.css";

export default function Reports({ onOpenCase, onOpenCCTV }) {
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState("");

  // Load cases list
  useEffect(() => {
    async function fetchCases() {
      try {
        setLoading(true);
        setError("");
        const res = await getCases();
        const list = res?.cases || [];
        setCases(list);
        if (list.length > 0) {
          setSelectedCaseId(list[0].id);
        }
      } catch (err) {
        console.error("Failed to load cases for reports:", err);
        setError(err.message || "Could not load cases.");
      } finally {
        setLoading(false);
      }
    }
    fetchCases();
  }, []);

  // Load report when selectedCaseId changes
  useEffect(() => {
    if (!selectedCaseId) return;

    async function fetchReport() {
      try {
        setReportLoading(true);
        setError("");
        const data = await getCaseReport(selectedCaseId);
        setReport(data);
      } catch (err) {
        console.error("Failed to load case report:", err);
        setError(err.message || "Failed to generate case report.");
        setReport(null);
      } finally {
        setReportLoading(false);
      }
    }
    fetchReport();
  }, [selectedCaseId]);

  return (
    <div className="cases-page" style={{ paddingBottom: "60px" }}>
      {/* Header */}
      <div className="cases-header" style={{ marginBottom: "24px" }}>
        <div>
          <div className="page-label" style={{ color: "#d4f772", letterSpacing: "1px" }}>
            CONFIDENTIAL INTELLIGENCE
          </div>
          <h1>
            Forensic <em>Reports</em>
          </h1>
          <p>
            Official AI CCTV biometric analysis and investigative intelligence dossiers.
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {report && (
            <button
              type="button"
              className="new-case-button"
              style={{ background: "rgba(212, 247, 114, 0.15)", border: "1px solid rgba(212, 247, 114, 0.4)", color: "#d4f772" }}
              onClick={() => window.print()}
            >
              <span>🖨️</span> Print / Export PDF
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="error-box" style={{ marginBottom: "20px" }}>
          <strong>Error: </strong>
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>✕</button>
        </div>
      )}

      {/* Case Selector Tabs */}
      <div style={{
        display: "flex",
        gap: "10px",
        overflowX: "auto",
        paddingBottom: "12px",
        marginBottom: "24px",
        borderBottom: "1px solid rgba(212, 247, 114, 0.15)"
      }}>
        {cases.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCaseId(c.id)}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              background: selectedCaseId === c.id ? "#d4f772" : "#173d2a",
              color: selectedCaseId === c.id ? "#0b1e14" : "#a0b8a9",
              border: `1px solid ${selectedCaseId === c.id ? "#d4f772" : "rgba(212, 247, 114, 0.2)"}`,
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              transition: "all 0.2s ease"
            }}
          >
            <span>Case #{c.id}</span>
            <span style={{ opacity: selectedCaseId === c.id ? 0.8 : 0.6 }}>({c.name})</span>
          </button>
        ))}
      </div>

      {/* Report Content */}
      {reportLoading ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "#a0b8a9" }}>
          <div style={{ fontSize: "28px", marginBottom: "12px" }}>⏳</div>
          <p>Compiling forensic investigation report...</p>
        </div>
      ) : report ? (
        <div style={{
          background: "#173d2a",
          border: "1px solid rgba(212, 247, 114, 0.3)",
          borderRadius: "14px",
          padding: "32px",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.4)",
          color: "#ffffff"
        }}>
          {/* Official Document Banner */}
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: "20px",
            borderBottom: "1px dashed rgba(212, 247, 114, 0.3)",
            marginBottom: "28px",
            flexWrap: "wrap",
            gap: "12px"
          }}>
            <div>
              <div style={{
                background: "rgba(212, 247, 114, 0.15)",
                border: "1px solid rgba(212, 247, 114, 0.4)",
                color: "#d4f772",
                display: "inline-block",
                padding: "4px 10px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: "800",
                letterSpacing: "1px",
                marginBottom: "8px"
              }}>
                {report.classification}
              </div>
              <h2 style={{ fontSize: "22px", margin: 0, fontFamily: "Lora, serif" }}>
                Investigation Dossier: {report.case.name}
              </h2>
            </div>

            <div style={{ textAlign: "right", fontSize: "12px", color: "#a0b8a9" }}>
              <div><strong>Report ID:</strong> <span style={{ color: "#d4f772" }}>{report.report_id}</span></div>
              <div><strong>Generated:</strong> {new Date(report.generated_at).toLocaleString("en-IN")}</div>
              <div><strong>Investigator:</strong> {report.officer}</div>
            </div>
          </div>

          {/* Key Intelligence Metrics */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginBottom: "32px"
          }}>
            <div style={{ background: "#0b1e14", padding: "18px", borderRadius: "10px", border: "1px solid rgba(212, 247, 114, 0.2)" }}>
              <div style={{ color: "#a0b8a9", fontSize: "12px", textTransform: "uppercase", marginBottom: "6px" }}>CCTV Feeds Analyzed</div>
              <div style={{ fontSize: "24px", fontWeight: "800", color: "#d4f772" }}>
                {report.intelligence_metrics.total_cctv_feeds_analyzed}
              </div>
            </div>

            <div style={{ background: "#0b1e14", padding: "18px", borderRadius: "10px", border: "1px solid rgba(212, 247, 114, 0.2)" }}>
              <div style={{ color: "#a0b8a9", fontSize: "12px", textTransform: "uppercase", marginBottom: "6px" }}>Confirmed Sightings</div>
              <div style={{ fontSize: "24px", fontWeight: "800", color: report.intelligence_metrics.total_confirmed_sightings > 0 ? "#86efac" : "#a0b8a9" }}>
                {report.intelligence_metrics.total_confirmed_sightings}
              </div>
            </div>

            <div style={{ background: "#0b1e14", padding: "18px", borderRadius: "10px", border: "1px solid rgba(212, 247, 114, 0.2)" }}>
              <div style={{ color: "#a0b8a9", fontSize: "12px", textTransform: "uppercase", marginBottom: "6px" }}>Potential Matches</div>
              <div style={{ fontSize: "24px", fontWeight: "800", color: "#d4f772" }}>
                {report.intelligence_metrics.total_potential_face_matches}
              </div>
            </div>

            <div style={{ background: "#0b1e14", padding: "18px", borderRadius: "10px", border: "1px solid rgba(212, 247, 114, 0.2)" }}>
              <div style={{ color: "#a0b8a9", fontSize: "12px", textTransform: "uppercase", marginBottom: "6px" }}>Highest Confidence</div>
              <div style={{ fontSize: "24px", fontWeight: "800", color: "#d4f772" }}>
                {report.intelligence_metrics.highest_similarity_confidence > 0
                  ? `${(report.intelligence_metrics.highest_similarity_confidence * 100).toFixed(1)}%`
                  : "N/A"}
              </div>
            </div>
          </div>

          {/* Missing Person Profile */}
          <div style={{ marginBottom: "32px" }}>
            <h3 style={{ fontSize: "16px", color: "#d4f772", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
              👤 Subject Bio & Disappearance Data
            </h3>
            <div style={{
              background: "#0b1e14",
              padding: "20px",
              borderRadius: "10px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px",
              fontSize: "14px"
            }}>
              <div><strong style={{ color: "#a0b8a9" }}>Full Name:</strong> <span>{report.case.name}</span></div>
              <div><strong style={{ color: "#a0b8a9" }}>Age:</strong> <span>{report.case.age ? `${report.case.age} years` : "Unknown"}</span></div>
              <div><strong style={{ color: "#a0b8a9" }}>Gender:</strong> <span>{report.case.gender || "Unspecified"}</span></div>
              <div><strong style={{ color: "#a0b8a9" }}>Last Seen Location:</strong> <span>{report.case.last_seen_location || "Unknown"}</span></div>
              <div><strong style={{ color: "#a0b8a9" }}>Last Seen Date:</strong> <span>{report.case.last_seen_date || "Unknown"}</span></div>
              <div><strong style={{ color: "#a0b8a9" }}>Reference Photos:</strong> <span>{report.case.reference_images_count} uploaded</span></div>
              <div style={{ gridColumn: "1 / -1" }}>
                <strong style={{ color: "#a0b8a9" }}>Physical Details / Description:</strong>
                <p style={{ margin: "6px 0 0", color: "#e2e8f0" }}>{report.case.description || "No specific physical description provided."}</p>
              </div>
            </div>
          </div>

          {/* CCTV Surveillance Analyses Performed */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "16px", color: "#d4f772", textTransform: "uppercase", letterSpacing: "1px", margin: 0 }}>
                📹 CCTV Video Analysis Logs
              </h3>
              {onOpenCCTV && (
                <button
                  type="button"
                  onClick={() => onOpenCCTV(report.case.id)}
                  style={{
                    background: "transparent",
                    border: "1px solid rgba(212, 247, 114, 0.4)",
                    color: "#d4f772",
                    padding: "6px 14px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Open Live CCTV Matcher →
                </button>
              )}
            </div>

            {report.cctv_analyses.length === 0 ? (
              <div style={{ background: "#0b1e14", padding: "24px", borderRadius: "10px", textAlign: "center", color: "#a0b8a9" }}>
                No CCTV videos have been uploaded or analyzed for this case yet. Upload surveillance footage in the <strong>CCTV Analysis</strong> tab.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {report.cctv_analyses.map((a, idx) => (
                  <div
                    key={a.analysis_id}
                    style={{
                      background: "#0b1e14",
                      padding: "16px 20px",
                      borderRadius: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      border: "1px solid rgba(212, 247, 114, 0.15)",
                      flexWrap: "wrap",
                      gap: "10px"
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: "700", color: "#ffffff" }}>
                        Feed #{idx + 1} — Video ID: {a.video_id}
                      </div>
                      <div style={{ fontSize: "12px", color: "#a0b8a9", marginTop: "2px" }}>
                        Analysis ID: <code>{a.analysis_id}</code> • Analyzed: {a.created_at ? new Date(a.created_at).toLocaleDateString("en-IN") : "Recent"}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "11px", color: "#a0b8a9" }}>Sightings</div>
                        <div style={{ fontWeight: "800", color: a.confirmed_sightings > 0 ? "#86efac" : "#ffffff" }}>
                          {a.confirmed_sightings} confirmed
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "11px", color: "#a0b8a9" }}>Peak Similarity</div>
                        <div style={{ fontWeight: "800", color: "#d4f772" }}>
                          {a.best_similarity ? `${(a.best_similarity * 100).toFixed(1)}%` : "0%"}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "#a0b8a9" }}>
          Select a case above to view its forensic report.
        </div>
      )}
    </div>
  );
}

