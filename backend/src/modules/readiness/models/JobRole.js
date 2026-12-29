const mongoose = require('mongoose');

const jobRoleSchema = new mongoose.Schema({
  roleName: { type: String, required: true, unique: true },
  requiredSkills: [
    {
      skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
      minimumLevel: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        required: true,
      },
      importance: {
        type: String,
        enum: ['core', 'secondary', 'nice-to-have'],
        default: 'core',
      },
    },
  ],
});

module.exports = mongoose.model('JobRole', jobRoleSchema);
