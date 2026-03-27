#!/usr/bin/env python3
import sys
import json
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.metrics import r2_score

class ProcessOptimizer:
    def __init__(self):
        self.purity_model = None
        self.cost_model = None
        self.poly_features = PolynomialFeatures(degree=2)
        self._train_models()

    def _train_models(self):
        np.random.seed(42)
        n_samples = 1000
        
        temperature = np.random.uniform(200, 400, n_samples)
        pressure = np.random.uniform(1, 10, n_samples)
        chemical_ratio = np.random.uniform(0.5, 2.0, n_samples)
        
        X = np.column_stack([temperature, pressure, chemical_ratio])
        X_poly = self.poly_features.fit_transform(X)
        
        # Increased input influence and non-linear interaction for better model dynamics
        purity_noise = np.random.normal(0, 1.0, n_samples)
        purity = (
            60
            + temperature * 0.04
            + pressure * 0.5
            + chemical_ratio * 10
            - 0.015 * temperature * chemical_ratio
            + 0.2 * pressure * chemical_ratio
            + purity_noise
        )

        # Keep purity in realistic, non-saturating range but allow meaningful variation
        purity = np.clip(purity, 55, 99)

        cost_noise = np.random.normal(0, 4.0, n_samples)
        cost = (
            60
            + temperature * 0.09
            + pressure * 2.5
            + chemical_ratio * 18
            - 0.2 * pressure
            + cost_noise
        )
        
        self.purity_model = LinearRegression()
        self.cost_model = LinearRegression()
        
        self.purity_model.fit(X_poly, purity)
        self.cost_model.fit(X_poly, cost)
        
        purity_pred = self.purity_model.predict(X_poly)
        cost_pred = self.cost_model.predict(X_poly)
        
        self.purity_r2 = r2_score(purity, purity_pred)
        self.cost_r2 = r2_score(cost, cost_pred)

    def predict(self, temperature, pressure, chemical_ratio):
        X_input = np.array([[temperature, pressure, chemical_ratio]])
        X_input_poly = self.poly_features.transform(X_input)
        
        purity = self.purity_model.predict(X_input_poly)[0]
        cost = self.cost_model.predict(X_input_poly)[0]

        # Keep outputs in realistic range but avoid overclipping small variations
        purity = float(np.clip(purity, 55, 99))
        cost = float(np.clip(cost, 30, 400))

        insights = self._calculate_optimization_insights(temperature, pressure, chemical_ratio, purity, cost)

        return {
            'purity': round(purity, 2),
            'cost_per_kg': round(cost, 2),
            'insights': insights,
            'model_accuracy': {
                'purity_r2': round(self.purity_r2, 3),
                'cost_r2': round(self.cost_r2, 3)
            }
        }

    def _calculate_optimization_insights(self, temp, pressure, chem_ratio, purity, cost):
        insights = {}
        
        temp_change = 5
        temp_new = temp * 1.05
        X_temp = np.array([[temp_new, pressure, chem_ratio]])
        X_temp_poly = self.poly_features.transform(X_temp)
        purity_temp = self.purity_model.predict(X_temp_poly)[0]
        cost_temp = self.cost_model.predict(X_temp_poly)[0]

        base_purity = purity
        base_cost = cost

        purity_temp = float(np.clip(purity_temp, 55, 99))
        cost_temp = float(np.clip(cost_temp, 30, 400))

        insights['temperature_sensitivity'] = {
            'change_percent': temp_change,
            'purity_change': round(purity_temp - base_purity, 2),
            'cost_change': round(cost_temp - base_cost, 2),
            'recommendation': 'Increase' if purity_temp > base_purity else 'Maintain'
        }
        
        pressure_range = np.linspace(1, 10, 50)
        best_purity = 0
        optimal_pressure = pressure
        
        for p in pressure_range:
            X_test = np.array([[temp, p, chem_ratio]])
            X_test_poly = self.poly_features.transform(X_test)
            p_purity = self.purity_model.predict(X_test_poly)[0]
            
            if p_purity > best_purity:
                best_purity = p_purity
                optimal_pressure = p
        
        insights['optimal_pressure'] = {
            'current': round(pressure, 1),
            'optimal': round(optimal_pressure, 1),
            'purity_improvement': round(best_purity - purity, 2)
        }
        
        ratio_range = np.linspace(0.5, 2.0, 50)
        best_efficiency = 0
        optimal_ratio = chem_ratio
        
        for r in ratio_range:
            X_test = np.array([[temp, pressure, r]])
            X_test_poly = self.poly_features.transform(X_test)
            r_purity = self.purity_model.predict(X_test_poly)[0]
            r_cost = self.cost_model.predict(X_test_poly)[0]
            efficiency = r_purity / r_cost if r_cost > 0 else 0
            
            if efficiency > best_efficiency:
                best_efficiency = efficiency
                optimal_ratio = r
        
        insights['optimal_chemical_ratio'] = {
            'current': round(chem_ratio, 2),
            'optimal': round(optimal_ratio, 2),
            'efficiency_gain': round((best_efficiency / (purity / cost)) * 100 - 100, 1)
        }
        
        return insights

def main():
    if len(sys.argv) != 4:
        print(json.dumps({'error': 'Usage: python process_optimizer.py <temperature> <pressure> <chemical_ratio>'}))
        sys.exit(1)
    
    try:
        temperature = float(sys.argv[1])
        pressure = float(sys.argv[2])
        chemical_ratio = float(sys.argv[3])
        
        optimizer = ProcessOptimizer()
        result = optimizer.predict(temperature, pressure, chemical_ratio)
        print(json.dumps(result))
    
    except ValueError as e:
        print(json.dumps({'error': f'Invalid input: {str(e)}'}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({'error': f'Prediction failed: {str(e)}'}))
        sys.exit(1)

if __name__ == '__main__':
    main()
