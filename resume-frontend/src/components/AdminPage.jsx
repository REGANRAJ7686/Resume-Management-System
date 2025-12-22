import React from "react";

export default function AdminPage() {
  const [applications, setApplications] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [loginEmail, setLoginEmail] = React.useState("");
  const [loginPass, setLoginPass] = React.useState("");
  const [adminLoggedIn, setAdminLoggedIn] = React.useState(() => !!localStorage.getItem("adminLoggedIn"));
  const [loginError, setLoginError] = React.useState("");
  const [selectedApp, setSelectedApp] = React.useState(null); // application being reviewed
  const API_BASE = "http://localhost:5000";

  // fetch apps
  async function fetchApps() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/applications`);
      const data = await res.json();
      setApplications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("fetchApps error", err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }

  // Load apps when admin logs in (or on refresh)
  React.useEffect(() => {
    if (adminLoggedIn) fetchApps();
  }, [adminLoggedIn]);

  // login handler (calls backend)
  async function handleLogin(e) {
    e && e.preventDefault();
    setLoginError("");
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass })
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setLoginError(j.message || "Invalid credentials");
        return;
      }
      const j = await res.json();
      if (j.ok) {
        localStorage.setItem("adminLoggedIn", "true"); // simple flag
        setAdminLoggedIn(true);
        setLoginEmail("");
        setLoginPass("");
        setLoginError("");
      } else {
        setLoginError("Invalid credentials");
      }
    } catch (err) {
      console.error("login error", err);
      setLoginError("Could not contact server");
    }
  }

  // logout
  function handleLogout() {
    localStorage.removeItem("adminLoggedIn");
    setAdminLoggedIn(false);
    setApplications([]);
    setSelectedApp(null);
  }

  // toggle selected state for an application (calls backend)
  async function toggleSelected(app) {
    try {
      const newSelected = Number(app.selected) === 1 ? 0 : 1;

      const res = await fetch(`${API_BASE}/api/applications/${app.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected: newSelected })
      });

      if (!res.ok) {
        // fallback to optimistic UI update
        setApplications(prev => prev.map(p => (p.id === app.id ? { ...p, selected: newSelected } : p)));
      } else {
        const j = await res.json().catch(() => null);
        if (j && j.ok) {
          await fetchApps();
          if (selectedApp && selectedApp.id === app.id) {
            setSelectedApp(prev => ({ ...prev, selected: newSelected }));
          }
        } else {
          await fetchApps();
        }
      }
    } catch (err) {
      console.error("toggleSelected error", err);
      // fallback
      setApplications(prev => prev.map(p => (p.id === app.id ? { ...p, selected: Number(!p.selected) } : p)));
    }
  }

  // open review panel
  function openReview(app) {
    setSelectedApp(app);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // close review panel
  function closeReview() {
    setSelectedApp(null);
  }

  // Count helpers
  const totalCount = applications.length;
  const selectedCount = applications.filter(x => Number(x.selected) === 1).length;
  const notSelectedCount = totalCount - selectedCount;

  // simple UI for login page
  if (!adminLoggedIn) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: "40px auto" }}>
        <h2>Admin Login</h2>
        <form onSubmit={handleLogin} className="form">
          <div className="field full">
            <label>Email</label>
            <input value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} type="email" required />
          </div>

          <div className="field full">
            <label>Password</label>
            <input value={loginPass} onChange={(e) => setLoginPass(e.target.value)} type="password" required />
          </div>

          <div className="field full" style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="submit">Sign in</button>
            <button type="button" className="secondary" onClick={() => { setLoginEmail("123"); setLoginPass("123@"); }}>Fill test creds</button>
            {loginError && <div style={{ color: "#b00020" }}>{loginError}</div>}
          </div>
        </form>

        <div style={{ marginTop: 8, fontSize: 13, color: "#666" }}>
          Note: Admin login calls <code>/api/admin/login</code>. Use credentials configured on backend.
        </div>
      </div>
    );
  }

  // Admin view
  return (
    <div className="card admin" style={{ position: "relative" }}>
      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <h2>Admin — Applications</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ color: "#444", marginRight: 8 }}>Signed in</div>
          <button onClick={handleLogout} className="secondary">Logout</button>
        </div>
      </div>

     

      <p>Total Applications: {totalCount}</p>

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start", marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 420 }}>
          <table className="apps-table" role="table" aria-label="Applications table">
            <thead>
              <tr>
                <th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>College</th><th>Passed Year</th><th>Skill</th><th>Domain</th><th>Score</th><th>Selected</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="11">Loading...</td></tr>}
              {!loading && applications.length === 0 && (
                <tr><td colSpan="11">No applications found.</td></tr>
              )}

              {applications.map((a, i) => (
                <tr key={a.id || i}>
                  <td>{i + 1}</td>
                  <td>{a.name}</td>
                  <td>{a.email}</td>
                  <td>{a.phone}</td>
                  <td>{a.college}</td>
                  <td>{a.passedYear}</td>
                  <td>{a.skill}</td>
                  <td>{a.domain}</td>
                  <td>{a.score ?? "—"}</td>
                  <td>{Number(a.selected) === 1 ? "Yes" : "No"}</td>
                  <td style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => openReview(a)}>Review</button>
                    <button onClick={() => toggleSelected(a)} className="secondary">
                      {Number(a.selected) === 1 ? "Unselect" : "Select"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Removed old inline quick card — replaced by fixed .summary-card */}
      </div>

      {/* Review panel */}
      {selectedApp && (
        <div className="card" style={{ marginTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
            <div>
              <h3 style={{ margin: 0 }}>Review — {selectedApp.name}</h3>
              <div style={{ color: "#666", marginTop: 6 }}>Email: {selectedApp.email} • Phone: {selectedApp.phone}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => toggleSelected(selectedApp)} className="secondary">
                {Number(selectedApp.selected) === 1 ? "Unselect" : "Select"}
              </button>
              <button onClick={closeReview}>Close</button>
            </div>
          </div>

          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <strong>College:</strong> {selectedApp.college || "—"}<br />
              <strong>Passed Year:</strong> {selectedApp.passedYear || "—"}<br />
              <strong>Skill:</strong> {selectedApp.skill || "—"}<br />
              <strong>Additional Skill:</strong> {selectedApp.additionalSkill || "—"}<br />
              <strong>Domain:</strong> {selectedApp.domain || "—"}<br />
              <strong>Experience:</strong> {selectedApp.experience || "—"} years<br />
              <strong>Predicted role:</strong> {selectedApp.rolePrediction || "—"}<br />
              <strong>Score:</strong> {selectedApp.score ?? "—"}<br />
            </div>

            <div>
              <strong>Resume</strong><br />
              {selectedApp.resumeUrl ? (
                <div style={{ marginTop: 8 }}>
                  <a href={selectedApp.resumeUrl} target="_blank" rel="noreferrer">Open Resume</a>
                </div>
              ) : (
                <div style={{ color: "#666", marginTop: 8 }}>No resume uploaded</div>
              )}

              <div style={{ marginTop: 14 }}>
                <label style={{ fontWeight: 600 }}>Admin Notes</label>
                <textarea
                  placeholder="Write short review notes (client-side)."
                  rows={6}
                  style={{ width: "100%", marginTop: 6, padding: 8, borderRadius: 8, border: "1px solid #e6eef8" }}
                  value={selectedApp.adminNotes || ""}
                  onChange={(e) => {
                    const text = e.target.value;
                    // update local copy only (persisting notes would require backend)
                    setSelectedApp(prev => ({ ...prev, adminNotes: text }));
                    setApplications(prev => prev.map(p => (p.id === selectedApp.id ? { ...p, adminNotes: text } : p)));
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
