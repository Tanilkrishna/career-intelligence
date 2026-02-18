const { PDFParse } = require('pdf-parse');
const { evaluateResume, getLatestEvaluation, getEvaluationHistory } = require('../services/resumeEvalService');

function mapEvaluationResponse(evaluation) {
  return {
    evaluationId: evaluation._id,
    inputType: evaluation.inputType,
    fileName: evaluation.fileName,
    scores: {
      sectionScore: evaluation.sectionScore,
      atsScore: evaluation.atsScore,
      skillMatchScore: evaluation.skillMatchScore,
      experienceScore: evaluation.experienceScore,
      impactScore: evaluation.impactScore,
      projectScore: evaluation.projectScore,
      consistencyScore: evaluation.consistencyScore,
      finalScore: evaluation.finalScore,
      structureScore: evaluation.structureScore ?? evaluation.sectionScore,
      keywordScore: evaluation.keywordScore ?? evaluation.skillMatchScore,
      formattingScore: evaluation.formattingScore ?? evaluation.consistencyScore,
      overallScore: evaluation.overallScore ?? evaluation.finalScore,
    },
    issues: evaluation.issues,
    detectedSections: evaluation.detectedSections,
    missingSections: evaluation.missingSections,
    detectedSkills: evaluation.detectedSkills,
    missingKeywords: evaluation.missingKeywords,
    improvementSuggestions: evaluation.improvementSuggestions,
    wordCount: evaluation.wordCount,
    bulletPointCount: evaluation.bulletPointCount,
    scoreExplanations: evaluation.scoreExplanations || [],
    interpretation: evaluation.interpretation || { label: 'N/A', description: '' },
    contentUnchanged: evaluation.contentUnchanged || false,
    evaluatedAt: evaluation.createdAt,
  };
}

exports.evaluate = async (req, res) => {
  let resumeText;
  let fileName;
  let inputType;
  const { targetRoleId } = req.body;

  if (req.file) {
    inputType = 'upload';
    fileName = req.file.originalname;
    try {
      const parser = new PDFParse({ data: new Uint8Array(req.file.buffer) });
      const result = await parser.getText();
      resumeText = result.text;
      await parser.destroy();
    } catch (err) {
      return res.status(400).json({ message: 'Failed to parse PDF. Please ensure the file is a valid PDF.' });
    }
    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(400).json({ message: 'Could not extract enough text from the PDF. The file may be image-based or empty.' });
    }
  } else if (req.body.resumeText) {
    inputType = req.body.inputType || 'text';
    resumeText = req.body.resumeText;
    if (resumeText.trim().length < 50) {
      return res.status(400).json({ message: 'Resume text must be at least 50 characters.' });
    }
  } else {
    return res.status(400).json({ message: 'Please upload a PDF file or provide resume text.' });
  }

  const result = await evaluateResume(req.user.id, { inputType, resumeText, fileName, targetRoleId });
  res.json(result);
};

exports.getLatest = async (req, res) => {
  const evaluation = await getLatestEvaluation(req.user.id);
  if (!evaluation) {
    return res.status(404).json({ message: 'No evaluation found' });
  }
  res.json(mapEvaluationResponse(evaluation));
};

exports.getById = async (req, res) => {
  const { getEvaluationById } = require('../services/resumeEvalService');
  const evaluation = await getEvaluationById(req.user.id, req.params.id);
  if (!evaluation) {
    return res.status(404).json({ message: 'Evaluation not found' });
  }
  res.json(mapEvaluationResponse(evaluation));
};

exports.getHistory = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(req.query.limit, 10) || 10));
  const result = await getEvaluationHistory(req.user.id, page, limit);
  res.json(result);
};
