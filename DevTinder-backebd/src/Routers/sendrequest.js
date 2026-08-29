const express = require("express");
const mongoose = require("mongoose");

const RequestRouter = express.Router();

const { UserAuth } = require("../middlwares/auth.js");
const {
  ConnectionRequestModel,
} = require("../models/sendconnection.js");
const { UserModel } = require("../models/user.js");


// ✅ SEND CONNECTION REQUEST
RequestRouter.post(
  "/sendconnection/:status/:touserid",
  UserAuth,
  async (req, res) => {
    try {
      const allowedStatuses = ["ignored", "interested"];

      const fromUserId = req.user._id;
      const toUserId = req.params.touserid;
      const status = req.params.status;

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid status. Use interested or ignored",
        });
      }

      if (!mongoose.Types.ObjectId.isValid(toUserId)) {
        return res.status(400).json({
          message: "Invalid user ID",
        });
      }

      if (fromUserId.toString() === toUserId.toString()) {
        return res.status(400).json({
          message: "You cannot send a request to yourself",
        });
      }

      const toUser = await UserModel.findById(toUserId);

      if (!toUser) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      const existingRequest = await ConnectionRequestModel.findOne({
        $or: [
          {
            FromUserId: fromUserId,
            ToUserid: toUserId,
          },
          {
            FromUserId: toUserId,
            ToUserid: fromUserId,
          },
        ],
      });

      if (existingRequest) {
        return res.status(400).json({
          message: "Connection request already exists",
        });
      }

      const newRequest = new ConnectionRequestModel({
        FromUserId: fromUserId,
        ToUserid: toUserId,
        Status: status,
      });

      const savedRequest = await newRequest.save();

      return res.status(201).json({
        message: `${req.user.FirstName} marked '${status}' for connection with ${toUser.FirstName}`,
        data: savedRequest,
      });
    } catch (err) {
      console.error("Send connection request error:", err);

      return res.status(500).json({
        error: err.message,
      });
    }
  }
);


// ✅ REVIEW CONNECTION REQUEST — ACCEPT / IGNORE
RequestRouter.post(
  "/reviewrequest/:status/:senderid",
  UserAuth,
  async (req, res) => {
    try {
      const loggedInUser = req.user;
      const allowedStatuses = ["accepted", "ignored"];

      const reviewStatus = req.params.status;
      const senderId = req.params.senderid;

      if (!allowedStatuses.includes(reviewStatus)) {
        return res.status(400).json({
          message: "Invalid status. Use accepted or ignored",
        });
      }

      if (!mongoose.Types.ObjectId.isValid(senderId)) {
        return res.status(400).json({
          message: "Invalid sender ID",
        });
      }

      const existingRequest = await ConnectionRequestModel.findOne({
        FromUserId: senderId,
        ToUserid: loggedInUser._id,
        Status: "interested",
      });

      if (!existingRequest) {
        return res.status(404).json({
          message: "Pending connection request not found",
        });
      }

      existingRequest.Status = reviewStatus;

      const updatedRequest = await existingRequest.save();

      const notification =
        reviewStatus === "accepted"
          ? `${loggedInUser.FirstName} accepted your connection request`
          : `${loggedInUser.FirstName} ignored your connection request`;

      return res.status(200).json({
        message: `Connection request ${reviewStatus} successfully`,
        data: updatedRequest,
        notification,
      });
    } catch (err) {
      console.error("Review connection request error:", err);

      return res.status(500).json({
        error: err.message,
      });
    }
  }
);


module.exports = { RequestRouter };
