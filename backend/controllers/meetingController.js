const Meeting = require("../models/Meeting");
const crypto = require("crypto");

// Generate Unique Meeting Code
const generateMeetingCode = () => {
    return crypto.randomBytes(6)
        .toString("hex")
        .toUpperCase();
};

// Create Meeting
exports.createMeeting = async (req, res) => {
    try {
        const meeting = await Meeting.create({
            meetingCode: generateMeetingCode(),
            title: "Instant Meeting",
            host: req.user._id,
            participants: [
                {
                    user: req.user._id
                }
            ]
        });

        res.status(201).json({
            success: true,
            message: "Meeting created successfully",
            meeting
        });

    } catch (error) {
        console.error("Create Meeting Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create meeting"
        });
    }
};

// Join Meeting
exports.joinMeeting = async (req, res) => {
    try {
        const { meetingCode } = req.body;

        if (
            typeof meetingCode !== "string" ||
            !/^[A-F0-9]{12}$/i.test(meetingCode.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid meeting code is required"
            });
        }

        const code = meetingCode.trim().toUpperCase();

        const meeting = await Meeting.findOne({
            meetingCode: code,
            status: "active"
        });

        if (!meeting) {
            return res.status(404).json({
                success: false,
                message: "Meeting not found or already ended"
            });
        }

        await Meeting.updateOne(
            {
                _id: meeting._id,
                status: "active",
                "participants.user": { $ne: req.user._id }
            },
            {
                $push: {
                    participants: {
                        user: req.user._id
                    }
                }
            }
        );

        const updatedMeeting = await Meeting.findOne({
            _id: meeting._id,
            status: "active"
        });

        if (!updatedMeeting) {
            return res.status(404).json({
                success: false,
                message: "Meeting already ended"
            });
        }

        res.status(200).json({
            success: true,
            message: "Meeting joined successfully",
            meeting: updatedMeeting
        });

    } catch (error) {
        console.error("Join Meeting Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to join meeting"
        });
    }
};

// Get Meeting Details
exports.getMeeting = async (req, res) => {
    try {
        const meeting = await Meeting.findOne({
            meetingCode: req.params.meetingCode
                .trim()
                .toUpperCase(),
            "participants.user": req.user._id
        })
        .populate("host", "name avatar")
        .populate("participants.user", "name avatar");

        if (!meeting) {
            return res.status(404).json({
                success: false,
                message: "Meeting not found or access denied"
            });
        }

        res.status(200).json({
            success: true,
            meeting
        });

    } catch (error) {
        console.error("Get Meeting Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch meeting"
        });
    }
};

// End Meeting (Host Only)
exports.endMeeting = async (req, res) => {
    try {
        const meeting = await Meeting.findOneAndUpdate(
            {
                meetingCode: req.params.meetingCode
                    .trim()
                    .toUpperCase(),
                host: req.user._id,
                status: "active"
            },
            {
                $set: {
                    status: "ended",
                    endedAt: new Date()
                }
            },
            {
                new: true
            }
        );

        if (!meeting) {
            return res.status(404).json({
                success: false,
                message: "Meeting unavailable or access denied"
            });
        }

        res.status(200).json({
            success: true,
            message: "Meeting ended successfully",
            meeting
        });

    } catch (error) {
        console.error("End Meeting Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to end meeting"
        });
    }
};