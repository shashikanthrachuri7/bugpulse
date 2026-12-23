const router = require("express").Router();
const Bug = require("../models/Bug");
const { DUE_DAYS, TRANSITIONS } = require("../models/Bug");
const User = require("../models/User");
const auth = require("../middleware/auth");

router.use(auth);

const loadBug = (id) =>
  Bug.findById(id)
    .populate("reportedBy assignedTo", "name")
    .populate("comments.author", "name");

router.get("/developers", async (req, res) => {
  res.json(await User.find({ role: "developer" }).select("name email"));
});

router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;
  const bugs = await Bug.find(filter)
    .sort({ createdAt: -1 })
    .populate("reportedBy assignedTo", "name");
  res.json(bugs);
});

router.post("/", async (req, res) => {
  const { title, description, severity = "Medium", priority = "P3" } = req.body;
  if (!title || !description)
    return res.status(400).json({ error: "Title and description are required" });
  const bug = await Bug.create({
    title,
    description,
    severity,
    priority,
    reportedBy: req.user.id,
    dueAt: new Date(Date.now() + DUE_DAYS[severity] * 24 * 60 * 60 * 1000),
  });
  res.status(201).json(await loadBug(bug._id));
});

router.get("/:id", async (req, res) => {
  const bug = await loadBug(req.params.id);
  if (!bug) return res.status(404).json({ error: "Bug not found" });
  res.json(bug);
});

router.patch("/:id/assign", async (req, res) => {
  const dev = await User.findOne({ _id: req.body.assignedTo, role: "developer" });
  if (!dev) return res.status(400).json({ error: "Choose a valid developer" });
  const bug = await Bug.findById(req.params.id);
  if (!bug) return res.status(404).json({ error: "Bug not found" });
  if (bug.status === "Closed") return res.status(400).json({ error: "Bug is closed" });
  bug.assignedTo = dev._id;
  if (bug.status === "Open") bug.status = "Assigned";
  await bug.save();
  res.json(await loadBug(bug._id));
});
router.patch("/:id/status", async (req, res) => {
  const { status, resolution } = req.body;
  const bug = await Bug.findById(req.params.id);
  if (!bug) return res.status(404).json({ error: "Bug not found" });

  if (!(TRANSITIONS[bug.status] || []).includes(status))
    return res.status(400).json({ error: `Cannot move from ${bug.status} to ${status}` });

  if (status === "Assigned")
    return res.status(400).json({ error: "Use the assign option to assign a bug" });

  const isAssignee = String(bug.assignedTo) === req.user.id;
  const isReporter = String(bug.reportedBy) === req.user.id;
  if (["In Progress", "Resolved"].includes(status) && !isAssignee)
    return res.status(403).json({ error: "Only the assigned developer can do this" });
  if (["Closed", "Reopened"].includes(status) && !isReporter)
    return res.status(403).json({ error: "Only the reporter can do this" });

  if (status === "Resolved") {
    if (!resolution || !resolution.trim())
      return res.status(400).json({ error: "Resolution details are required" });
    bug.resolution = resolution.trim();
  }
  bug.status = status;
  await bug.save();
  res.json(await loadBug(bug._id));
});

router.post("/:id/comments", async (req, res) => {
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Comment cannot be empty" });
  const bug = await Bug.findById(req.params.id);
  if (!bug) return res.status(404).json({ error: "Bug not found" });
  bug.comments.push({ author: req.user.id, text });
  await bug.save();
  res.status(201).json(await loadBug(bug._id));
});

module.exports = router;