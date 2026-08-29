const mongoose = require("mongoose");

const SkipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    skippedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent duplicates and speed up queries
SkipSchema.index({ userId: 1, skippedUserId: 1 }, { unique: true });

const SkipModel = mongoose.model("Skip", SkipSchema);

module.exports = { SkipModel };
