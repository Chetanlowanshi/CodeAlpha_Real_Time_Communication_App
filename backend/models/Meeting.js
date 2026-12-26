const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
    {
        meetingCode: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },

        title: {
            type: String,
            default: "Instant Meeting",
            trim: true,
            maxlength: 100
        },

        host: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        participants: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },

                joinedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],

        status: {
            type: String,
            enum: ["active", "ended"],
            default: "active"
        },

        startedAt: {
            type: Date,
            default: Date.now
        },

        endedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Meeting", meetingSchema);