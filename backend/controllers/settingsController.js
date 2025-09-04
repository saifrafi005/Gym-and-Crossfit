const UserProfile = require("../models/UserProfile");

// 📌 Get Profile
exports.getProfile = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Error fetching profile", error: err.message });
  }
};

// 📌 Update Profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, age, heightCm, weightKg, photoUrl } = req.body;

    const user = await UserProfile.findByIdAndUpdate(
      req.user.id,
      { name, age, heightCm, weightKg, photoUrl },
      { new: true }
    ).select("-password");

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Error updating profile", error: err.message });
  }
};

// 📌 Get Goals
exports.getGoals = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id);
    res.json(user.goals);
  } catch (err) {
    res.status(500).json({ message: "Error fetching goals", error: err.message });
  }
};

// 📌 Update Goals
exports.updateGoals = async (req, res) => {
  try {
    const { fitnessGoal, dailyCaloriesTarget, preferredWorkout } = req.body;

    const user = await UserProfile.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.goals = { fitnessGoal, dailyCaloriesTarget, preferredWorkout };
    await user.save();

    res.json(user.goals);
  } catch (err) {
    res.status(500).json({ message: "Error updating goals", error: err.message });
  }
};

// 📌 Get Reminders
exports.getReminders = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id);
    res.json(user.reminders);
  } catch (err) {
    res.status(500).json({ message: "Error fetching reminders", error: err.message });
  }
};

// 📌 Update Reminders
exports.updateReminders = async (req, res) => {
  try {
    const { water, workout, meal } = req.body;

    const user = await UserProfile.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.reminders = { water, workout, meal };
    await user.save();

    res.json(user.reminders);
  } catch (err) {
    res.status(500).json({ message: "Error updating reminders", error: err.message });
  }
};

// 📌 Get Theme
exports.getTheme = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id);
    res.json(user.theme);
  } catch (err) {
    res.status(500).json({ message: "Error fetching theme", error: err.message });
  }
};

// 📌 Update Theme
exports.updateTheme = async (req, res) => {
  try {
    const { mode, accent } = req.body;

    const user = await UserProfile.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.theme = { mode, accent };
    await user.save();

    res.json(user.theme);
  } catch (err) {
    res.status(500).json({ message: "Error updating theme", error: err.message });
  }
};

// 📌 Clear History (diet, workouts, progress)
exports.clearHistory = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.diet = [];
    user.workouts = [];
    user.progress = [];
    await user.save();

    res.json({ message: "History cleared successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error clearing history", error: err.message });
  }
};

// 📌 Toggle Two-Factor Authentication
exports.toggleTwoFactor = async (req, res) => {
  try {
    const { enabled } = req.body;
    const user = await UserProfile.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.security = { twoFactorEnabled: enabled };
    await user.save();

    res.json(user.security);
  } catch (err) {
    res.status(500).json({ message: "Error updating 2FA", error: err.message });
  }
};

// 📌 Download User Data
exports.downloadData = async (req, res) => {
  try {
    const user = await UserProfile.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const exportData = {
      profile: {
        name: user.name,
        email: user.email,
        age: user.age,
        heightCm: user.heightCm,
        weightKg: user.weightKg,
        photoUrl: user.photoUrl
      },
      goals: user.goals,
      reminders: user.reminders,
      theme: user.theme,
      security: user.security,
      progress: user.progress,
      workouts: user.workouts,
      diet: user.diet
    };

    res.json(exportData);
  } catch (err) {
    res.status(500).json({ message: "Error downloading data", error: err.message });
  }
};
