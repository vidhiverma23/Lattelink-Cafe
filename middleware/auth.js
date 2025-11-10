/**
 * Authentication middleware
 */
function auth(req, res, next) {
  // Check if user is logged in via session
  if (req.session && req.session.user) {
    // Add user info to req.user for consistent API
    req.user = {
      id: req.session.user.id || req.session.user._id,
      username: req.session.user.username,
      email: req.session.user.email
    };
    return next();
  }

  return res.status(401).json({ message: 'Not authorized' });
}

module.exports = auth;
