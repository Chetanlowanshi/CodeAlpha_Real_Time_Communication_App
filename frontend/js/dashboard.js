const token = sessionStorage.getItem("token");

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    window.location.replace("login.html");
}

async function loadProfile() {
    if (!token) {
        logout();
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/auth/profile`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (response.status === 401) {
            logout();
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load profile");
        }

        const data = await response.json();

        if (!data.success || !data.user) {
            throw new Error("Invalid profile response");
        }

        const user = data.user;

        document.getElementById("userName").textContent =
            user.name;

        document.getElementById("welcomeName").textContent =
            user.name.split(" ")[0];

        document.getElementById("userAvatar").textContent =
            user.name.charAt(0).toUpperCase();

        sessionStorage.setItem(
            "user",
            JSON.stringify(user)
        );

    } catch (error) {
        console.error("Profile Error:", error.message);
        alert("Unable to load profile. Please try again.");
    }
}

document.getElementById("logoutBtn")
    .addEventListener("click", logout);

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

if (window.lucide) {
    lucide.createIcons();
}

loadProfile();
// Create and join meeting
async function handleMeeting(endpoint, body, button) {
    if (!token) {
        logout();
        return;
    }

    button.disabled = true;

    try {
        const response = await fetch(
            `${API_BASE_URL}/meetings/${endpoint}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(body)
            }
        );

        if (response.status === 401) {
            logout();
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Meeting request failed");
        }

        window.location.href =
            `meeting.html?code=${encodeURIComponent(data.meeting.meetingCode)}`;

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
    }
}

// Start new meeting
document.getElementById("newMeetingBtn")
    .addEventListener("click", function () {
        handleMeeting("create", {}, this);
    });

// Join existing meeting
document.getElementById("joinMeetingForm")
    .addEventListener("submit", function (event) {
        event.preventDefault();

        const meetingCode = document
            .getElementById("meetingCode")
            .value.trim().toUpperCase();

        if (!/^[A-F0-9]{12}$/.test(meetingCode)) {
            alert("Please enter a valid meeting code");
            return;
        }

        const button = this.querySelector("button");

        handleMeeting("join", { meetingCode }, button);
    });