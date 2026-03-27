import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ProcessFlow from "@/components/ProcessFlow";
import InputModule, { defaultSimulationInputs, type SimulationInputs } from "@/components/InputModule";
import Footer from "@/components/Footer";
import { runSimulation, type SimulationResults } from "@/lib/simulation";
import { createSavedScenario, getSavedScenarios, persistSavedScenarios, type SavedScenario } from "@/lib/scenario-storage";
import { aiService, dataService } from "@/lib/api-client";
import type { AllMarketData, ApiResponse, InvestmentRecommendationData } from "@/lib/api-types";

const SimulationDashboard = lazy(() => import("@/components/SimulationDashboard"));
const FinancialAnalysis = lazy(() => import("@/components/FinancialAnalysis"));
const MarketIntelligence = lazy(() => import("@/components/MarketIntelligence"));
const AIRecommendation = lazy(() => import("@/components/AIRecommendation"));
const ScenarioComparison = lazy(() => import("@/components/ScenarioComparison"));
const SavedScenarios = lazy(() => import("@/components/SavedScenarios"));
const RegionalViabilityHeatmap = lazy(() => import("@/components/RegionalViabilityHeatmap"));
const PurityGradingCV = lazy(() => import("@/components/PurityGradingCV"));
const DigitalTwinSimulation = lazy(() => import("@/components/DigitalTwinSimulation"));

const SectionFallback = ({ copy = "Loading section..." }: { copy?: string }) => (
  <div className="container mx-auto px-6 py-10">
    <div className="glass-panel mx-auto max-w-6xl p-6 text-center text-sm text-muted-foreground">
      {copy}
    </div>
  </div>
);

const MARKET_AUTO_REFRESH_MS = 15 * 60 * 1000;

const Index = () => {
  const [inputs, setInputs] = useState<SimulationInputs>(defaultSimulationInputs);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [liveMarketData, setLiveMarketData] = useState<AllMarketData | null>(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [liveRecommendation, setLiveRecommendation] = useState<string | null>(null);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);

  useEffect(() => {
    setSavedScenarios(getSavedScenarios());
  }, []);

  const refreshMarketData = useCallback(async () => {
    setMarketLoading(true);
    setMarketError(null);

    try {
      const response = (await dataService.getAllMarketData()) as ApiResponse<AllMarketData>;
      if (response?.success && response?.data) {
        setLiveMarketData(response.data);
        return;
      }

      setMarketError(response?.error || "Failed to load live market data");
    } catch (error) {
      setMarketError(error instanceof Error ? error.message : "Failed to load live market data");
    } finally {
      setMarketLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMarketData();

    const intervalId = setInterval(() => {
      void refreshMarketData();
    }, MARKET_AUTO_REFRESH_MS);

    return () => clearInterval(intervalId);
  }, [refreshMarketData]);

  const results: SimulationResults = useMemo(() => runSimulation(inputs), [inputs]);

  useEffect(() => {
    if (!hasInteracted) return;

    const timer = setTimeout(async () => {
      setRecommendationLoading(true);
      setRecommendationError(null);

      try {
        const response = (await aiService.getInvestmentRecommendation(
          inputs,
          results,
          undefined,
          undefined
        )) as ApiResponse<InvestmentRecommendationData>;
        const liveText = response?.success ? response.data?.recommendation : null;
        setLiveRecommendation(typeof liveText === "string" ? liveText : null);
      } catch (error) {
        setRecommendationError(error instanceof Error ? error.message : "Failed to refresh AI recommendation");
      } finally {
        setRecommendationLoading(false);
      }
    }, 900);

    return () => clearTimeout(timer);
  }, [hasInteracted, inputs, results]);

  const handleInputsChange = (nextInputs: SimulationInputs) => {
    setInputs(nextInputs);
    setHasInteracted(true);
  };

  const handleFocusResults = () => {
    setHasInteracted(true);
    setTimeout(() => {
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleSaveScenario = (name: string) => {
    const nextScenarios = [createSavedScenario(name, inputs), ...savedScenarios].slice(0, 12);
    setSavedScenarios(nextScenarios);
    persistSavedScenarios(nextScenarios);
    setHasInteracted(true);
  };

  const handleLoadScenario = (scenarioId: string) => {
    const selectedScenario = savedScenarios.find((scenario) => scenario.id === scenarioId);
    if (!selectedScenario) return;

    setInputs(selectedScenario.inputs);
    handleFocusResults();
  };

  const handleDeleteScenario = (scenarioId: string) => {
    const nextScenarios = savedScenarios.filter((scenario) => scenario.id !== scenarioId);
    setSavedScenarios(nextScenarios);
    persistSavedScenarios(nextScenarios);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="mesh-bg absolute inset-0 opacity-40" />
        <div className="absolute left-[8%] top-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-[10%] top-[28rem] h-80 w-80 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>
      <Navbar />
      <HeroSection />
      <ProcessFlow />
      <InputModule inputs={inputs} liveResults={results} onInputsChange={handleInputsChange} onFocusResults={handleFocusResults} />
      <Suspense fallback={<SectionFallback copy="Loading digital twin simulation..." />}>
        <DigitalTwinSimulation />
      </Suspense>
      {hasInteracted && (
        <div id="results">
          <Suspense fallback={<SectionFallback copy="Loading saved scenarios..." />}>
            <SavedScenarios
              currentInputs={inputs}
              currentResults={results}
              savedScenarios={savedScenarios}
              onSaveScenario={handleSaveScenario}
              onLoadScenario={handleLoadScenario}
              onDeleteScenario={handleDeleteScenario}
            />
          </Suspense>
          <Suspense fallback={<SectionFallback copy="Loading scenario comparison..." />}>
            <ScenarioComparison currentInputs={inputs} currentResults={results} />
          </Suspense>
          <Suspense fallback={<SectionFallback copy="Loading production analysis..." />}>
            <SimulationDashboard results={results} />
            <FinancialAnalysis results={results} />
          </Suspense>
          <Suspense fallback={<SectionFallback copy="Loading regional analysis..." />}>
            <div className="section-shell">
              <div className="container mx-auto px-6">
                <RegionalViabilityHeatmap inputs={inputs} baselineResults={results} />
              </div>
            </div>
          </Suspense>
        </div>
      )}
      <Suspense fallback={<SectionFallback copy="Loading market intelligence..." />}>
        <MarketIntelligence
          liveData={liveMarketData}
          loading={marketLoading}
          error={marketError}
          onRefresh={refreshMarketData}
          autoRefreshMinutes={15}
        />
      </Suspense>
      {hasInteracted && (
        <Suspense fallback={<SectionFallback copy="Loading recommendation engine..." />}>
          <AIRecommendation
            results={results}
            liveRecommendation={liveRecommendation}
            isLiveLoading={recommendationLoading}
            liveError={recommendationError}
          />
        </Suspense>
      )}
      <Suspense fallback={<SectionFallback copy="Loading purity grading AI..." />}>
        <PurityGradingCV />
      </Suspense>
      <Footer />
    </div>
  );
};

export default Index;
