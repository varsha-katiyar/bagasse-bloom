import fs from 'fs';
import path from 'path';

let tfModel = null;
let tf = null;

const MODEL_DIR = path.resolve(new URL('..', import.meta.url).pathname, 'models', 'purity-grader');

async function loadTfModel() {
  if (tfModel) return tfModel;

  try {
    tf = await import('@tensorflow/tfjs-node');
    const modelPath = `file://${path.join(MODEL_DIR, 'model.json')}`;

    if (!fs.existsSync(path.join(MODEL_DIR, 'model.json'))) {
      throw new Error(`TF model file does not exist at ${modelPath}`);
    }

    tfModel = await tf.loadLayersModel(modelPath);

    return tfModel;
  } catch (err) {
    console.warn('TensorFlow model loading failed; using simulated scoring', err.message || err);
    tfModel = null;
    return null;
  }
}

function simulatePurityScore(imageBase64) {
  const decoded = Buffer.from(imageBase64, 'base64');
  const nonzero = decoded.reduce((acc, byte) => acc + (byte > 10 ? 1 : 0), 0);
  const coverage = Math.min(1, nonzero / decoded.length);

  const baseScore = 72 + coverage * 24;
  const structureComponent = (decoded[0] % 10) * 0.3;
  const noise = ((decoded.length % 100) / 100) * 2;

  let purityScore = baseScore + structureComponent + noise;
  purityScore = Math.min(99.9, Math.max(60, purityScore));

  return {
    score: Number(purityScore.toFixed(2)),
    coverage: Number(coverage.toFixed(3)),
    noise: Number(noise.toFixed(3)),
  };
}

async function computePurity(imageBase64) {
  try {
    const model = await loadTfModel();

    if (model && tf) {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');

      const sharp = await import('sharp');

      const imageTensor = tf.node.decodeImage(buffer, 3)
        .resizeNearestNeighbor([128, 128])
        .toFloat()
        .div(tf.scalar(255))
        .expandDims();

      const prediction = model.predict(imageTensor);
      const scoreTensor = Array.isArray(prediction) ? prediction[0] : prediction;

      const rawScore = (await scoreTensor.data())[0];
      const purityScore = Number(Math.min(99.9, Math.max(60, rawScore * 40 + 60)).toFixed(2));

      const grade = purityScore >= 92.5 ? 'Battery Grade' : 'Industrial Grade';
      const confidence = Number(Math.min(0.99, 0.75 + ((purityScore - 60) / 100 * 0.25)).toFixed(2));

      return {
        purityScore,
        grade,
        confidence,
        details: {
          simulatedCnn: false,
          coverage: 1.0,
          upsampled: false,
        },
      };
    }

    const sim = simulatePurityScore(imageBase64);
    const grade = sim.score >= 92.5 ? 'Battery Grade' : 'Industrial Grade';
    const confidence = Number(Math.min(0.99, 0.7 + (sim.score - 60) / 200).toFixed(2));

    return {
      purityScore: sim.score,
      grade,
      confidence,
      details: {
        simulatedCnn: true,
        coverage: sim.coverage,
        upsampled: false,
      },
    };
  } catch (err) {
    console.error('Purity grader compute error:', err);
    throw err;
  }
}

export default {
  computePurity,
};
