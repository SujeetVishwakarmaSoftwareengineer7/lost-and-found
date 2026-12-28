
const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "item",
      required: true
    },

    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending"
    }
  },
  { timestamps: true }
);

const claimmodel = mongoose.model("claim", claimSchema);

module.exports = claimmodel;
