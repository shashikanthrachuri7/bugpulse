const mongoose = require("mongoose");

const DUE_DAYS = { Critical: 1, High: 3, Medium: 7, Low: 14 };

const TRANSITIONS = {
  Open: ["Assigned"],
  Assigned: ["In Progress"],
  "In Progress": ["Resolved"],
  Resolved: ["Closed", "Reopened"],
  Reopened: ["In Progress"],
  Closed: [],
};

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const bugSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true },
    severity: { type: String, enum: Object.keys(DUE_DAYS), default: "Medium" },
    priority: { type: String, enum: ["P1", "P2", "P3", "P4"], default: "P3" },
    status: { type: String, enum: Object.keys(TRANSITIONS), default: "Open" },
    resolution: { type: String, default: "" },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    dueAt: { type: Date },
    comments: [commentSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bug", bugSchema);
module.exports.DUE_DAYS = DUE_DAYS;
module.exports.TRANSITIONS = TRANSITIONS;