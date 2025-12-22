import React from "react";

export default function ClientPage() {
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    college: "",
    passedYear: "",
    skill: "",
    additionalSkill: "",
    domain: "",
    experience: "",
    rolePrediction: ""
  });

  const [resume, setResume] = React.useState(null);
  const [status, setStatus] = React.useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("Submitting...");

    const data = new FormData();
    Object.entries(form).forEach(([key, val]) => data.append(key, val ?? ""));
    if (resume) data.append("resume", resume);

    try {
      const res = await fetch("http://localhost:5000/api/applications", {
        method: "POST",
        body: data
      });
      if (!res.ok) {
        const txt = await res.text();
        setStatus("Error: " + txt);
      } else {
        setStatus("Submitted successfully!");
        // reset form
        setForm({
          name: "",
          email: "",
          phone: "",
          college: "",
          passedYear: "",
          skill: "",
          additionalSkill: "",
          domain: "",
          experience: "",
          rolePrediction: ""
        });
        setResume(null);
      }
    } catch (err) {
      console.error(err);
      setStatus("Network error — could not reach backend.");
    }
  }

  return (
    <div className="card">
      <h2>Upload Resume</h2>

      <form onSubmit={handleSubmit} className="form">
        <label>
          Name
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>

        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={handleChange} required />
        </label>

        <label>
          Phone
          <input name="phone" value={form.phone} onChange={handleChange} required />
        </label>

        <label>
          College
          <input name="college" value={form.college} onChange={handleChange} />
        </label>

        <label>
          Passed Year
          <input
            name="passedYear"
            type="number"
            min="1900"
            max="2100"
            value={form.passedYear}
            onChange={handleChange}
            placeholder="e.g. 2024"
          />
        </label>

        <label>
          Primary Skill
          <input name="skill" value={form.skill} onChange={handleChange} placeholder="e.g. React" />
        </label>

        <label>
          Additional Skill
          <input name="additionalSkill" value={form.additionalSkill} onChange={handleChange} placeholder="e.g. Node, SQL" />
        </label>

        <label>
          Domain
          <input name="domain" value={form.domain} onChange={handleChange} placeholder="e.g. Web, ML" />
        </label>

        <label>
          Experience (years)
          <input name="experience" value={form.experience} onChange={handleChange} placeholder="e.g. 0,1,2" />
        </label>

        <label>
          Predicted Role (optional)
          <input name="rolePrediction" value={form.rolePrediction} onChange={handleChange} placeholder="e.g. Frontend" />
        </label>
        
        <label>
          Upload Resume (PDF/DOC)
          <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResume(e.target.files[0])} />
        </label>

        <div className="form-actions">
          <button type="submit">Submit</button>
        </div>
      </form>

      <p className="status">{status}</p>
    </div>
  );
}
