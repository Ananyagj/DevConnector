const express = require("express");
const mongoose = require("mongoose");
const { UserAuth } = require("../middlwares/auth.js");
const { NotificationModel } = require("../models/notification.js");

const notificationRouter = express.Router();

// ✅ GET NOTIFICATIONS
notificationRouter.get("/notifications", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const notifications = await NotificationModel.find({
      userId: loggedInUser._id,
    })
      .populate("fromUserId", "FirstName LastName PhotoUrl")
      .populate("connectionRequestId")
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });

    const totalCount = await NotificationModel.countDocuments({
      userId: loggedInUser._id,
    });

    res.json({
      message: "Notifications fetched successfully",
      notifications,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalNotifications: totalCount,
      },
    });
  } catch (err) {
    console.error("Get notifications error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch notifications",
    });
  }
});

// ✅ GET UNREAD NOTIFICATIONS COUNT
notificationRouter.get("/notifications/unread/count", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const unreadCount = await NotificationModel.countDocuments({
      userId: loggedInUser._id,
      read: false,
    });

    res.json({
      unreadCount,
    });
  } catch (err) {
    console.error("Get unread count error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch unread count",
    });
  }
});

// ✅ MARK NOTIFICATION AS READ
notificationRouter.post("/notification/read", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { notificationId } = req.body;

    if (!notificationId) {
      return res.status(400).json({ message: "notificationId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }

    const notification = await NotificationModel.findByIdAndUpdate(
      notificationId,
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({
      message: "Notification marked as read",
      data: notification,
    });
  } catch (err) {
    console.error("Mark notification as read error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to mark notification as read",
    });
  }
});

// ✅ MARK ALL NOTIFICATIONS AS READ
notificationRouter.post("/notifications/read-all", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const result = await NotificationModel.updateMany(
      {
        userId: loggedInUser._id,
        read: false,
      },
      { read: true }
    );

    res.json({
      message: `${result.modifiedCount} notifications marked as read`,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error("Mark all notifications as read error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to mark notifications as read",
    });
  }
});

// ✅ DELETE NOTIFICATION
notificationRouter.delete("/notification/:id", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }

    const notification = await NotificationModel.findById(id);

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (notification.userId.toString() !== loggedInUser._id.toString()) {
      return res.status(403).json({
        message: "You cannot delete this notification",
      });
    }

    await NotificationModel.findByIdAndDelete(id);

    res.json({
      message: "Notification deleted successfully",
    });
  } catch (err) {
    console.error("Delete notification error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to delete notification",
    });
  }
});

// ✅ CREATE NOTIFICATION (internal use - called after events)
async function createNotification(userId, type, fromUserId, connectionRequestId = null, message = "") {
  try {
    const notification = new NotificationModel({
      userId,
      type,
      fromUserId,
      connectionRequestId,
      message,
      read: false,
    });

    await notification.save();
    return notification;
  } catch (err) {
    console.error("Create notification error:", err);
  }
}

module.exports = { notificationRouter, createNotification };
