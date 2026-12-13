/**
 * Symptom Assessment Controller
 */

const symptomService = require('../services/symptomService');

async function assess(req, res, next) {
  try {
    const { symptoms } = req.body;
    // Check if client supplied an API key in header (x-gemini-api-key) or body
    const rawHeaderKey = req.headers['x-gemini-api-key'];
    const apiKey = Array.isArray(rawHeaderKey) ? rawHeaderKey[0] : (rawHeaderKey ?? req.body.apiKey);

    const result = await symptomService.assessSymptoms(symptoms, apiKey);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
}

function getCatalog(req, res, next) {
  try {
    const catalog = symptomService.getSymptomsCatalog();
    res.json({
      success: true,
      data: catalog
    });
  } catch (err) {
    next(err);
  }
}

function getConditions(req, res, next) {
  try {
    const conditions = symptomService.getConditionsList();
    res.json({
      success: true,
      data: conditions
    });
  } catch (err) {
    next(err);
  }
}

function getTestsForCondition(req, res, next) {
  try {
    const rawCondition = typeof req.params.condition === 'string' ? req.params.condition.trim() : '';
    if (!rawCondition || rawCondition.length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Condition parameter must be between 1 and 100 characters.',
        code: 'INVALID_CONDITION'
      });
    }
    const tests = symptomService.getTestsForCondition(rawCondition);
    res.json({
      success: true,
      data: tests
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  assess,
  getCatalog,
  getConditions,
  getTestsForCondition
};
