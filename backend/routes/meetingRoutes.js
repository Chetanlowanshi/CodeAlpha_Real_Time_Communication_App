const express = require("express");

const protect = require("../middleware/authMiddleware");

const {
    createMeeting,
    joinMeeting,
    getMeeting,
    endMeeting
} = require("../controllers/meetingController");

const router = express.Router();

// Protect all meeting routes
router.use(protect);

router.post("/create", createMeeting);
router.post("/join", joinMeeting);
router.get("/:meetingCode", getMeeting);
router.patch("/:meetingCode/end", endMeeting);

module.exports = router;