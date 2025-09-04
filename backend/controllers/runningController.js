const RunningSession = require("../models/RunningSession");

// Add session
exports.addSession = async (req, res) => {
  try {
    const { type, distance, duration, water, startTime, endTime, notes, calories, pace, rest } = req.body;

    const session = new RunningSession({
      userId: req.user.id,
      type,
      distance,
      duration,
      water,
      startTime,
      endTime,
      notes,
      calories,
      pace,
      rest
    });

    await session.save();
    res.json({ message: "Session saved successfully", session });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save session" });
  }
};

// Get user sessions
exports.getSessions = async (req, res) => {
  try {
    const sessions = await RunningSession.find({ userId: req.user.id });
    res.json(sessions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch sessions" });
  }
};
