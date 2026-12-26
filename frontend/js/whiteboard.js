function initializeWhiteboard(socket) {
    const panel = document.getElementById("whiteboardPanel");
    const canvas = document.getElementById("whiteboardCanvas");
    const ctx = canvas.getContext("2d");

    const colorInput = document.getElementById("drawColor");
    const sizeInput = document.getElementById("brushSize");

    let drawing = false;
    let lastPoint = null;

    // Open whiteboard
    document.getElementById("whiteboardBtn")
        .addEventListener("click", () => {
            panel.hidden = !panel.hidden;
        });

    // Close whiteboard
    document.getElementById("closeWhiteboard")
        .addEventListener("click", () => {
            panel.hidden = true;
        });

    function getPosition(event) {
        const rect = canvas.getBoundingClientRect();

        return {
            x: Math.max(0, Math.min(1,
                (event.clientX - rect.left) / rect.width
            )),
            y: Math.max(0, Math.min(1,
                (event.clientY - rect.top) / rect.height
            ))
        };
    }

    function drawLine(data) {
        const { x0, y0, x1, y1, color, size } = data;

        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.moveTo(
            x0 * canvas.width,
            y0 * canvas.height
        );

        ctx.lineTo(
            x1 * canvas.width,
            y1 * canvas.height
        );

        ctx.stroke();
    }

    canvas.addEventListener("pointerdown", (event) => {
        drawing = true;
        lastPoint = getPosition(event);

        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", (event) => {
        if (!drawing || !lastPoint) return;

        const currentPoint = getPosition(event);

        const data = {
            x0: lastPoint.x,
            y0: lastPoint.y,
            x1: currentPoint.x,
            y1: currentPoint.y,
            color: colorInput.value,
            size: Number(sizeInput.value)
        };

        drawLine(data);

        socket.emit("whiteboard-draw", data);

        lastPoint = currentPoint;
    });

    function stopDrawing() {
        drawing = false;
        lastPoint = null;
    }

    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);
    canvas.addEventListener("lostpointercapture", stopDrawing);

    // Receive drawing from participants
    socket.on("whiteboard-draw", (data) => {
        drawLine(data);
    });

    // Clear whiteboard
    document.getElementById("clearCanvasBtn")
        .addEventListener("click", () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            socket.emit("whiteboard-clear");
        });

    socket.on("whiteboard-clear", () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
}