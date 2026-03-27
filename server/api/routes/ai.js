import express from 'express';
import openRouterService from '../../services/openrouter.js';
import scraperService from '../../services/scraper.js';
import purityGrader from '../../services/purityGrader.js';
import { indianRegionalData } from '../../data/regional-data.js';

const router = express.Router();

/**
 * POST /api/ai/analyze-market
 * Get AI analysis of market opportunity for the scenario
 */
router.post('/analyze-market', async (req, res) => {
  try {
    const { inputs, regionalData } = req.body;

    if (!inputs) {
      return res.status(400).json({ error: 'Missing inputs' });
    }

    const analysis = await openRouterService.analyzeMarket(inputs, regionalData || indianRegionalData);
    
    res.json({
      success: true,
      data: analysis,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Market analysis error:', error);
    res.status(500).json({
      error: error.message || 'Market analysis failed',
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/ai/generate-report
 * Generate a feasibility report suitable for investors
 */
router.post('/generate-report', async (req, res) => {
  try {
    const { inputs, results, regionalData } = req.body;

    if (!inputs || !results) {
      return res.status(400).json({ error: 'Missing inputs or results' });
    }

    const report = await openRouterService.generateFeasibilityReport(
      inputs,
      results,
      regionalData || indianRegionalData
    );

    res.json({
      success: true,
      data: report,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({
      error: error.message || 'Report generation failed',
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/ai/investment-recommendation
 * Get AI-powered investment recommendation
 */
router.post('/investment-recommendation', async (req, res) => {
  try {
    const { inputs, results, regionalData, scraperData } = req.body;

    if (!inputs || !results) {
      return res.status(400).json({ error: 'Missing inputs or results' });
    }

    let marketData = scraperData;
    if (!marketData) {
      const liveData = await scraperService.getLiveMarketIntelligence();
      marketData = {
        goPriceMin: liveData.grapheneOxide.priceUsdPerKg.min,
        goPriceMax: liveData.grapheneOxide.priceUsdPerKg.max,
        avgElectricityCost: liveData.electricityIndiaIndustrialInrPerKwh.TamilNadu,
        carbonCreditRate: liveData.carbonCredits.inrPerTonCo2.avg,
        bagasseCost: liveData.bagasseIndia.pricingInrPerTon.avg,
        confidence: liveData.confidence,
        generatedAt: liveData.generatedAt,
        sources: liveData.sources,
      };
    }

    const recommendation = await openRouterService.getInvestmentRecommendation(
      inputs,
      results,
      regionalData || indianRegionalData,
      marketData
    );

    res.json({
      success: true,
      data: recommendation,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Recommendation error:', error);
    res.status(500).json({
      error: error.message || 'Recommendation failed',
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/ai/digital-twin-simulate
 * Run AI-powered digital twin process simulation
 */
router.post('/digital-twin-simulate', async (req, res) => {
  try {
    const { temperature, pressure, chemicalRatio } = req.body;

    if (temperature === undefined || pressure === undefined || chemicalRatio === undefined) {
      return res.status(400).json({
        error: 'Missing required parameters: temperature, pressure, chemicalRatio'
      });
    }

    // Validate input ranges
    if (temperature < 200 || temperature > 400) {
      return res.status(400).json({
        error: 'Temperature must be between 200°C and 400°C'
      });
    }

    if (pressure < 1 || pressure > 10) {
      return res.status(400).json({
        error: 'Pressure must be between 1 atm and 10 atm'
      });
    }

    if (chemicalRatio < 0.5 || chemicalRatio > 2.0) {
      return res.status(400).json({
        error: 'Chemical ratio must be between 0.5 and 2.0'
      });
    }

    // Import required modules
    const { spawn } = await import('child_process');
    const path = await import('path');
    const { fileURLToPath } = await import('url');

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);

    // Path to Python script
    const pythonScript = path.join(__dirname, '../../services/process_optimizer.py');

    // Run Python script
    const pythonProcess = spawn('python3', [pythonScript, temperature.toString(), pressure.toString(), chemicalRatio.toString()], {
      cwd: path.join(__dirname, '../../services')
    });

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('Python script error:', stderr);
        return res.status(500).json({
          error: 'AI simulation failed',
          details: stderr,
          timestamp: new Date().toISOString(),
        });
      }

      try {
        const result = JSON.parse(stdout.trim());
        res.json({
          success: true,
          data: result,
          timestamp: new Date().toISOString(),
        });
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        res.status(500).json({
          error: 'Failed to parse AI simulation results',
          timestamp: new Date().toISOString(),
        });
      }
    });

    pythonProcess.on('error', (error) => {
      console.error('Process spawn error:', error);
      res.status(500).json({
        error: 'Failed to start AI simulation',
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    });

  } catch (error) {
    console.error('Digital twin simulation error:', error);
    res.status(500).json({
      error: error.message || 'Digital twin simulation failed',
      timestamp: new Date().toISOString(),
    });
  }
});


/**
 * POST /api/ai/purity-grading
 * Input: { imageBase64: string }
 * Output: { purityScore: number, grade: string, confidence: number }
 */
router.post('/purity-grading', async (req, res) => {
  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 field' });
    }

    const decoded = Buffer.from(imageBase64.replace(/^data:image\/.+;base64,/, ''), 'base64');
    if (decoded.length < 10) {
      return res.status(400).json({ error: 'Image data appears too small or invalid' });
    }

    const gradingResult = await purityGrader.computePurity(imageBase64);

    return res.json({
      success: true,
      data: gradingResult,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Purity grading error:', error);
    return res.status(500).json({
      error: error.message || 'Purity grading failed',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
