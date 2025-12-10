import React from "react";

export default function AdminPage() {
  const [applications, setApplications] = React.useState([]);

  async function fetchApps() {
    try {
      const res = await fetch("http://localhost:5000/api/applications");
      const data = await res.json();
      setApplications(data);
    } catch (err) {
      console.error(err);
    }
  }

  React.useEffect(() => {
    fetchApps();
  }, []);

  return (
    <div className="card admin">
      <h2>Admin — Applications</h2>

      <p>Total Applications: {applications.length}</p>

      <table className="apps-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>College</th>
            <th>Passed Year</th>
            <th>Skill</th>
            <th>Domain</th>
            <th>Resume</th>
          </tr>
        </thead>

        <tbody>
          {applications.length === 0 && (
            <tr>
              <td colSpan="9" style={{ textAlign: "center", padding: "10px" }}>
                No applications received yet.
              </td>
            </tr>
          )}

          {applications.map((a, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{a.name}</td>
              <td>{a.email}</td>
              <td>{a.phone}</td>
              <td>{a.college}</td>
              <td>{a.passedYear}</td>
              <td>{a.skill}</td>
              <td>{a.domain}</td>
              <td>
                {a.resumeUrl ? (
                  <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer">
                    View
                  </a>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


