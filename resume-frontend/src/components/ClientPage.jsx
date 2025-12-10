import React from "react";

export default function ClientPage() {
  const [form, setForm] = React.useState({
    Name: "",
    email: "",
    phone: "",
    college: "",
    skill: "",
    additionalSkill: "",
    domain: "",
  });

  const [resume, setResume] = React.useState(null);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const data = new FormData();
    Object.keys(form).forEach((key) => data.append(key, form[key]));
    data.append("resume", resume);

    await fetch("http://localhost:5000/api/applications", {
      method: "POST",
      body: data,
    });

    alert("Form submitted!");
  }

  return (
    <div className="card">
      <h2>Upload Resume</h2>

      <form onSubmit={handleSubmit} className="form">
        <label>
          Name
          <input name="name" value={form.name} onChange={handleChange} />
        </label>

        <label>
          Email
          <input name="email" value={form.email} onChange={handleChange} />
        </label>

        <label>
          Phone
          <input name="phone" value={form.phone} onChange={handleChange} />
        </label>

        <label>
          College
          <input name="college" value={form.college} onChange={handleChange} />
        </label>

        <label>
          passed year
          <input name="passed year" value={form.skill} onChange={handleChange} />
        </label>

        <label>
          Skill
          <input name="skill" value={form.skill} onChange={handleChange} />
        </label>

        <label>
          Domain
          <input name="domain" value={form.domain} onChange={handleChange} />
        </label>

        <label>
          Upload Resume
          <input type="file" onChange={(e) => setResume(e.target.files[0])} />
        </label>

        <button type="submit">Submit</button>
      </form>
    </div>
  );
}
