import User from '../models/User.js';

const sanitizeUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const canCreateRole = (creatorRole, targetRole) => {
  if (creatorRole === 'admin') return true;
  if (creatorRole === 'manager') return targetRole === 'cashier';
  return false; // cashier or unknown
};

export const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, users: users.map(sanitizeUser) });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }
    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { username, email, password, role = 'cashier' } = req.body;

    if (!username || !email || !password) {
      res.status(400);
      throw new Error('username, email, and password are required');
    }

    const allowedRoles = ['admin', 'manager', 'cashier'];
    if (!allowedRoles.includes(role)) {
      res.status(400);
      throw new Error('Invalid role');
    }

    if (!canCreateRole(req.user.role, role)) {
      res.status(403);
      throw new Error(
        req.user.role === 'manager'
          ? 'Managers can only create cashier users'
          : 'Forbidden: insufficient role to create users'
      );
    }

    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) {
      res.status(409);
      throw new Error('User with this email or username already exists');
    }

    const user = await User.create({ username, email, password, role });
    res.status(201).json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { username, email, password, role } = req.body;
    const user = await User.findById(req.params.id).select('+password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (role !== undefined) {
      const allowedRoles = ['admin', 'manager', 'cashier'];
      if (!allowedRoles.includes(role)) {
        res.status(400);
        throw new Error('Invalid role');
      }
      user.role = role;
    }
    if (username !== undefined) user.username = username;
    if (email !== undefined) user.email = email;
    if (password !== undefined) {
      if (password && password.length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters');
      }
      user.password = password;
    }

    // Check uniqueness conflicts when changing email/username
    if (email !== undefined || username !== undefined) {
      const conflict = await User.findOne({
        _id: { $ne: user._id },
        $or: [
          ...(email !== undefined ? [{ email }] : []),
          ...(username !== undefined ? [{ username }] : []),
        ],
      });
      if (conflict) {
        res.status(409);
        throw new Error('User with this email or username already exists');
      }
    }

    const saved = await user.save();
    res.status(200).json({ success: true, user: sanitizeUser(saved) });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (req.user._id.toString() === user._id.toString()) {
      res.status(400);
      throw new Error('You cannot delete your own account');
    }

    await user.deleteOne();
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};
