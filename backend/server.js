require("dotenv").config();

const express = require("express");
const https = require("https");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const { Server } = require("socket.io");
const { rateLimit } = require("express-rate-limit");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const meetingSocket = require("./sockets/meetingSocket");

const app = express();
const server = https.createServer({
    pfx: fs.readFileSync(
        path.join(__dirname, "certs", "localhost.pfx")
    ),
    passphrase: process.env.SSL_PASSPHRASE
}, app);

const PORT = process.env.PORT || 5000;

const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
];

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            scriptSrc: ["'self'", "https://unpkg.com"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            connectSrc: ["'self'", "https://localhost:5000", "wss://localhost:5000"],
            mediaSrc: ["'self'", "blob:"]
        }
    }
}));

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json({ limit: "1mb" }));

app.use("/api", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200
}));

app.use("/api/auth", authRoutes);
app.use("/api/meetings", meetingRoutes);
// Serve frontend over HTTPS
app.use(express.static(
    path.join(__dirname, "../frontend")
));

const io = new Server(server, {
    maxHttpBufferSize: 6 * 1024 * 1024,
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"]
    }
});

// Initialize meeting socket
meetingSocket(io);

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "ConnectMeet Backend is Running!"
    });
});

const startServer = async () => {

    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
        console.error("Required environment variables are missing.");
        process.exit(1);
    }

    await connectDB();

    server.listen(PORT, () => {
        console.log(`Server running at https://localhost:${PORT}`);
        console.log("Socket.io initialized!");
    });
};

startServer();