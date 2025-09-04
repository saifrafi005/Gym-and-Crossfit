const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  // Token frontend se "Authorization" header me aata hai
  const token = req.headers["authorization"];

  if (!token) {
    return res.status(401).json({ message: "❌ No token provided" });
  }

  try {
    // token format: "Bearer <token>"
    const decoded = jwt.verify(token.split(" ")[1], process.env.JWT_SECRET);
    req.user = decoded; // userId aur info attach kar do
    next();
  } catch (err) {
    return res.status(401).json({ message: "❌ Invalid token" });
  }
};
