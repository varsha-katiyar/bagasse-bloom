import { useState, useEffect } from "react";
import { Thermometer, Gauge, FlaskConical, TrendingUp } from "lucide-react";
import SectionReveal from "@/components/SectionReveal";

interface ProcessParameters {
  temperature: number;
  pressure: number;
  chemicalRatio: number;
}

interface SimulationResult {
  purity: number;
  cost_per_kg: number;
  insights: {
    temperature_sensitivity: {
      change_percent: number;
      purity_change: number;
      cost_change: number;
      recommendation: string;
    };
    optimal_pressure: {
      current: number;
      optimal: number;
      purity_improvement: number;
    };
    optimal_chemical_ratio: {
      current: number;
      optimal: number;
      efficiency_gain: number;
    };
  };
  model_accuracy: {
    purity_r2: number;
    cost_r2: number;
  };
}

const DigitalTwinSimulation = () => {
  const [parameters, setParameters] = useState<ProcessParameters>({
    temperature: 300,
    pressure: 5,
    chemicalRatio: 1.0,
  });

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai/digital-twin-simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(parameters),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const data = await response.json();
      if (data.data) {
        setResult(data.data);
      }
    } catch (err: any) {
      setError(err.message || 'Simulation failed');
      console.error('Simulation error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(runSimulation, 300);
    return () => clearTimeout(timer);
  }, [parameters]);

  const updateParameter = (key: keyof ProcessParameters, value: number) => {
    setParameters(prev => ({ ...prev, [key]: value }));
  };

  const ParameterSlider = ({
    label,
    value,
    min,
    max,
    step,
    unit,
    icon: Icon,
    onChange
  }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    icon: any;
    onChange: (value: number) => void;
  }) => (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
      <div className="space-y-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{min}{unit}</span>
          <span className="font-semibold text-primary">{value.toFixed(1)}{unit}</span>
          <span>{max}{unit}</span>
        </div>
      </div>
    </div>
  );

  return (
    <section className="section-shell">
      <div className="container mx-auto px-6">
        <SectionReveal className="mx-auto mb-12 max-w-3xl text-center">
          <div className="section-kicker mb-5">AI-Powered Digital Twin</div>
          <h2 className="section-title">
            Process <span className="text-gradient-primary">Optimization</span> Simulation
          </h2>
          <p className="section-copy mx-auto mt-5 max-w-2xl">
            Experience Industry 4.0 process simulation. Adjust parameters in real-time and see how our AI regression model predicts graphene purity and cost optimization.
          </p>
        </SectionReveal>

        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Control Panel */}
            <SectionReveal delayMs={100} className="glass-panel-strong neon-border p-6">
              <h3 className="text-xl font-semibold mb-6 text-foreground">Process Parameters</h3>

              <div className="space-y-6">
                <ParameterSlider
                  label="Temperature"
                  value={parameters.temperature}
                  min={200}
                  max={400}
                  step={5}
                  unit="°C"
                  icon={Thermometer}
                  onChange={(value) => updateParameter('temperature', value)}
                />

                <ParameterSlider
                  label="Pressure"
                  value={parameters.pressure}
                  min={1}
                  max={10}
                  step={0.1}
                  unit=" atm"
                  icon={Gauge}
                  onChange={(value) => updateParameter('pressure', value)}
                />

                <ParameterSlider
                  label="Chemical Ratio"
                  value={parameters.chemicalRatio}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  unit=""
                  icon={FlaskConical}
                  onChange={(value) => updateParameter('chemicalRatio', value)}
                />
              </div>

              {error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}
            </SectionReveal>

            {/* Results Panel */}
            <SectionReveal delayMs={200} className="glass-panel-strong neon-border p-6">
              <h3 className="text-xl font-semibold mb-6 text-foreground">AI Predictions</h3>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : result ? (
                <div className="space-y-6">
                  {/* Main Results */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="metric-card p-4">
                      <div className="text-2xl font-semibold text-primary mb-1">
                        {result.purity}%
                      </div>
                      <div className="text-sm text-muted-foreground">Graphene Purity</div>
                    </div>
                    <div className="metric-card p-4">
                      <div className="text-2xl font-semibold text-accent mb-1">
                        ₹{result.cost_per_kg}
                      </div>
                      <div className="text-sm text-muted-foreground">Cost per kg</div>
                    </div>
                  </div>

                  {/* Temperature Sensitivity */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-foreground flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Temperature Sensitivity (+5%)
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="p-3 bg-white/5 rounded-lg">
                        <div className={`font-semibold ${result.insights.temperature_sensitivity.purity_change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {result.insights.temperature_sensitivity.purity_change > 0 ? '+' : ''}{result.insights.temperature_sensitivity.purity_change}%
                        </div>
                        <div className="text-muted-foreground">Purity Change</div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-lg">
                        <div className={`font-semibold ${result.insights.temperature_sensitivity.cost_change < 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {result.insights.temperature_sensitivity.cost_change > 0 ? '+' : ''}₹{result.insights.temperature_sensitivity.cost_change}
                        </div>
                        <div className="text-muted-foreground">Cost Change</div>
                      </div>
                    </div>
                  </div>

                  {/* Optimization Insights */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-foreground">AI Optimization Insights</h4>
                    <div className="space-y-2 text-sm">
                      <div className="p-3 bg-blue-50/10 rounded-lg border border-blue-200/20">
                        <div className="font-medium text-blue-400">Optimal Pressure</div>
                        <div className="text-muted-foreground text-xs">
                          Current: {result.insights.optimal_pressure.current} atm → Optimal: {result.insights.optimal_pressure.optimal} atm ({result.insights.optimal_pressure.purity_improvement > 0 ? '+' : ''}{result.insights.optimal_pressure.purity_improvement}% purity)
                        </div>
                      </div>
                      <div className="p-3 bg-green-50/10 rounded-lg border border-green-200/20">
                        <div className="font-medium text-green-400">Chemical Ratio Efficiency</div>
                        <div className="text-muted-foreground text-xs">
                          Current: {result.insights.optimal_chemical_ratio.current} → Optimal: {result.insights.optimal_chemical_ratio.optimal} ({result.insights.optimal_chemical_ratio.efficiency_gain > 0 ? '+' : ''}{result.insights.optimal_chemical_ratio.efficiency_gain}% efficiency)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Model Accuracy */}
                  <div className="text-xs text-muted-foreground border-t pt-3">
                    Model Accuracy: Purity R² = {result.model_accuracy.purity_r2}, Cost R² = {result.model_accuracy.cost_r2}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  Adjust parameters to see AI predictions
                </div>
              )}
            </SectionReveal>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DigitalTwinSimulation;
