
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "Verifying your account...";

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  try {
    // Sign in with Supabase
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    // Check admin role using secure database function
    const { data: roleData, error: roleError } =
      await supabaseClient.rpc("get_my_admin_role");

    if (roleError) throw roleError;

    if (!["owner", "admin"].includes(roleData)) {
      await supabaseClient.auth.signOut();
      throw new Error("You are not authorised to access the admin dashboard.");
    }

    loginMessage.textContent = "Login successful!";

    window.location.href = "index.html";

  } catch (error) {
    loginMessage.textContent = error.message || "Login failed.";
  }
});
