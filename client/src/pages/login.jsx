// import React, { useState, useEffect } from "react";
// import API from "../api";
// import { Link, useNavigate } from "react-router-dom";

// function Login() {
//   const [data, setData] = useState({ email: "", password: "" });
//   const [loading, setLoading] = useState(false);
//   const navigate = useNavigate();

//   // ✅ Reset fields when component loads
//   useEffect(() => {
//     setData({ email: "", password: "" });
//   }, []);

//   const handleChange = (e) => {
//     setData({ ...data, [e.target.name]: e.target.value });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     try {
//       const res = await API.post("/auth/login", data);
//       alert("✅ Login successful!");

//       // Store token if needed
//       localStorage.setItem("token", res.data.token);
//       localStorage.setItem("user", JSON.stringify(res.data.user));

//       // ✅ Clear form after login
//       setData({ email: "", password: "" });

//       // ✅ Redirect to dashboard or home
//       navigate("/");
//     } catch (err) {
//       console.error("Login error:", err.response?.data || err.message);
//       alert(`❌ Login Failed\n${err.response?.data?.message || "Server error"}`);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="form-container">
//       <form onSubmit={handleSubmit} className="form">
//         <h2>Login</h2>

//         <input
//           type="email"
//           name="email"
//           placeholder="Email"
//           onChange={handleChange}
//           value={data.email}
//           required
//           autoComplete="off"
//         />

//         <input
//           type="password"
//           name="password"
//           placeholder="Password"
//           onChange={handleChange}
//           value={data.password}
//           required
//           autoComplete="new-password"
//         />

//         <button type="submit" disabled={loading}>
//           {loading ? "Logging in..." : "Login"}
//         </button>

//         <p style={{ textAlign: "center", marginTop: "10px", fontSize: "14px" }}>
//           Don’t have an account?{" "}
//           <Link to="/register" style={{ color: "#3b82f6", textDecoration: "none" }}>
//             Register here
//           </Link>
//         </p>
//       </form>
//     </div>
//   );
// }

// export default Login;
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";
import CryptoJS from "crypto-js";

function Login() {
  const [data, setData] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setData({ username: "", password: "" });
    const inputs = document.querySelectorAll("input");
    inputs.forEach((input) => {
      input.value = "";
      input.setAttribute("autocomplete", "off");
    });
    // Disable browser autofill hacks
    const timer = setTimeout(() => {
      document.querySelectorAll("input").forEach((input) => (input.value = ""));
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = (e) => {
    setData({ ...data, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/auth/login", {
        username: data.username,
        password: data.password,
      });

      const { username, publicKey, encryptedPrivateKey } = res.data;
      if (!username || !publicKey || !encryptedPrivateKey)
        throw new Error("Missing required fields from backend");

      const bytes = CryptoJS.AES.decrypt(encryptedPrivateKey, data.password);
      const privateKey = bytes.toString(CryptoJS.enc.Utf8);
      if (!privateKey) {
        alert("❌ Wrong password!");
        setLoading(false);
        return;
      }

      const userData = { username, publicKey, privateKey };
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("token", "dummy-token");
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem(
        `keys_${username}`,
        JSON.stringify({ publicKey, privateKey })
      );

      setData({ username: "", password: "" });
      document.querySelectorAll("input").forEach((input) => (input.value = ""));
      navigate("/encrypted-chat", { replace: true });
    } catch (err) {
      alert("❌ Login Failed");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <form onSubmit={handleSubmit} className="form" autoComplete="off">
        <h2>Login</h2>
        <input
          key="username"
          type="text"
          name="username"
          placeholder="Username"
          onChange={handleChange}
          value={data.username}
          required
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
        />
        <input
          key="password"
          type="password"
          name="password"
          placeholder="Password"
          onChange={handleChange}
          value={data.password}
          required
          autoComplete="new-password"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
        />
        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
        <p
          style={{
            textAlign: "center",
            marginTop: "10px",
            fontSize: "14px",
          }}
        >
          Don't have an account?{" "}
          <Link
            to="/register"
            style={{ color: "#3b82f6", textDecoration: "none" }}
          >
            Register here
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
