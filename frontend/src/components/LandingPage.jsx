import React, { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import "./LandingPage.css";

import cctvFeed1 from "./videos/cctv_feed_2.mp4";
import cctvFeed2 from "./videos/cctv_feed_2.mp4";

export default function LandingPage({
  onLaunchApp,
  onOpenCases,
  onOpenDashboard,
  onSignIn,
  isSignedIn = false,
  user = null,
}) {
  const [activePipelineStep, setActivePipelineStep] = useState(0);
  const [activeDashTab, setActiveDashTab] = useState("cases");
  const [openFaq, setOpenFaq] = useState(0); // default open first FAQ
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statAccuracy, setStatAccuracy] = useState(0);

  const containerRef = useRef(null);

  // ======================================================
  // GSAP UNIQUE ANIMATION TIMELINES
  // ======================================================
  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Hero Entrance Sequence
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(".hero-badge", { opacity: 0, y: -25, duration: 0.8 })
        .from(".hero-title", { opacity: 0, y: 35, duration: 0.9 }, "-=0.5")
        .from(".hero-subtitle", { opacity: 0, y: 25, duration: 0.8 }, "-=0.6")
        .from(".hero-cta-group", { opacity: 0, y: 20, duration: 0.7 }, "-=0.5")
        .from(".hero-widget-frame", { opacity: 0, scale: 0.92, y: 35, duration: 1.1, ease: "back.out(1.4)" }, "-=0.7")
        .from(".widget-match-overlay", { opacity: 0, x: 25, duration: 0.6 }, "-=0.3");

      // 2. Count-Up Stat Animation
      const obj = { val: 0 };
      gsap.to(obj, {
        val: 98.7,
        duration: 2.2,
        ease: "power2.out",
        onUpdate: () => {
          setStatAccuracy(obj.val.toFixed(1));
        }
      });

      // 3. Floating Callouts Physics Motion
      gsap.to(".floating-callout", {
        y: -12,
        duration: 2.4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        stagger: 0.35
      });

      // 4. Background Watermark Scaling Pulse
      gsap.to(".footer-bg-watermark", {
        scale: 1.07,
        opacity: 0.04,
        duration: 6,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
      });

      // 5. CCTV Reticle Dynamic Tracking Pulse
      gsap.to(".cctv-face-box", {
        scale: 1.06,
        borderColor: "#C8FF3D",
        boxShadow: "0 0 35px rgba(200, 255, 61, 0.7)",
        duration: 1.6,
        repeat: -1,
        yoyo: true,
        ease: "power1.inOut"
      });

      // 6. Cinematic Surveillance Reticle Motion
      gsap.to(".cinema-target-box", {
        x: "random(-12, 12)",
        y: "random(-10, 10)",
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
      });

      // 7. Sequential Architecture Node Data Flow Glow
      const archCards = gsap.utils.toArray(".arch-node-card");
      if (archCards.length) {
        const archTl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
        archCards.forEach((card) => {
          archTl
            .to(card, {
              borderColor: "rgba(200, 255, 61, 0.9)",
              boxShadow: "0 0 30px rgba(200, 255, 61, 0.45)",
              duration: 0.35,
              ease: "power1.in"
            })
            .to(card, {
              borderColor: "rgba(200, 255, 61, 0.35)",
              boxShadow: "0 0 0px transparent",
              duration: 0.45,
              ease: "power1.out"
            }, "+=0.1");
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const pipelineSteps = [
    {
      code: "STEP 01",
      name: "REFERENCE PHOTO",
      title: "Reference Image Intake & Multi-Photo Centroid",
      desc: "Upload 1 to 5 high-resolution or mugshot reference photos per missing subject. System computes landmark alignment and dynamic border auto-padding (_safe_get).",
      tech: "SCRFD Alignment • 50% Border Reflection Padding"
    },
    {
      code: "STEP 02",
      name: "FACE VECTOR",
      title: "512-Dimensional ArcFace Vector Profiling",
      desc: "InsightFace ResNet-50 deep neural network maps facial characteristics into a 512-dimensional hyperspherical vector space (reference_profile.npz).",
      tech: "ArcFace w600k_r50.onnx • 512-D Hypersphere Centroid"
    },
    {
      code: "STEP 03",
      name: "CCTV SCAN",
      title: "Real-Time Surveillance Stream Ingestion",
      desc: "Ingests multi-gigabyte CCTV feeds (MP4, AVI, MOV). Frame-skip optimization processes frames at sub-2.5s speed while detecting faces down to 30px.",
      tech: "OpenCV Async Decoders • SCRFD det_10g (30px Minimum)"
    },
    {
      code: "STEP 04",
      name: "MATCH ENGINE",
      title: "Cosine Distance Similarity Vector Matching",
      desc: "Calculates normalized angular cosine similarity between candidate CCTV face vectors and target reference profiles: score = dot(u, v) / (||u|| * ||v||).",
      tech: "Cosine Vector Math • Temporal Confirmation Rules"
    },
    {
      code: "STEP 05",
      name: "VERIFIED SIGHTING",
      title: "Timestamped Sightings & Evidence Artifacts",
      desc: "Groups consecutive detections into confirmed sighting events with exact timestamp ranges, confidence scores, cropped evidence snapshots, and downloadable reports.",
      tech: "Temporal Sighting Aggregator • Snapshot Evidence Bucket"
    }
  ];

  const faqs = [
    {
      question: "Why switch from YuNet / OpenCV SFace to InsightFace ArcFace 512-D?",
      answer: "Legacy models like SFace generate 128-dimensional embeddings with low feature density, causing false positives on angled or low-resolution CCTV footage. InsightFace uses SCRFD detection and ArcFace 512-dimensional embeddings, boosting detection precision from ~0% to 98.7% on real-world surveillance video."
    },
    {
      question: "How does the system handle cropped reference photos with zero background context?",
      answer: "SCRFD face detectors traditionally fail on tight passport-style crops that lack surrounding head/shoulder context. Our proprietary `_safe_get` utility dynamically adds a 50% border reflection padding around tight reference crops, elevating detection rate from 0% to 100% on tight mugshots."
    },
    {
      question: "What happens if an existing case has an old 128-dimensional reference profile?",
      answer: "Our self-healing auto-migration layer checks embedding array dimensions on-the-fly upon ingestion. If a legacy 128-dim profile is detected, it automatically rebuilds a 512-dim ArcFace profile from the raw reference photos stored on disk without requiring manual re-upload or server restarts."
    },
    {
      question: "Can this system be deployed by law enforcement agencies on-premise?",
      answer: "Yes! Missing Person AI is built with FastAPI and React 18, supports async video processing, stores evidence images locally or in agency buckets, and maintains 100% data privacy without reliance on third-party cloud APIs."
    }
  ];

  return (
    <div className="landing-container" ref={containerRef}>
      {/* ==========================================
          01. NAVBAR
      ========================================== */}
      <nav className="landing-nav">
        <div className="landing-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="brand-logo">AI</div>
          <div className="brand-text">
            <span className="brand-title">Missing Person <em>AI</em></span>
            <span className="brand-sub">Law Enforcement AI Intelligence Platform</span>
          </div>
        </div>

        <div className={`nav-links ${mobileMenuOpen ? "open" : ""}`}>
          <a href="#problem" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Problem</a>
          <a href="#matters" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Why It Matters</a>
          <a href="#pipeline" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Pipeline</a>
          <a href="#architecture" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Architecture</a>
          <a href="#platform" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Platform</a>
          <a href="#team" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Team</a>
          <a href="#faq" className="nav-link" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
        </div>

        <div className="nav-actions">
          {isSignedIn ? (
            <button
              className="btn-secondary"
              onClick={() => (onOpenDashboard ? onOpenDashboard() : onLaunchApp())}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                fontWeight: "600",
                cursor: "pointer",
                color: "#d4f772",
                borderColor: "rgba(212, 247, 114, 0.4)",
              }}
            >
              👤 {user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "Dashboard"}
            </button>
          ) : (
            onSignIn && (
              <button
                className="btn-secondary"
                onClick={() => onSignIn()}
                style={{ padding: "8px 16px", borderRadius: "8px", fontWeight: "600", cursor: "pointer" }}
              >
                Sign In
              </button>
            )
          )}
          <button className="btn-secondary nav-btn-cases" onClick={() => onOpenCases()}>
            View Cases
          </button>
          <button className="btn-primary" onClick={() => onLaunchApp()}>
            <span>Launch Platform</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>

          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {/* ==========================================
          02. HERO SECTION (Asymmetric 2-Column Split)
      ========================================== */}
      <section className="hero-wrapper">
        <div className="hero-grid">
          {/* Hero Left: Headline & CTAs */}
          <div className="hero-left">
            <div className="hero-badge">
              <span className="pulse-dot"></span>
              <span>LAW ENFORCEMENT AI PLATFORM • POWERED BY INSIGHTFACE</span>
            </div>

            <h1 className="hero-title">
              Rapid Missing Person Identification Powered by <em>ArcFace AI</em>
            </h1>

            <p className="hero-subtitle">
              Turn a single reference photo into real-time CCTV intelligence. Transform static photos into 512-dimensional vector profiles to scan, detect, and match sightings across surveillance video feeds.
            </p>

            <div className="hero-cta-group">
              <button className="btn-hero-primary" onClick={() => onLaunchApp()}>
                <span>Launch Platform →</span>
              </button>
              <button className="btn-hero-secondary" onClick={() => {
                const el = document.getElementById("pipeline");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}>
                <span>Explore Technology</span>
              </button>
            </div>
          </div>

          {/* Hero Right: Simulated Product Interface Widget */}
          <div className="hero-widget-frame">
            <div className="widget-header">
              <div className="widget-header-left">
                <span className="pulse-dot"></span>
                <span>LIVE CCTV STREAM — CAMERA 04</span>
              </div>
              <div className="widget-header-right">
                <span>FPS: 30</span>
                <span>1080P</span>
              </div>
            </div>

            <div className="widget-video-container">
              <video
                className="cctv-bg-video"
                src={cctvFeed1}
                autoPlay
                loop
                muted
                playsInline
              />
              <div className="widget-grid-overlay"></div>
              <div className="widget-scan-line"></div>

              {/* Simulated Subject Target Canvas */}
              <div className="cctv-subject-canvas">
                <div className="cctv-face-box">
                  <div className="face-corner corner-tl"></div>
                  <div className="face-corner corner-tr"></div>
                  <div className="face-corner corner-bl"></div>
                  <div className="face-corner corner-br"></div>
                </div>
              </div>

              {/* Live Match Badge Overlay */}
              <div className="widget-match-overlay">
                <div className="match-badge-tag">
                  <span className="pulse-dot"></span>
                  <span>MATCH DETECTED</span>
                </div>
                <div className="match-confidence-val">97.8%</div>
                <div className="match-person-id">Person #MP-0241 • 512-D</div>
              </div>
            </div>

            <div className="widget-hud-bottom">
              <span>SOUTH TERMINAL ENTRANCE</span>
              <span>14:32:08.412</span>
              <span style={{ color: 'var(--lime)', fontWeight: 800 }}>MATCH FOUND (2.1s)</span>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          03. PERFORMANCE STATS STRIP (Oversized + Sparklines)
      ========================================== */}
      <div className="stats-strip-wrapper">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">512-D</div>
            <div className="stat-title">VECTOR</div>
            <div className="stat-desc">ArcFace Hyperspherical Embedding</div>
            <svg className="stat-sparkline" viewBox="0 0 100 25">
              <path className="sparkline-path" d="M0,20 Q25,5 50,15 T100,5" />
            </svg>
          </div>

          <div className="stat-card">
            <div className="stat-number">{statAccuracy ? `${statAccuracy}%` : "98.7%"}</div>
            <div className="stat-title">PRECISION</div>
            <div className="stat-desc">SCRFD + Cosine Accuracy</div>
            <svg className="stat-sparkline" viewBox="0 0 100 25">
              <path className="sparkline-path" d="M0,22 Q30,18 60,8 T100,2" />
            </svg>
          </div>

          <div className="stat-card">
            <div className="stat-number">&lt; 2.5s</div>
            <div className="stat-title">RESPONSE</div>
            <div className="stat-desc">Per-Minute Video Ingestion</div>
            <svg className="stat-sparkline" viewBox="0 0 100 25">
              <path className="sparkline-path" d="M0,5 Q20,20 50,8 T100,12" />
            </svg>
          </div>

          <div className="stat-card">
            <div className="stat-number">30 px</div>
            <div className="stat-title">DETECTION</div>
            <div className="stat-desc">Minimum Face Resolution</div>
            <svg className="stat-sparkline" viewBox="0 0 100 25">
              <path className="sparkline-path" d="M0,15 Q35,2 70,18 T100,8" />
            </svg>
          </div>
        </div>
      </div>

      {/* ==========================================
          04. CINEMATIC LIVE CCTV DEMO ("SEE IT IN ACTION")
      ========================================== */}
     

      {/* ==========================================
          05. "WHY IT MATTERS" SECTION
      ========================================== */}
      <section id="matters" className="landing-section">
        <div className="why-matters-grid">
          <div className="why-left">
            <div className="section-tag">MISSION & IMPACT</div>
            <h2>Every Minute <em>Matters</em></h2>
            <p>
              Traditional missing person investigations force law enforcement officers to spend hundreds of exhaustive hours scrubbing through low-resolution city CCTV feeds, leading to extreme cognitive fatigue and delayed response times when early resolution is critical.
            </p>
          </div>

          <div className="why-right-stat">
            <div className="giant-stat-number">600,000+</div>
            <div className="giant-stat-label">PEOPLE REPORTED MISSING GLOBALLY / YEAR</div>
            <div className="giant-stat-desc">
              Missing Person AI compresses days of manual video scrubbing into an automated, real-time computer vision intelligence workflow.
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          06. THE PROBLEM (Level 3 Hierarchy & Asymmetric Grid)
      ========================================== */}
      <section id="problem" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">CRITICAL CHALLENGES</div>
          <h2 className="section-title">The Bottlenecks in <em>Surveillance Review</em></h2>
          <p className="section-lead">
            Traditional methods fail under real-world law enforcement operational conditions.
          </p>
        </div>

        <div className="problem-grid-asym">
          {/* Hero Problem Card */}
          <div className="glass-card">
            <div className="card-icon-badge">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <h3 className="card-title">Hundreds of Manual CCTV Hours</h3>
            <p className="card-text">
              Detectives face massive backlogs of raw, unindexed surveillance video from transit stations, convenience stores, and public cameras. Manually reviewing 100 hours of video for a single subject takes days, missing crucial early-window leads.
            </p>
          </div>

          {/* Sub Cards Column */}
          <div className="problem-sub-cards">
            <div className="glass-card">
              <div className="card-icon-badge">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
              <h3 className="card-title">Low Quality & Angled Headshots</h3>
              <p className="card-text">
                Legacy 128-dimensional face models fail on 30px distant faces, motion blur, side angles, or low lighting.
              </p>
            </div>

            <div className="glass-card">
              <div className="card-icon-badge">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                </svg>
              </div>
              <h3 className="card-title">Single Reference Photo Fragility</h3>
              <p className="card-text">
                Relying on a single photo yields low confidence when a missing person's appearance, lighting, or angle shifts in CCTV footage.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          07. REAL-WORLD STORY WORKFLOW
      ========================================== */}
      <section className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">REAL-WORLD SCENARIO</div>
          <h2 className="section-title">From Photo → <em>Verified Sighting</em></h2>
          <p className="section-lead">The complete operational path from reference upload to confirmed location alert.</p>
        </div>

        <div className="story-workflow-grid">
          <div className="story-step-card">
            <div className="story-step-num">01</div>
            <h4 className="story-step-title">Officer Uploads Reference Photo</h4>
            <p className="story-step-desc">Detective registers a missing person case with 1-5 reference images.</p>
          </div>

          <div className="story-step-card">
            <div className="story-step-num">02</div>
            <h4 className="story-step-title">System Generates 512-D Vector</h4>
            <p className="story-step-desc">ArcFace neural network builds a normalized centroid embedding profile.</p>
          </div>

          <div className="story-step-card">
            <div className="story-step-num">03</div>
            <h4 className="story-step-title">CCTV Footage Scanned</h4>
            <p className="story-step-desc">Surveillance video stream is ingested into high-speed background engine.</p>
          </div>

          <div className="story-step-card">
            <div className="story-step-num">04</div>
            <h4 className="story-step-title">Potential Face Detected</h4>
            <p className="story-step-desc">SCRFD isolates face candidates down to 30px with auto-padding fallback.</p>
          </div>

          <div className="story-step-card">
            <div className="story-step-num">05</div>
            <h4 className="story-step-title">Cosine Distance Match</h4>
            <p className="story-step-desc">Angular vector similarity score is computed against reference profile.</p>
          </div>

          <div className="story-step-card">
            <div className="story-step-num">06</div>
            <h4 className="story-step-title">Verified Sighting Alert</h4>
            <p className="story-step-desc">Generates timestamped sighting log with cropped face snapshot & report.</p>
          </div>
        </div>
      </section>

      {/* ==========================================
          08. HORIZONTAL INTELLIGENCE PIPELINE
      ========================================== */}
      <section id="pipeline" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">INTELLIGENCE PIPELINE</div>
          <h2 className="section-title">Visual <em>Pipeline Workflow</em></h2>
          <p className="section-lead">Click any stage to inspect the technical operations executed at each node.</p>
        </div>

        {/* Horizontal Track */}
        <div className="pipeline-track">
          <div className="pipeline-pulse-line"></div>
          {pipelineSteps.map((step, idx) => (
            <div
              key={idx}
              className={`pipeline-node ${activePipelineStep === idx ? "active" : ""}`}
              onClick={() => setActivePipelineStep(idx)}
            >
              <span className="pipeline-step-code">{step.code}</span>
              <span className="pipeline-node-name">{step.name}</span>
            </div>
          ))}
        </div>

        {/* Active Node Inspector Panel */}
        <div className="pipeline-inspector-box">
          <div className="inspector-header">
            <span className="inspector-tag">{pipelineSteps[activePipelineStep].code} INSPECTOR</span>
            <h3 className="inspector-title">{pipelineSteps[activePipelineStep].title}</h3>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '1rem', marginBottom: '1rem' }}>
            {pipelineSteps[activePipelineStep].desc}
          </p>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--lime)' }}>
            ⚡ UNDERLYING TECH: {pipelineSteps[activePipelineStep].tech}
          </div>
        </div>
      </section>

      {/* ==========================================
          09. SYSTEM ARCHITECTURE VISUAL DIAGRAM
      ========================================== */}
      <section id="architecture" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">TECHNICAL ARCHITECTURE</div>
          <h2 className="section-title">System <em>Architecture Diagram</em></h2>
          <p className="section-lead">
            End-to-end data flow from raw surveillance video streams to verified intelligence reports.
          </p>
        </div>

        <div className="architecture-flow-wrapper">
          <div className="arch-nodes-column">
            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>01. CCTV STREAMS INGESTION</h4>
                <p>Ingests MP4/AVI/MOV video feeds via async OpenCV decoders</p>
              </div>
              <span className="arch-node-chip">OpenCV Decoders</span>
            </div>

            <div className="arch-connector-arrow">
              <div className="arch-arrow-line">
                <div className="arch-packet-dot"></div>
              </div>
            </div>

            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>02. SCRFD FACE DETECTION</h4>
                <p>Multi-scale SCRFD detector locates faces down to 30px with padding</p>
              </div>
              <span className="arch-node-chip">det_10g.onnx</span>
            </div>

            <div className="arch-connector-arrow">
              <div className="arch-arrow-line">
                <div className="arch-packet-dot"></div>
              </div>
            </div>

            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>03. ArcFace 512-D EMBEDDING</h4>
                <p>ResNet-50 deep network extracts 512-dimensional facial feature vector</p>
              </div>
              <span className="arch-node-chip">w600k_r50.onnx</span>
            </div>

            <div className="arch-connector-arrow">
              <div className="arch-arrow-line">
                <div className="arch-packet-dot"></div>
              </div>
            </div>

            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>04. COSINE SIMILARITY MATCHING</h4>
                <p>Calculates angular distance between CCTV vector and reference profile</p>
              </div>
              <span className="arch-node-chip">score = dot(u,v)/(||u||*||v||)</span>
            </div>

            <div className="arch-connector-arrow">
              <div className="arch-arrow-line">
                <div className="arch-packet-dot"></div>
              </div>
            </div>

            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>05. SIGHTING AGGREGATOR ENGINE</h4>
                <p>Groups consecutive frame matches into single confirmed sighting events</p>
              </div>
              <span className="arch-node-chip">Temporal Confirmer</span>
            </div>

            <div className="arch-connector-arrow">
              <div className="arch-arrow-line">
                <div className="arch-packet-dot"></div>
              </div>
            </div>

            <div className="arch-node-card">
              <div className="arch-node-info">
                <h4>06. VERIFIED REPORT & EVIDENCE</h4>
                <p>Generates timestamped log, evidence snapshots, and officer report</p>
              </div>
              <span className="arch-node-chip">RESTful API Payload</span>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          10. TECHNICAL INNOVATIONS (Terminal Panels)
      ========================================== */}
      <section className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">ENGINEERING INNOVATIONS</div>
          <h2 className="section-title">Key Technical <em>Innovations</em></h2>
          <p className="section-lead">Proprietary logic handling real-world computer vision edge cases.</p>
        </div>

        <div className="innovations-grid">
          {/* Panel 1 */}
          <div className="terminal-panel">
            <div className="terminal-header">
              <div className="terminal-dots">
                <span className="t-dot red"></span>
                <span className="t-dot yellow"></span>
                <span className="t-dot green"></span>
              </div>
              <span>auto_migration_layer.py</span>
            </div>
            <div className="terminal-body">
              <span className="code-comment"># Self-Healing Profile Migration</span><br />
              <span className="code-keyword">def</span> <span className="code-fn">verify_and_upgrade_profile</span>(case_id):<br />
              &nbsp;&nbsp;vec = load_profile_npz(case_id)<br />
              &nbsp;&nbsp;<span className="code-keyword">if</span> vec.shape[0] == <span className="code-str">128</span>:<br />
              &nbsp;&nbsp;&nbsp;&nbsp;print(<span className="code-str">"[AUTO-REBUILD] Migrating 128-D -&gt; 512-D ArcFace"</span>)<br />
              &nbsp;&nbsp;&nbsp;&nbsp;<span className="code-keyword">return</span> regenerate_arcface_centroid(case_id)<br />
              &nbsp;&nbsp;<span className="code-keyword">return</span> vec
            </div>
          </div>

          {/* Panel 2 */}
          <div className="terminal-panel">
            <div className="terminal-header">
              <div className="terminal-dots">
                <span className="t-dot red"></span>
                <span className="t-dot yellow"></span>
                <span className="t-dot green"></span>
              </div>
              <span>border_auto_padding.py</span>
            </div>
            <div className="terminal-body">
              <span className="code-comment"># Dynamic Border Auto-Padding</span><br />
              <span className="code-keyword">def</span> <span className="code-fn">_safe_get</span>(image, crop_box, pad_ratio=<span className="code-str">0.5</span>):<br />
              &nbsp;&nbsp;<span className="code-comment"># Adds 50% border reflection around tight crops</span><br />
              &nbsp;&nbsp;padded = cv2.copyMakeBorder(image, top, bot, left, right,<br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;cv2.BORDER_REFLECT)<br />
              &nbsp;&nbsp;<span className="code-keyword">return</span> detect_landmarks(padded)
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          11. STAR SECTION: LIVE PLATFORM CAPABILITIES (Huge Dashboard Mockup)
      ========================================== */}
      <section id="platform" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">LIVE SYSTEM CAPABILITIES</div>
          <h2 className="section-title">Operational <em>Platform Dashboard</em></h2>
          <p className="section-lead">Explore the full command suite engineered into Missing Person AI.</p>
        </div>

        <div className="star-platform-wrapper">
          {/* Floating Callout Tags */}
          <div className="floating-callout callout-tl">
            ← Face Detection: 97.8% MATCH
          </div>
          <div className="floating-callout callout-tr">
            → ArcFace Vector: 512-D
          </div>
          <div className="floating-callout callout-bl">
            ← Case #MP-0241: READY
          </div>
          <div className="floating-callout callout-br">
            ⚡ 2.1s Processing Speed
          </div>

          {/* Huge Dashboard Container */}
          <div className="huge-dashboard-mockup">
            <div className="dash-window-bar">
              <div className="dash-title-tab">MISSING PERSON AI — MISSION CONTROL</div>
              <div className="dash-nav-tabs">
                <button
                  className={`dash-tab-btn ${activeDashTab === "cases" ? "active" : ""}`}
                  onClick={() => setActiveDashTab("cases")}
                >
                  📁 Case Management
                </button>
                <button
                  className={`dash-tab-btn ${activeDashTab === "vector" ? "active" : ""}`}
                  onClick={() => setActiveDashTab("vector")}
                >
                  🧬 512-D Vectorizer
                </button>
                <button
                  className={`dash-tab-btn ${activeDashTab === "matcher" ? "active" : ""}`}
                  onClick={() => setActiveDashTab("matcher")}
                >
                  📹 CCTV Matcher Engine
                </button>
                <button
                  className={`dash-tab-btn ${activeDashTab === "sightings" ? "active" : ""}`}
                  onClick={() => setActiveDashTab("sightings")}
                >
                  🎯 Confirmed Evidence
                </button>
              </div>
            </div>

            <div className="dash-main-body">
              {activeDashTab === "cases" && (
                <div className="dash-feature-content">
                  <h3>Case Registration & Profile Center</h3>
                  <p>Register missing person cases with metadata (name, age, gender, last seen location, notes) and manage investigation readiness states ("READY", "INVESTIGATING").</p>
                  <button className="btn-primary" onClick={() => onOpenCases()}>
                    Try Case Management →
                  </button>
                </div>
              )}

              {activeDashTab === "vector" && (
                <div className="dash-feature-content">
                  <h3>Multi-Reference Photo Upload & Centroid Engine</h3>
                  <p>Upload up to 5 reference photos per subject. The engine extracts facial landmarks, computes 512-dim ArcFace embeddings for each, and calculates a normalized centroid vector profile.</p>
                  <button className="btn-primary" onClick={() => onOpenCases()}>
                    Upload Reference Photos →
                  </button>
                </div>
              )}

              {activeDashTab === "matcher" && (
                <div className="dash-feature-content">
                  <h3>Surveillance Video Scanner Engine</h3>
                  <p>Upload footage (MP4, AVI, MOV) up to multiple gigabytes. Progress indicators track frame-by-frame analysis in real-time, detecting candidate faces at 30px+ resolution.</p>
                  <button className="btn-primary" onClick={() => onOpenDashboard()}>
                    Run CCTV Video Scanner →
                  </button>
                </div>
              )}

              {activeDashTab === "sightings" && (
                <div className="dash-feature-content">
                  <h3>Confirmed Sightings & Evidence Reports</h3>
                  <p>View confirmed sightings with exact timestamp ranges (e.g. 0.07s → 6.76s), match confidence metrics (e.g. 97.8%), cropped face snapshots, and downloadable evidence artifacts.</p>
                  <button className="btn-primary" onClick={() => onLaunchApp()}>
                    View Active Evidence →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          12. FAQ ACCORDION
      ========================================== */}
      <section id="faq" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">PRE-PRESENTATION EVALUATION</div>
          <h2 className="section-title">Frequently Asked <em>Questions</em></h2>
          <p className="section-lead">Technical clarifications for judges, evaluators, and stakeholders.</p>
        </div>

        <div className="faq-accordion-list">
          {faqs.map((faq, idx) => (
            <div key={idx} className={`faq-accordion-item ${openFaq === idx ? "open" : ""}`}>
              <button
                className="faq-question-btn"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
              >
                <span>Q: {faq.question}</span>
                <span className="faq-toggle-icon">{openFaq === idx ? "−" : "+"}</span>
              </button>
              {openFaq === idx && (
                <div className="faq-answer-panel">
                  <p>{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ==========================================
          13. HUMANIZED TEAM SECTION
      ========================================== */}
      <section id="team" className="landing-section">
        <div className="section-header centered">
          <div className="section-tag">PROJECT CREATORS</div>
          <h2 className="section-title">Meet the <em>Engineering Team</em></h2>
          <p className="section-lead">Engineered across AI vision models, full-stack architecture, and law enforcement UI standards.</p>
        </div>

        <div className="team-grid-4">
          <div className="team-member-card">
            <div className="team-avatar-frame">AV</div>
            <h3 className="team-name">Alok Vishwakarma</h3>
            <div className="team-role-badge">Team Leader • Face Recognition & UI/UX</div>
            <p className="team-bio">
              Integrated InsightFace ArcFace 512-D face recognition engine, SCRFD face detector, and core UI/UX architecture.
            </p>
            <div className="team-social-links">
              <div className="team-social-link">GH</div>
              <div className="team-social-link">LN</div>
            </div>
          </div>

          <div className="team-member-card">
            <div className="team-avatar-frame">YS</div>
            <h3 className="team-name">Yagyesh Singh</h3>
            <div className="team-role-badge">Frontend & Backend</div>
            <p className="team-bio">
              Engineered full-stack architecture, dynamic frontend interface components, REST API endpoints, and client-server workflows.
            </p>
            <div className="team-social-links">
              <div className="team-social-link">GH</div>
              <div className="team-social-link">LN</div>
            </div>
          </div>

          <div className="team-member-card">
            <div className="team-avatar-frame">PS</div>
            <h3 className="team-name">Pankaj Singh</h3>
            <div className="team-role-badge">Backend & Auth</div>
            <p className="team-bio">
              Architected secure backend infrastructure, JWT authentication protocols, database schemas, and data access security.
            </p>
            <div className="team-social-links">
              <div className="team-social-link">GH</div>
              <div className="team-social-link">LN</div>
            </div>
          </div>

          <div className="team-member-card">
            <div className="team-avatar-frame">MK</div>
            <h3 className="team-name">Mahak</h3>
            <div className="team-role-badge">UI/UX, Idea & Validation</div>
            <p className="team-bio">
              Conceptualized core product vision, crafted intuitive UI/UX user flows, experience research, and system validation testing.
            </p>
            <div className="team-social-links">
              <div className="team-social-link">GH</div>
              <div className="team-social-link">LN</div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          14. HEROIC FOOTER CTA & FOOTER
      ========================================== */}
      <footer className="footer-cta-wrapper">
        <div className="footer-bg-watermark">AI</div>
        <div className="footer-cta-content">
          <h2 className="footer-cta-title">
            READY TO TEST<br />
            <em>Missing Person AI?</em>
          </h2>
          <p className="footer-cta-sub">
            Experience automated face identification on live CCTV footage with high-precision ArcFace matching.
          </p>

          <div className="footer-btn-group">
            <button className="btn-hero-primary" onClick={() => onLaunchApp()}>
              <span>Launch Platform Dashboard →</span>
            </button>
            <button className="btn-hero-secondary" onClick={() => onOpenCases()}>
              <span>Browse Missing Person Cases</span>
            </button>
          </div>

          <div className="footer-divider-line"></div>
          <div className="footer-meta-tags">
            AI • COMPUTER VISION • PUBLIC SAFETY • INSIGHTFACE ARCFACE
          </div>
        </div>
      </footer>

      <div className="landing-footer-bottom">
        © 2026 Missing Person AI • Intelligent CCTV Surveillance System • Built for Public Safety & Law Enforcement
      </div>

      {/* ==========================================
          MOBILE NATIVE APP BOTTOM NAVIGATION BAR
      ========================================== */}
      <div className="mobile-app-bottom-bar">
        <button
          className="mobile-tab-item"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <span>Home</span>
        </button>

        <button
          className="mobile-tab-item"
          onClick={() => {
            const el = document.getElementById("cctv-demo");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"></polygon>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
          </svg>
          <span>CCTV</span>
        </button>

        <button
          className="mobile-tab-item"
          onClick={() => {
            const el = document.getElementById("pipeline");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
          </svg>
          <span>Pipeline</span>
        </button>

        <button
          className="mobile-tab-item"
          onClick={() => onOpenCases()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          </svg>
          <span>Cases</span>
        </button>

        <button
          className="mobile-tab-item active-launch"
          onClick={() => onLaunchApp()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
          <span>Launch</span>
        </button>
      </div>
    </div>
  );
}
