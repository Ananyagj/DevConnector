const mongoose = require("mongoose");

const SendConnectionRequest = new mongoose.Schema(
  {
    FromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ToUserid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    Status: {
      type: String,
      enum: {
        values: ["interested", "accepted", "rejected", "ignored"],
        message: "{VALUE} is incorrect status type",
      },
      required: true,
      default: "interested",
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index - prevents duplicate connection requests
SendConnectionRequest.index(
  { FromUserId: 1, ToUserid: 1 },
  { unique: true }
);

// Index for queries
SendConnectionRequest.index({ ToUserid: 1, Status: 1 });
SendConnectionRequest.index({ FromUserId: 1, Status: 1 });

const ConnectionRequestModel = mongoose.model(
  "Connectionrequestmodel",
  SendConnectionRequest
);

module.exports = { ConnectionRequestModel };
