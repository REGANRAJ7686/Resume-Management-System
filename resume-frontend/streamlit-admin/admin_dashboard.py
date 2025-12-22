import streamlit as st
import pandas as pd
import requests
import matplotlib.pyplot as plt
import traceback

# ---------- CONFIG ----------
BACKEND_URL = "http://localhost:5000/api/applications"
USE_MOCK_IF_FAIL = True   # set False once backend is confirmed working
TIMEOUT_SECONDS = 5
# ----------------------------

st.set_page_config(page_title="Admin Dashboard", layout="wide")
st.title("📊 Resume Management System - Admin Dashboard (Debug Mode)")

st.markdown(
    "This page will show detailed errors if the backend is unreachable. "
    "If your backend is not running, enable the mock fallback or start the server."
)

# ---------- mock data (used only if backend unreachable and USE_MOCK_IF_FAIL=True) ----------
MOCK_DATA = [
    {
        "id": 1,
        "name": "Alice Kumar",
        "email": "alice@example.com",
        "phone": "9990011223",
        "college": "ABC College",
        "passedYear": "2024",
        "skill": "React",
        "additionalSkill": "Node",
        "domain": "Web",
        "experience": "1",
        "rolePrediction": "Fron tend",
        "resumeUrl": ""
    },
    {
        "id": 2,
        "name": "Bob Sharma",
        "email": "bob@example.com",
        "phone": "8881122334",
        "college": "XYZ Institute",
        "passedYear": "2023",
        "skill": "Python",
        "additionalSkill": "ML",
        "domain": "Data",
        "experience": "2",
        "rolePrediction": "Data Scientist",
        "resumeUrl": ""
    }
]
# -----------------------------------------------------------------------------------------

@st.cache_data
def load_data():
    """Attempt to fetch data from backend. Return DataFrame and (err_text or None)."""
    try:
        resp = requests.get(BACKEND_URL, timeout=TIMEOUT_SECONDS)
        resp.raise_for_status()
        payload = resp.json()
        # Normalize response types
        if isinstance(payload, list):
            return pd.DataFrame(payload), None
        if isinstance(payload, dict):
            return pd.DataFrame([payload]), None
        # unexpected format
        return pd.DataFrame(), f"Unexpected JSON format (type: {type(payload)})"
    except Exception as e:
        # capture stack trace for display
        tb = traceback.format_exc()
        return pd.DataFrame(), f"{repr(e)}\n\nFull traceback:\n{tb}"

# --- Load and show any connection error ---
data, err = load_data()

if err:
    st.error("Error while fetching data from backend (detailed below).")
    st.code(err)
    if USE_MOCK_IF_FAIL:
        st.warning("Using mock data because backend fetch failed (USE_MOCK_IF_FAIL=True).")
        data = pd.DataFrame(MOCK_DATA)

# Normalize fields and avoid KeyErrors
if data is None or data.empty:
    st.info("No application records available.")
else:
    for col in ["experience", "rolePrediction", "passedYear", "resumeUrl"]:
        if col in data.columns:
            data[col] = data[col].fillna("").astype(str)
    if "name" not in data.columns:
        data["name"] = ""
    if "email" not in data.columns:
        data["email"] = ""

# Top metric
st.metric("Total Applications (fetched)", len(data))

st.markdown("---")

# Table with friendly resume links
st.subheader("📄 Application Table")
if data.empty:
    st.write("No records to display.")
else:
    display_df = data.copy()
    if "resumeUrl" in display_df.columns:
        def mk_link(url):
            if url and str(url).strip():
                return f"[View]({url})"
            return ""
        display_df["Resume"] = display_df["resumeUrl"].apply(lambda u: mk_link(u))
    else:
        display_df["Resume"] = ""

    # desired column order
    desired = ["name", "email", "phone", "college", "passedYear", "skill", "domain", "experience", "rolePrediction", "Resume"]
    cols = [c for c in desired if c in display_df.columns] + [c for c in display_df.columns if c not in desired]
    # human-friendly header rename
    rename_map = {
        "name": "Name",
        "email": "Email",
        "phone": "Phone",
        "college": "College",
        "passedYear": "Passed Year",
        "skill": "Skill",
        "domain": "Domain",
        "experience": "Experience",
        "rolePrediction": "Predicted Role"
    }
    st.dataframe(display_df[cols].rename(columns=rename_map), use_container_width=True)

st.markdown("---")

# Charts (if enough data)
if not data.empty and "rolePrediction" in data.columns and (data["rolePrediction"] != "").any():
    st.subheader("📌 Predicted Role Distribution")
    role_counts = data["rolePrediction"].replace("", "Unknown").value_counts()
    fig, ax = plt.subplots()
    ax.pie(role_counts.values, labels=role_counts.index, autopct="%1.1f%%", startangle=90)
    ax.axis("equal")
    st.pyplot(fig)
else:
    st.info("No role prediction data available for charts.")

if not data.empty and "experience" in data.columns and (data["experience"] != "").any():
    st.subheader("⚡ Experience Level Distribution")
    exp_counts = data["experience"].replace("", "0").value_counts().sort_index()
    fig2, ax2 = plt.subplots()
    ax2.pie(exp_counts.values, labels=exp_counts.index, autopct="%1.1f%%", startangle=90)
    ax2.axis("equal")
    st.pyplot(fig2)
else:
    st.info("No experience data available for charts.")

# ---------- Helpful hints for the user ----------
st.markdown("---")
st.markdown("#### Debugging tips")
st.markdown(f"""
- Ensure your backend server is running and listening at the URL shown in the `BACKEND_URL` variable:
  ```text
  BACKEND_URL = {BACKEND_URL}
""")