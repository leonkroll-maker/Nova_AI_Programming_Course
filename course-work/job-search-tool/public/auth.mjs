export async function getCurrentUser() {
  const res = await fetch("/api/auth/me");
  if (!res.ok) return null;
  return res.json();
}

export async function register(email, password) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Registration failed");
  return data;
}

export async function login(email, password) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  return data;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" });
}

// Resolves once a logged-in user is available, showing/hiding the login
// overlay as needed. Returns the user object.
export function requireAuth() {
  const overlay = document.getElementById("auth-overlay");
  const form = document.getElementById("auth-form");
  const title = document.getElementById("auth-title");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const errorEl = document.getElementById("auth-error");
  const submitBtn = document.getElementById("auth-submit");
  const toggleBtn = document.getElementById("auth-toggle");
  const userEmailEl = document.getElementById("user-email");
  const logoutBtn = document.getElementById("logout-btn");

  let mode = "login";

  function setMode(next) {
    mode = next;
    title.textContent = mode === "login" ? "Log in" : "Register";
    submitBtn.textContent = mode === "login" ? "Log in" : "Register";
    toggleBtn.textContent = mode === "login" ? "Need an account? Register" : "Already have an account? Log in";
    passwordInput.autocomplete = mode === "login" ? "current-password" : "new-password";
    errorEl.hidden = true;
  }
  setMode("login");

  toggleBtn.addEventListener("click", () => setMode(mode === "login" ? "register" : "login"));

  return new Promise((resolve) => {
    async function showLoggedIn(user) {
      overlay.hidden = true;
      userEmailEl.textContent = user.email;
      logoutBtn.hidden = false;
      resolve(user);
    }

    logoutBtn.addEventListener("click", async () => {
      await logout();
      window.location.reload();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      submitBtn.disabled = true;
      try {
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const user = mode === "login" ? await login(email, password) : await register(email, password);
        await showLoggedIn(user);
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    });

    getCurrentUser().then((user) => {
      if (user) {
        showLoggedIn(user);
      } else {
        overlay.hidden = false;
      }
    });
  });
}
