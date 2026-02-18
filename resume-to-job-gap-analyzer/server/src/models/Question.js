const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true, index: true },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    required: true,
  },
  topic: { type: String, required: true },
  text: { type: String, required: true },
  options: {
    type: [String],
    required: true,
    validate: [arr => arr.length === 4, 'Options must have exactly 4 items'],
  },
  correctAnswer: { type: Number, required: true, min: 0, max: 3 },
});

questionSchema.index({ skillId: 1, level: 1 });

module.exports = mongoose.model('Question', questionSchema);
