import { useState } from 'react';
import SectionReveal from '@/components/SectionReveal';

interface GradingResult {
  purityScore: number;
  grade: string;
  confidence: number;
  details: {
    simulatedCnn: boolean;
    coverage: number;
    upsampled: boolean;
  };
}

const sampleImages = [
  {
    title: 'Graphene Oxide Micro A',
    background:
      'linear-gradient(140deg, rgba(22, 45, 82, 0.85) 0%, rgba(16, 31, 56, 0.95) 62%), radial-gradient(circle at 30% 30%, rgba(114, 146, 189, 0.28), transparent 44%), radial-gradient(circle at 72% 68%, rgba(92, 122, 157, 0.24), transparent 38%)',
  },
  {
    title: 'Graphene Oxide Micro B',
    background:
      'linear-gradient(140deg, rgba(26, 50, 82, 0.88) 0%, rgba(17, 32, 59, 0.94) 58%), radial-gradient(circle at 20% 55%, rgba(130, 160, 201, 0.26), transparent 42%), radial-gradient(circle at 68% 22%, rgba(106, 138, 176, 0.21), transparent 36%)',
  },
  {
    title: 'Graphene Oxide Micro C',
    background:
      'linear-gradient(140deg, rgba(24, 46, 76, 0.88) 0%, rgba(15, 30, 51, 0.97) 60%), radial-gradient(circle at 23% 74%, rgba(148, 176, 206, 0.24), transparent 40%), radial-gradient(circle at 75% 38%, rgba(106, 135, 165, 0.2), transparent 35%)',
  },
];

const encodeImageToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const pure = result.replace(/^data:.+;base64,/, '');
      resolve(pure);
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

const PurityGradingCV = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugState, setDebugState] = useState<string>('Idle');
  const [feedback, setFeedback] = useState<string>('');
  const [galleryPreviewImage, setGalleryPreviewImage] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }
    setSelectedFile(file);
    const blobUrl = URL.createObjectURL(file);
    setPreviewUrl(blobUrl);
    setGalleryPreviewImage(blobUrl);

    try {
      const base64 = await encodeImageToBase64(file);
      setLoading(true);

      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';
      const purityUrlPrimary = `${apiBase}/ai/purity-grading`;
      const purityUrlWithHost = `${apiBase}/ai/purity-grading`; // for explicit use (same as primary by default)
      const purityUrlFallback = `${apiBase}/purity-grading`;

      setDebugState(`Requesting ${purityUrlPrimary}`);

      let resp = await fetch(purityUrlPrimary, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64 }),
      });

      if (resp.status === 404 || resp.status === 405) {
        // Try direct host (bypass Vite proxy if it isn’t active)
        resp = await fetch(purityUrlWithHost, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64 }),
        });
      }

      if (resp.status === 404 || resp.status === 405) {
        // Last fallback: old route style
        resp = await fetch(purityUrlFallback, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64 }),
        });
      }

      const contentType = resp.headers.get('content-type') || '';
      const payload = await resp.text();

      let data: any;
      if (contentType.includes('application/json')) {
        data = JSON.parse(payload);
      } else {
        try {
          data = JSON.parse(payload);
        } catch (parseError) {
          const snippet = payload.trim().slice(0, 400);
          throw new Error(`API did not return JSON (status ${resp.status}): ${snippet}`);
        }
      }

      if (!resp.ok || !data || !data.success) {
        const message = (data && (data.error || data.message)) || `Purity grading API status ${resp.status}`;
        setDebugState(`Failed: ${message}`);
        throw new Error(message);
      }

      setResult(data.data);
      setDebugState(`Success: ${result?.purityScore ?? 'unknown'}%`);
      setFeedback(`Last call: ${purityUrlPrimary} returned status ${resp.status}`);
    } catch (err: any) {
      setError(err.message || 'Purity grading failed');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section-shell">
      <div className="container mx-auto px-6">
        <SectionReveal className="mx-auto mb-8 max-w-3xl text-center">
          <div className="section-kicker mb-4">Computer Vision QA</div>
          <h2 className="section-title">Image-based Purity Grading</h2>
          <p className="section-copy mx-auto mt-4 max-w-2xl">
            Upload a microscopic graphene oxide image. Our demo CNN engine estimates purity score and grade.
          </p>
        </SectionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel-strong p-6">
            <label className="block text-sm font-medium mb-3">Upload sample image</label>
            <input type="file" accept="image/*" onChange={handleFileChange} />

            {previewUrl && (
              <div className="mt-4 border rounded overflow-hidden">
                <img src={previewUrl} className="w-full object-cover" alt="sample" />
              </div>
            )}

            {loading && <p className="mt-4 text-blue-400">Scanning image on CNN model...</p>}
            {error && <p className="mt-4 text-red-500">{error}</p>}

            {result && (
              <div className="mt-4 space-y-2">
                <div className="text-lg font-semibold">Result</div>
                <div>Purity Score: <strong>{result.purityScore}%</strong></div>
                <div>Grade: <strong>{result.grade}</strong></div>
                <div>Confidence: <strong>{(result.confidence * 100).toFixed(1)}%</strong></div>
                <div className="text-xs text-muted-foreground">Coverage: {result.details.coverage}</div>
              </div>
            )}

            <div className="mt-4 border-t border-dashed pt-3 text-xs text-gray-300">
              <div>Debug state: {debugState}</div>
              <div>Feedback: {feedback || 'No feedback yet'}</div>
              <div>API base URL: {import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api'}</div>
            </div>
          </div>

          <div className="glass-panel-strong p-6">
            <div className="space-y-4">
              <div className="font-semibold">Sample Micrograph Gallery</div>
              <p className="text-xs text-muted-foreground">
                These example graphene-oxide SEM images are for demonstration and testing. Click “Choose File” to upload your own sample.
              </p>
              {sampleImages.length > 0 ? (
                sampleImages.map((item, index) => (
                  <div key={item.title} className="border border-slate-600 rounded-lg p-3 bg-slate-950 hover:border-slate-500 transition-colors">
                    <div className="text-sm font-semibold mb-2 text-slate-200">{item.title}</div>
                    <div
                      className="h-36 w-full rounded-md overflow-hidden shadow-inner"
                      style={{
                        backgroundImage: galleryPreviewImage
                          ? `url(${galleryPreviewImage})`
                          : item.background,
                        backgroundSize: galleryPreviewImage ? 'cover' : 'auto',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        transition: 'background-image 240ms ease-in-out',
                        border: '1px solid rgba(148, 163, 184, 0.25)',
                      }}
                    />
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">No sample images available right now.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PurityGradingCV;
