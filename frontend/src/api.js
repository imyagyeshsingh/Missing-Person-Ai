const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";


// ========================================================
// AUTH & RBAC TOKEN GETTERS
// ========================================================

let authTokenGetter = null;
let userRoleGetter = null;
let investigatorKeyGetter = null;
let currentUserGetter = null;

export function setAuthTokenGetter(fn) {
  authTokenGetter = fn;
}

export function setUserRoleGetter(fn) {
  userRoleGetter = fn;
}

export function setInvestigatorKeyGetter(fn) {
  investigatorKeyGetter = fn;
}

export function setCurrentUserGetter(fn) {
  currentUserGetter = fn;
}

export async function verifyInvestigatorKey(key) {
  const response = await fetch(`${API_BASE_URL}/auth/verify-investigator-key`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ key }),
  });

  if (!response.ok) {
    let errorMsg = "Invalid Investigator Secret Key";
    try {
      const data = await response.json();
      errorMsg = data.detail || errorMsg;
    } catch {}
    throw new Error(errorMsg);
  }

  return response.json();
}

async function getAuthToken() {
  if (authTokenGetter && typeof authTokenGetter === "function") {
    try {
      const token = await authTokenGetter();
      if (token) return token;
    } catch (e) {
      console.warn("Could not retrieve token via authTokenGetter:", e);
    }
  }

  if (typeof window !== "undefined" && window.Clerk?.session) {
    try {
      return await window.Clerk.session.getToken();
    } catch (e) {
      console.warn("Could not retrieve Clerk session token:", e);
    }
  }
  return null;
}

async function request(url, options = {}) {
  const token = await getAuthToken();
  const role = userRoleGetter && typeof userRoleGetter === "function" ? userRoleGetter() : null;
  const investigatorKey = investigatorKeyGetter && typeof investigatorKeyGetter === "function" ? investigatorKeyGetter() : null;
  const user = currentUserGetter && typeof currentUserGetter === "function" ? currentUserGetter() : null;

  const headers = new Headers(options.headers || {});

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (investigatorKey) {
    headers.set("X-Investigator-Key", investigatorKey);
  }

  if (role) {
    headers.set("X-User-Role", role);
  }

  if (user) {
    if (user.id && !headers.has("X-User-Id")) {
      headers.set("X-User-Id", user.id);
    }
    if (user.email && !headers.has("X-User-Email")) {
      headers.set("X-User-Email", user.email);
    }
    if (user.name && !headers.has("X-User-Name")) {
      headers.set("X-User-Name", user.name);
    }
  }

  const response = await fetch(
    `${API_BASE_URL}${url}`,
    {
      ...options,
      headers,
    }
  );


  if (!response.ok) {

    let message =
      `Request failed: ${response.status}`;


    try {

      const data =
        await response.json();

      message =
        data.detail ||
        message;

    } catch {
      // Ignore JSON parsing errors
    }


    throw new Error(
      message
    );

  }


  return response;

}


// ========================================================
// GET ALL CASES
// ========================================================

export async function getCases() {

  const response =
    await request(
      "/cases"
    );


  return response.json();

}


// ========================================================
// GET SINGLE CASE
// ========================================================

export async function getCase(
  caseId
) {

  const response =
    await request(
      `/cases/${caseId}`
    );


  return response.json();

}


// ========================================================
// CREATE CASE
// ========================================================

export async function createCase(
  caseData
) {

  const response =
    await request(
      "/cases",
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body:
          JSON.stringify(
            caseData
          ),
      }
    );


  return response.json();

}


// ========================================================
// UPLOAD REFERENCE IMAGES
// ========================================================

export async function uploadReferenceImages(
  caseId,
  files
) {

  const formData =
    new FormData();


  for (
    const file
    of files
  ) {

    formData.append(
      "files",
      file
    );

  }


  const response =
    await request(
      `/cases/${caseId}/references`,
      {
        method: "POST",

        body: formData,
      }
    );


  return response.json();

}


// ========================================================
// REFERENCE IMAGE URL
// ========================================================

export function getReferenceImageUrl(
  caseId,
  filename
) {

  return (
    `${API_BASE_URL}` +
    `/cases/${caseId}` +
    `/references/${encodeURIComponent(filename)}`
  );

}


// ========================================================
// GET ALL CCTV ANALYSES
// ========================================================

export async function getCaseAnalyses(
  caseId
) {

  const response =
    await request(
      `/cases/${caseId}/analyses`
    );


  return response.json();

}


// ========================================================
// GET SINGLE ANALYSIS
// ========================================================

export async function getAnalysis(
  caseId,
  analysisId
) {

  const response =
    await request(
      `/cases/${caseId}/analyses/${analysisId}`
    );


  return response.json();

}


// ========================================================
// GET CONFIRMED SIGHTINGS
// ========================================================

export async function getSightings(
  caseId,
  analysisId
) {

  const response =
    await request(
      `/cases/${caseId}/analyses/${analysisId}/sightings`
    );


  return response.json();

}


// ========================================================
// GET POTENTIAL MATCHES
// ========================================================

export async function getMatches(
  caseId,
  analysisId
) {

  const response =
    await request(
      `/cases/${caseId}/analyses/${analysisId}/matches`
    );


  return response.json();

}


// ========================================================
// UPLOAD CCTV VIDEO
// ========================================================

export async function uploadCCTV(
  caseId,
  file
) {

  const formData =
    new FormData();


  formData.append(
    "file",
    file
  );


  const response =
    await request(
      `/cases/${caseId}/videos`,
      {
        method: "POST",

        body: formData,
      }
    );


  return response.json();

}


// ========================================================
// EVIDENCE IMAGE URL
// ========================================================

export function getEvidenceImageUrl(
  caseId,
  analysisId,
  filename
) {

  return (
    `${API_BASE_URL}` +
    `/cases/${caseId}` +
    `/analyses/${analysisId}` +
    `/evidence/${encodeURIComponent(filename)}`
  );

}


// ========================================================
// GET INVESTIGATION INTELLIGENCE REPORT (RBAC PROTECTED)
// ========================================================

export async function getCaseReport(caseId) {
  const response = await request(`/cases/${caseId}/report`);
  return response.json();
}


// ========================================================
// EXPORT API BASE URL
// ========================================================

export {
  API_BASE_URL,
};