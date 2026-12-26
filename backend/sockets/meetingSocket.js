const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Meeting = require("../models/Meeting");

module.exports = (io) => {
    // Socket authentication
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                { algorithms: ["HS256"] }
            );

            const user = await User.findById(decoded.id);

            if (!user) {
                return next(new Error("User not found"));
            }

            socket.user = {
                id: user._id.toString(),
                name: user.name
            };

            next();
        } catch (error) {
            next(new Error("Invalid or expired token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.user.name);

        // Join meeting room
        socket.on("join-room", async (meetingCode) => {
            try {
                if (typeof meetingCode !== "string") {
                    return;
                }

                const code = meetingCode.trim().toUpperCase();

                const meeting = await Meeting.findOne({
                    meetingCode: code,
                    status: "active",
                    "participants.user": socket.user.id
                });

                if (!meeting) {
                    return socket.emit("meeting-error", {
                        message: "Meeting not found or access denied"
                    });
                }

                if (socket.data.meetingCode) {
                    return;
                }

                await socket.join(code);
                socket.data.meetingCode = code;

                const sockets = await io.in(code).fetchSockets();

                const participants = sockets.map((member) => ({
                    socketId: member.id,
                    user: member.user
                }));

                socket.emit("room-participants", participants);

                socket.to(code).emit("user-joined", {
                    socketId: socket.id,
                    user: socket.user
                });

            } catch (error) {
                socket.emit("meeting-error", {
                    message: "Unable to join meeting"
                });
            }
        });
               
            // WebRTC offer, answer and ICE candidate signaling
["offer", "answer", "ice-candidate"].forEach((event) => {
    socket.on(event, ({ target, ...data } = {}) => {
        const meetingCode = socket.data.meetingCode;

        if (!meetingCode || typeof target !== "string") {
            return;
        }

        const targetSocket = io.sockets.sockets.get(target);

        if (!targetSocket || !targetSocket.rooms.has(meetingCode)) {
            return;
        }

        io.to(target).emit(event, {
            ...data,
            sender: socket.id
        });
    });
});
 
// Whiteboard drawing
socket.on("whiteboard-draw", (data) => {
    const meetingCode = socket.data.meetingCode;

    if (!meetingCode || !data) return;

    const { x0, y0, x1, y1, color, size } = data;

    const coordinates = [x0, y0, x1, y1];

    if (!coordinates.every(value =>
        Number.isFinite(value) && value >= 0 && value <= 1
    )) return;

    if (typeof color !== "string" ||
        !/^#[0-9a-fA-F]{6}$/.test(color)) return;

    if (!Number.isFinite(size) || size < 1 || size > 20) {
        return;
    }

    socket.to(meetingCode).emit("whiteboard-draw", {
        x0,
        y0,
        x1,
        y1,
        color,
        size
    });
});

// Clear whiteboard
socket.on("whiteboard-clear", () => {
    const meetingCode = socket.data.meetingCode;

    if (!meetingCode) return;

    socket.to(meetingCode).emit("whiteboard-clear");
});
// File sharing
socket.on("share-file", (data) => {
    const meetingCode = socket.data.meetingCode;

    if (!meetingCode || !data) return;

    const { fileName, fileType, fileData } = data;

    if (
        typeof fileName !== "string" ||
        typeof fileType !== "string" ||
        !Buffer.isBuffer(fileData)
    ) {
        return;
    }

    // Maximum file size: 5 MB
    if (fileData.length > 5 * 1024 * 1024) {
        return socket.emit("file-error", {
            message: "File size must not exceed 5 MB"
        });
    }

    socket.to(meetingCode).emit("receive-file", {
        fileName,
        fileType,
        fileData,
        sender: socket.user.name
    });
});
        // Disconnect user
        socket.on("disconnect", () => {
            const meetingCode = socket.data.meetingCode;

            if (meetingCode) {
                socket.to(meetingCode).emit("user-left", {
                    socketId: socket.id
                });
            }

            console.log("User disconnected:", socket.user.name);
        });
    });
};