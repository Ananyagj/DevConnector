const express = require("express");
const mongoose = require("mongoose");
const { UserAuth } = require("../middlwares/auth.js");
const { UserModel } = require("../models/user.js");
const { ConnectionRequestModel } = require("../models/sendconnection.js");
const { SkipModel } = require("../models/skip.js");

const feedRouter = express.Router();

// ✅ GET FEED - Get list of developers to connect with
feedRouter.get("/feed", UserAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const loggedInUser = req.user;

    // Get IDs of users to exclude
    const connectionRequests = await ConnectionRequestModel.find({
      $or: [
        { FromUserId: loggedInUser._id },
        { ToUserid: loggedInUser._id },
      ],
    });

    const excludedUserIds = new Set(connectionRequests.map((req) => {
      return req.FromUserId.toString() === loggedInUser._id.toString()
        ? req.ToUserid.toString()
        : req.FromUserId.toString();
    }));

    const skippedUsers = await SkipModel.find({
      userId: loggedInUser._id,
    });

    skippedUsers.forEach((skip) => {
      excludedUserIds.add(skip.skippedUserId.toString());
    });

    excludedUserIds.add(loggedInUser._id.toString()); // Exclude self

    const feed = await UserModel.find({
      _id: { $nin: Array.from(excludedUserIds) },
    })
      .select("-PassWord")
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 });

    const totalCount = await UserModel.countDocuments({
      _id: { $nin: Array.from(excludedUserIds) },
    });

    res.json({
      message: "Feed fetched successfully",
      users: feed,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalUsers: totalCount,
        usersPerPage: limit,
      },
    });
  } catch (err) {
    console.error("Feed error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch feed",
    });
  }
});

// ✅ SEND CONNECTION REQUEST
feedRouter.post("/connection/send", UserAuth, async (req, res) => {
  try {
    const fromUserId = req.user._id;
    const { toUserId } = req.body;

    if (!toUserId) {
      return res.status(400).json({ message: "toUserId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(toUserId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (fromUserId.toString() === toUserId.toString()) {
      return res.status(400).json({
        message: "You cannot send a request to yourself",
      });
    }

    const toUser = await UserModel.findById(toUserId);
    if (!toUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check for existing connection request
    const existingRequest = await ConnectionRequestModel.findOne({
      $or: [
        { FromUserId: fromUserId, ToUserid: toUserId },
        { FromUserId: toUserId, ToUserid: fromUserId },
      ],
    });

    if (existingRequest) {
      return res.status(400).json({
        message: "Connection request already exists",
      });
    }

    const connectionRequest = new ConnectionRequestModel({
      FromUserId: fromUserId,
      ToUserid: toUserId,
      Status: "interested",
    });

    await connectionRequest.save();

    res.status(201).json({
      message: "Connection request sent successfully",
      data: connectionRequest,
    });
  } catch (err) {
    console.error("Send connection error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to send connection request",
    });
  }
});

// ✅ ACCEPT CONNECTION REQUEST
feedRouter.post("/connection/accept", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { requestId } = req.body;

    if (!requestId) {
      return res.status(400).json({ message: "requestId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const connectionRequest = await ConnectionRequestModel.findById(requestId);

    if (!connectionRequest) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    if (connectionRequest.ToUserid.toString() !== loggedInUser._id.toString()) {
      return res.status(403).json({
        message: "You cannot accept this request",
      });
    }

    if (connectionRequest.Status !== "interested") {
      return res.status(400).json({
        message: "Connection request is not pending",
      });
    }

    connectionRequest.Status = "accepted";
    await connectionRequest.save();

    res.json({
      message: "Connection request accepted",
      data: connectionRequest,
    });
  } catch (err) {
    console.error("Accept connection error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to accept connection request",
    });
  }
});

// ✅ REJECT CONNECTION REQUEST
feedRouter.post("/connection/reject", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { requestId } = req.body;

    if (!requestId) {
      return res.status(400).json({ message: "requestId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const connectionRequest = await ConnectionRequestModel.findById(requestId);

    if (!connectionRequest) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    if (connectionRequest.ToUserid.toString() !== loggedInUser._id.toString()) {
      return res.status(403).json({
        message: "You cannot reject this request",
      });
    }

    if (connectionRequest.Status !== "interested") {
      return res.status(400).json({
        message: "Connection request is not pending",
      });
    }

    connectionRequest.Status = "rejected";
    await connectionRequest.save();

    res.json({
      message: "Connection request rejected",
      data: connectionRequest,
    });
  } catch (err) {
    console.error("Reject connection error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to reject connection request",
    });
  }
});

// ✅ CANCEL CONNECTION REQUEST (for sender)
feedRouter.post("/connection/cancel", UserAuth, async (req, res) => {
  try {
    const fromUserId = req.user._id;
    const { requestId } = req.body;

    if (!requestId) {
      return res.status(400).json({ message: "requestId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const connectionRequest = await ConnectionRequestModel.findById(requestId);

    if (!connectionRequest) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    if (connectionRequest.FromUserId.toString() !== fromUserId.toString()) {
      return res.status(403).json({
        message: "You cannot cancel this request",
      });
    }

    await ConnectionRequestModel.findByIdAndDelete(requestId);

    res.json({
      message: "Connection request cancelled",
    });
  } catch (err) {
    console.error("Cancel connection error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to cancel connection request",
    });
  }
});

// ✅ GET MY CONNECTIONS (Network)
feedRouter.get("/connections", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const connections = await ConnectionRequestModel.find({
      $or: [
        { FromUserId: loggedInUser._id, Status: "accepted" },
        { ToUserid: loggedInUser._id, Status: "accepted" },
      ],
    })
      .populate("FromUserId", "-PassWord")
      .populate("ToUserid", "-PassWord")
      .limit(limit)
      .skip(skip)
      .sort({ updatedAt: -1 });

    // Extract the other user (friend) from each connection
    const friends = connections.map((connection) => {
      return connection.FromUserId._id.toString() === loggedInUser._id.toString()
        ? connection.ToUserid
        : connection.FromUserId;
    });

    const totalCount = await ConnectionRequestModel.countDocuments({
      $or: [
        { FromUserId: loggedInUser._id, Status: "accepted" },
        { ToUserid: loggedInUser._id, Status: "accepted" },
      ],
    });

    res.json({
      message: "Connections fetched successfully",
      connections: friends,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalConnections: totalCount,
      },
    });
  } catch (err) {
    console.error("Get connections error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to fetch connections",
    });
  }
});

