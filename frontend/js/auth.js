const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const messageBox = document.getElementById("message");

// Display Message
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = type;
}

// Authentication Request
async function authenticate(endpoint, payload, form) {
    const button = form.querySelector("button[type='submit']");
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Please wait...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/auth/${endpoint}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.message || "Authentication failed",
                "error"
            );
            return;
        }

        if (!data.token || !data.user) {
            showMessage("Invalid server response", "error");
            return;
        }

        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem(
            "user",
            JSON.stringify(data.user)
        );

        showMessage(data.message, "success");

        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Authentication Error:", error);

        showMessage(
            "Unable to connect to the server. Please try again.",
            "error"
        );

    } finally {
        button.disabled = false;
        button.textContent = originalText;
    }
}

// Login Form
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document
            .getElementById("email")
            .value.trim();

        const password = document
            .getElementById("password")
            .value;

        await authenticate(
            "login",
            { email, password },
            loginForm
        );
    });
}

// Registration Form
if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document
            .getElementById("name")
            .value.trim();

        const email = document
            .getElementById("email")
            .value.trim();

        const password = document
            .getElementById("password")
            .value;

        const confirmPassword = document
            .getElementById("confirmPassword")
            .value;

        if (password.length < 8) {
            showMessage(
                "Password must contain at least 8 characters",
                "error"
            );
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match", "error");
            return;
        }

        await authenticate(
            "register",
            { name, email, password },
            registerForm
        );
    });
}