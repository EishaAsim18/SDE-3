import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API = `${BASE}/api/employees`;
const AUTH_API = `${BASE}/api/auth`;

function getToken() {
  return localStorage.getItem("token");
}

function authHeaders() {
  return { headers: { Authorization: `Bearer ${getToken()}` } };
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    try {
      const res = await axios.post(`${AUTH_API}/login`, { email, password });
      localStorage.setItem("token", res.data.token);
      onLogin();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        "Login failed. Is the server running?";
      setError(msg);
    }
  }

  return (
    <main className="login-page">
      <div className="login-box">
        <h4 className="text-center mb-1">Employee Management System</h4>
        <h5 className="mb-3">Login</h5>
        {error && <div className="alert alert-danger py-2">{error}</div>}

        <form onSubmit={handleLogin}>
          <label className="form-label">Email</label>
          <input
            className="form-control mb-3"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="form-label">Password</label>
          <input
            className="form-control mb-3"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className="btn btn-primary w-100">Login</button>
        </form>
      </div>
    </main>
  );
}

function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(API, authHeaders())
      .then((res) => setEmployees(res.data))
      .catch(() => setError("Could not load employees."))
      .finally(() => setLoading(false));
  }, []);

  async function removeEmployee(id) {
    if (!window.confirm("Delete this employee?")) return;

    try {
      await axios.delete(`${API}/${id}`, authHeaders());
      setEmployees(employees.filter((item) => item._id !== id));
    } catch {
      setError("Could not delete employee.");
    }
  }

  const departments = [...new Set(employees.map((item) => item.department))];

  const shownEmployees = employees.filter((item) => {
    const nameMatches = item.name.toLowerCase().includes(search.toLowerCase());
    const departmentMatches = !filter || item.department === filter;
    return nameMatches && departmentMatches;
  });

  return (
    <main className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2 className="mb-0">Dashboard</h2>
          <small className="text-secondary">Manage your employees</small>
        </div>
        <Link className="btn btn-success" to="/add">
          + Add Employee
        </Link>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-md-7">
          <input
            className="form-control"
            placeholder="Search employee by name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="col-md-5">
          <select
            className="form-select"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center py-5">Loading employees...</div>
      ) : shownEmployees.length === 0 ? (
        <div className="empty-state">No employees found.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Salary</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shownEmployees.map((employee) => (
                <tr key={employee._id}>
                  <td data-label="Name">{employee.name}</td>
                  <td data-label="Email">{employee.email}</td>
                  <td data-label="Department">{employee.department}</td>
                  <td data-label="Salary">{employee.salary}</td>
                  <td data-label="Actions">
                    <Link
                      className="btn btn-warning btn-sm me-2"
                      to={`/edit/${employee._id}`}
                    >
                      Edit
                    </Link>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => removeEmployee(employee._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [employee, setEmployee] = useState({
    name: "",
    email: "",
    department: "",
    salary: "",
  });
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    axios
      .get(`${API}/${id}`, authHeaders())
      .then((res) => setEmployee(res.data))
      .catch(() => setError("Could not load employee."))
      .finally(() => setLoading(false));
  }, [id]);

  function handleChange(event) {
    const { name, value } = event.target;
    setEmployee({ ...employee, [name]: value });
  }

  async function saveEmployee(event) {
    event.preventDefault();

    try {
      if (isEdit) {
        await axios.put(`${API}/${id}`, employee, authHeaders());
      } else {
        await axios.post(API, employee, authHeaders());
      }
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.errors?.[0]?.msg || "Could not save employee.");
    }
  }

  if (loading) {
    return <div className="text-center py-5">Loading employee...</div>;
  }

  const fields = [
    { name: "name", label: "Name", type: "text" },
    { name: "email", label: "Email", type: "email" },
    { name: "department", label: "Department", type: "text" },
    { name: "salary", label: "Salary", type: "number" },
  ];

  return (
    <main className="container py-4">
      <div className="form-box">
        <h3>{isEdit ? "Edit Employee" : "Add Employee"}</h3>
        <hr />
        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={saveEmployee}>
          {fields.map((field) => (
            <div key={field.name}>
              <label className="form-label">{field.label}</label>
              <input
                className="form-control mb-3"
                name={field.name}
                type={field.type}
                min={field.name === "salary" ? "0" : undefined}
                value={employee[field.name]}
                onChange={handleChange}
                required
              />
            </div>
          ))}

          <button className="btn btn-success me-2">
            {isEdit ? "Update Employee" : "Save Employee"}
          </button>
          <Link className="btn btn-outline-secondary" to="/">
            Cancel
          </Link>
        </form>
      </div>
    </main>
  );
}

function PrivateRoute({ loggedIn, children }) {
  if (!loggedIn) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("token");
    setLoggedIn(false);
    navigate("/login");
  }

  return (
    <>
      {loggedIn && (
        <nav className="navbar navbar-dark bg-dark">
          <div className="container d-flex justify-content-between">
            <Link className="navbar-brand fs-6" to="/">
              Employee Management System
            </Link>
            <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </nav>
      )}

      <Routes>
        <Route
          path="/login"
          element={
            loggedIn ? (
              <Navigate to="/" replace />
            ) : (
              <Login onLogin={() => setLoggedIn(true)} />
            )
          }
        />
        <Route
          path="/"
          element={
            <PrivateRoute loggedIn={loggedIn}>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/add"
          element={
            <PrivateRoute loggedIn={loggedIn}>
              <EmployeeForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/edit/:id"
          element={
            <PrivateRoute loggedIn={loggedIn}>
              <EmployeeForm />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to={loggedIn ? "/" : "/login"} replace />} />
      </Routes>
    </>
  );
}
