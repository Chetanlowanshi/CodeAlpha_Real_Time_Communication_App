function initializeFileSharing(socket) {
    const panel = document.getElementById("filePanel");
    const fileInput = document.getElementById("fileInput");
    const sendButton = document.getElementById("sendFileBtn");
    const sharedFiles = document.getElementById("sharedFiles");

    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    // Open file sharing panel
    document.getElementById("fileShareBtn")
        .addEventListener("click", () => {
            panel.hidden = !panel.hidden;
        });

    // Close file sharing panel
    document.getElementById("closeFilePanel")
        .addEventListener("click", () => {
            panel.hidden = true;
        });

    // Send file
    sendButton.addEventListener("click", async () => {
        const file = fileInput.files[0];

        if (!file) {
            alert("Please select a file");
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert("File size must not exceed 5 MB");
            return;
        }

        if (!socket.connected) {
            alert("Meeting connection unavailable");
            return;
        }

        sendButton.disabled = true;

        try {
            const fileData = await file.arrayBuffer();

            socket.emit("share-file", {
                fileName: file.name,
                fileType: file.type || "application/octet-stream",
                fileData
            });

            displayFile(
                file.name,
                fileData,
                "You"
            );

            fileInput.value = "";

        } catch (error) {
            alert("Unable to share file");
        } finally {
            sendButton.disabled = false;
        }
    });

    // Receive file
    socket.on("receive-file", (data) => {
        displayFile(
            data.fileName,
            data.fileData,
            data.sender
        );
    });

    socket.on("file-error", ({ message }) => {
        alert(message);
    });

    // Display downloadable file
    function displayFile(fileName, fileData, sender) {
        const blob = new Blob([fileData], {
            type: "application/octet-stream"
        });

        const fileURL = URL.createObjectURL(blob);

        const container = document.createElement("div");
        container.className = "shared-file";

        const senderName = document.createElement("p");
        senderName.textContent = `Shared by: ${sender}`;

        const link = document.createElement("a");
        link.href = fileURL;
        link.download = fileName;
        link.textContent = fileName;

        container.appendChild(senderName);
        container.appendChild(link);

        sharedFiles.appendChild(container);
    }
}