const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (req, res) => {
  const { email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'User already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, passwordHash });

  const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(201).json({ token, user: { id: user._id, email: user.email, name: user.name, location: user.location, role: user.role } });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ message: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(400).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.json({ token, user: { id: user._id, email: user.email, name: user.name, location: user.location, role: user.role } });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash').lean();
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ id: user._id, email: user.email, name: user.name, location: user.location, role: user.role });
};

exports.updateProfile = async (req, res) => {
  const { name, location, role } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name, location, role },
    { new: true, runValidators: true }
  ).select('-passwordHash').lean();
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ id: user._id, email: user.email, name: user.name, location: user.location, role: user.role });
};
