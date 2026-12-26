const token = sessionStorage.getItem("token");

const meetingCode = new URLSearchParams(
    window.location.search
).get("code");

let socket;
let localStream;
let webRTCManager;

async function initializeMeeting() {
    if (!token) {
        window.location.replace("login.html");
        return;
    }

    if (!meetingCode) {
        window.location.replace("dashboard.html");
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/meetings/${encodeURIComponent(meetingCode)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success ||
            data.meeting.status !== "active") {
            throw new Error("Meeting unavailable or access denied");
        }

        document.getElementById("meetingCode").textContent =
            meetingCode;

        // Access camera and microphone
        localStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        });

        document.getElementById("localVideo").srcObject =
            localStream;

        // Connect Socket.io
        socket = io(SOCKET_URL, {
            auth: { token },
            autoConnect: false
        });

        webRTCManager = new WebRTCManager(socket, localStream);

        // Initialize whiteboard
        initializeWhiteboard(socket);
        initializeFileSharing(socket);

        socket.on("connect", () => {
            socket.emit("join-room", meetingCode);
        });

        socket.on("room-participants", async (participants) => {
            for (const participant of participants) {
                if (participant.socketId !== socket.id) {
                    await webRTCManager.connectToPeer(
                        participant.socketId
                    );
                }
            }
        });

        socket.on("meeting-error", ({ message }) => {
            alert(message);
            leaveMeeting();
        });

        socket.on("connect_error", (error) => {
            console.error("Socket connection error:", error.message);
        });

        socket.on("disconnect", () => {
            webRTCManager.closeAll();
        });

        socket.connect();

    } catch (error) {
        alert(error.message);
        leaveMeeting();
    }
}

// Microphone control
document.getElementById("micBtn")
    .addEventListener("click", function () {
        const track = localStream?.getAudioTracks()[0];

        if (!track) return;

        track.enabled = !track.enabled;

        this.classList.toggle("off", !track.enabled);

        this.querySelector("span").textContent =
            track.enabled ? "Microphone" : "Unmute";
    });

// Camera control
document.getElementById("cameraBtn")
    .addEventListener("click", function () {
        const track = localStream?.getVideoTracks()[0];

        if (!track) return;

        track.enabled = !track.enabled;

        this.classList.toggle("off", !track.enabled);

        this.querySelector("span").textContent =
            track.enabled ? "Camera" : "Start Camera";
    });

// Copy meeting code
document.getElementById("copyCodeBtn")
    .addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(meetingCode);
            alert("Meeting code copied!");
        } catch (error) {
            alert("Unable to copy meeting code");
        }
    });

// Leave meeting
function leaveMeeting() {
    webRTCManager?.closeAll();

    localStream?.getTracks().forEach((track) => {
        track.stop();
    });

    socket?.disconnect();

    window.location.replace("dashboard.html");
}

document.getElementById("leaveMeetingBtn")
    .addEventListener("click", leaveMeeting);

if (window.lucide) {
    lucide.createIcons();
}

initializeMeeting();

// Screen Sharing
let screenStream = null;

async function startScreenSharing() {
    if (!webRTCManager || !localStream) return;

    try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false
        });

        const screenTrack = screenStream.getVideoTracks()[0];

        await webRTCManager.replaceVideoTrack(screenTrack);

        document.getElementById("localVideo").srcObject =
            screenStream;

        const button = document.getElementById("screenShareBtn");

        button.classList.add("active");
        button.querySelector("span").textContent = "Stop Sharing";

        screenTrack.onended = stopScreenSharing;

    } catch (error) {
        console.error("Screen sharing error:", error.message);
        await stopScreenSharing();
    }
}

async function stopScreenSharing() {
    const cameraTrack = localStream?.getVideoTracks()[0];

    if (cameraTrack && webRTCManager) {
        await webRTCManager.replaceVideoTrack(cameraTrack);
    }

    if (screenStream) {
        screenStream.getTracks().forEach((track) => {
            track.onended = null;
            track.stop();
        });

        screenStream = null;
    }

    document.getElementById("localVideo").srcObject =
        localStream;

    const button = document.getElementById("screenShareBtn");

    button.classList.remove("active");
    button.querySelector("span").textContent = "Share Screen";
}

document.getElementById("screenShareBtn")
    .addEventListener("click", async () => {
        if (screenStream) {
            await stopScreenSharing();
        } else {
            await startScreenSharing();
        }
    });