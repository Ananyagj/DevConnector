const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: {
        values: ["connection_request", "request_accepted", "new_message"],
        message: "{VALUE} is not a valid notification type",
      },
      required: true,
    },
    fromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    connectionRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Connectionrequestmodel",
    },
    read: {
      type: Boolean,
      default: false,
    },
    message: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookups
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

const NotificationModel = mongoose.model("Notification", NotificationSchema);

module.exports = { NotificationModel };
