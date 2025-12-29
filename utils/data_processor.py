import pandas as pd
import numpy as np
from datetime import datetime, timedelta

class DataProcessor:
    def __init__(self):
        self.cache = {}
        
    def calculate_heatmap_data(self, sensors, pollution_sources):
        """Generate heatmap data from sensor readings"""
        heatmap_data = []
        
        for sensor in sensors:
            weight = sensor['aqi'] / 50  # Normalize for heatmap intensity
            heatmap_data.append([
                sensor['lat'],
                sensor['lng'],
                weight
            ])
        
        # Add pollution source hotspots
        for source in pollution_sources:
            impact_map = {'Low': 0.5, 'Medium': 1, 'High': 2, 'Very High': 3}
            weight = impact_map.get(source['impact'], 1)
            heatmap_data.append([
                source['lat'],
                source['lng'],
                weight * 1.5
            ])
        
        return heatmap_data
    
    def predict_aqi(self, sensor_data, weather_data=None):
        """Predict AQI based on historical data"""
        # Simplified prediction model
        recent_trend = self._calculate_trend(sensor_data)
        
        # Base prediction on recent trend
        predicted_aqi = sensor_data[-1]['aqi'] + recent_trend
        
        # Add random variation for simulation
        predicted_aqi += np.random.normal(0, 3)
        
        return max(20, min(300, predicted_aqi))
    
    def _calculate_trend(self, sensor_data):
        """Calculate trend from recent data"""
        if len(sensor_data) < 2:
            return 0
        
        recent = sensor_data[-5:] if len(sensor_data) >= 5 else sensor_data
        values = [point['aqi'] for point in recent]
        
        if len(values) < 2:
            return 0
        
        # Simple linear trend
        x = list(range(len(values)))
        slope = np.polyfit(x, values, 1)[0]
        
        return slope