const { User, Role } = require('../models');

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role }]
    });
    
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // Formatting for frontend compatibility
    const u = user.toJSON();
    u._id = u.id;
    u.role = u.Role ? u.Role.name : 'user';

    res.json({ success: true, data: u });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