// ✅ SEARCH CONNECTIONS
feedRouter.get("/connections/search", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { query } = req.query;

    if (!query || query.trim() === "") {
      return res.status(400).json({ message: "Search query is required" });
    }

    const connections = await ConnectionRequestModel.find({
      $or: [
        { FromUserId: loggedInUser._id, Status: "accepted" },
        { ToUserid: loggedInUser._id, Status: "accepted" },
      ],
    })
      .populate("FromUserId", "-PassWord")
      .populate("ToUserid", "-PassWord");

    // Extract friends and filter by search query
    const friends = connections
      .map((connection) => {
        return connection.FromUserId._id.toString() === loggedInUser._id.toString()
          ? connection.ToUserid
          : connection.FromUserId;
      })
      .filter((friend) => {
        const fullName = `${friend.FirstName} ${friend.LastName}`.toLowerCase();
        return fullName.includes(query.toLowerCase());
      });

    res.json({
      message: "Search results",
      results: friends,
      count: friends.length,
    });
  } catch (err) {
    console.error("Search connections error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to search connections",
    });
  }
});

// ✅ REMOVE CONNECTION
feedRouter.post("/connection/remove", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const connection = await ConnectionRequestModel.findOne({
      $or: [
        { FromUserId: loggedInUser._id, ToUserid: userId, Status: "accepted" },
        { FromUserId: userId, ToUserid: loggedInUser._id, Status: "accepted" },
      ],
    });

    if (!connection) {
      return res.status(404).json({ message: "Connection not found" });
    }

    await ConnectionRequestModel.findByIdAndDelete(connection._id);

    res.json({
      message: "Connection removed successfully",
    });
  } catch (err) {
    console.error("Remove connection error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to remove connection",
    });
  }
});

// ✅ SKIP USER
feedRouter.post("/skip", UserAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { skippedUserId } = req.body;

    if (!skippedUserId) {
      return res.status(400).json({ message: "skippedUserId is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(skippedUserId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (loggedInUser._id.toString() === skippedUserId.toString()) {
      return res.status(400).json({
        message: "You cannot skip yourself",
      });
    }

    // Check if already skipped
    const existingSkip = await SkipModel.findOne({
      userId: loggedInUser._id,
      skippedUserId,
    });

    if (existingSkip) {
      return res.status(400).json({
        message: "You have already skipped this user",
      });
    }

    const skip = new SkipModel({
      userId: loggedInUser._id,
      skippedUserId,
    });

    await skip.save();

    res.status(201).json({
      message: "User skipped successfully",
      data: skip,
    });
  } catch (err) {
    console.error("Skip user error:", err);
    res.status(500).json({
      error: err.message,
      message: "Failed to skip user",
    });
  }
});

module.exports = { feedRouter };
