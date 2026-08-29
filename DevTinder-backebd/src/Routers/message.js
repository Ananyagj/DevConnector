const express = require("express");
const mongoose = require("mongoose");
const { UserAuth } = require("../middlwares/auth.js");
const { MessageModel } = require("../models/message.js");
const { UserModel } = require("../models/user.js");

const messageRouter = express.Router();

// ✅ SEND MESSAGE
messageRouter.post("/message/send", UserAuth, async (req, res) => {
  try {
    const fromUserId = req.user._id;
    const { toUserId, text } = req.body;

    if (!toUserId || !text) {
      return res.status(400).json({
        message: "toUserId and text are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(toUserId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (fromUserId.toString() === toUserId.toString()) {
      return res.status(400).json({
        message: "You cannot send a message to yourself",
      });
    }

    const toUser = await UserModel.findById(toUserId);
    if (!toUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const message = new MessageModel({
      fromUserId,
      toUserId,
      text: text.trim(),
    });

    await message.save();

    res.status(201).json({
      message: "Message sent successfully",
      data: message,
    });
  } catch (err) {
    console.error("Send message error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to send message",
    });
  }
});

// ✅ GET CHAT HISTORY
messageRouter.get("/messages/:userId", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const messages = await MessageModel.find({
      $or: [
        { fromUserId: loggedInUser._id, toUserId: userId },
        { fromUserId: userId, toUserId: loggedInUser._id },
      ],
    })
      .populate("fromUserId", "FirstName LastName PhotoUrl")
      .populate("toUserId", "FirstName LastName PhotoUrl")
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: 1 });

    const totalCount = await MessageModel.countDocuments({
      $or: [
        { fromUserId: loggedInUser._id, toUserId: userId },
        { fromUserId: userId, toUserId: loggedInUser._id },
      ],
    });

    res.json({
      message: "Messages fetched successfully",
      messages,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalMessages: totalCount,
      },
    });
  } catch (err) {
    console.error("Get messages error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch messages",
    });
  }
});

// ✅ GET CONVERSATIONS LIST (unique users you've chatted with)
messageRouter.get("/conversations", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const messages = await MessageModel.aggregate([
      {
        $match: {
          $or: [
            { fromUserId: new mongoose.Types.ObjectId(loggedInUser._id) },
            { toUserId: new mongoose.Types.ObjectId(loggedInUser._id) },
          ],
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: {
            $cond: [
              {
                $eq: [
                  "$fromUserId",
                  new mongoose.Types.ObjectId(loggedInUser._id),
                ],
              },
              "$toUserId",
              "$fromUserId",
            ],
          },
          lastMessage: { $first: "$$ROOT" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "userDetails",
        },
      },
      {
        $unwind: "$userDetails",
      },
      {
        $project: {
          _id: "$userDetails._id",
          FirstName: "$userDetails.FirstName",
          LastName: "$userDetails.LastName",
          PhotoUrl: "$userDetails.PhotoUrl",
          lastMessage: "$lastMessage.text",
          lastMessageTime: "$lastMessage.createdAt",
          lastMessageFrom: {
            $cond: [
              {
                $eq: [
                  "$lastMessage.fromUserId",
                  new mongoose.Types.ObjectId(loggedInUser._id),
                ],
              },
              "me",
              "them",
            ],
          },
        },
      },
      {
        $sort: { lastMessageTime: -1 },
      },
    ]);

    res.json({
      message: "Conversations fetched successfully",
      conversations: messages,
      count: messages.length,
    });
  } catch (err) {
    console.error("Get conversations error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch conversations",
    });
  }
});

// ✅ MARK MESSAGE AS SEEN
messageRouter.post("/message/mark-seen", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { messageIds } = req.body;

    if (!messageIds || !Array.isArray(messageIds)) {
      return res.status(400).json({
        message: "messageIds array is required",
      });
    }

    const result = await MessageModel.updateMany(
      {
        _id: { $in: messageIds },
        toUserId: loggedInUser._id,
        seen: false,
      },
      { seen: true }
    );

    res.json({
      message: `${result.modifiedCount} messages marked as seen`,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error("Mark seen error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to mark messages as seen",
    });
  }
});

// ✅ GET UNREAD MESSAGE COUNT
messageRouter.get("/messages/unread/count", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const unreadCount = await MessageModel.countDocuments({
      toUserId: loggedInUser._id,
      seen: false,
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

module.exports = { messageRouter };
