from datetime import datetime

class AlertSystem:
    def __init__(self):
        self.alerts = []
        self.thresholds = {
            'Good': 50,
            'Moderate': 100,
            'Unhealthy': 150,
            'Very Unhealthy': 200,
            'Hazardous': 300
        }
    
    def check_alerts(self, sensors):
        """Check sensors for threshold violations"""
        new_alerts = []
        
        for sensor in sensors:
            if sensor['aqi'] > self.thresholds['Unhealthy']:
                alert = self._create_alert(sensor, 'High Pollution Alert')
                new_alerts.append(alert)
                
            elif sensor['aqi'] > self.thresholds['Moderate'] and sensor['aqi'] <= self.thresholds['Unhealthy']:
                alert = self._create_alert(sensor, 'Moderate Pollution Alert')
                new_alerts.append(alert)
        
        # Keep only recent alerts
        self.alerts = (new_alerts + self.alerts)[:20]
        
        return self.alerts
    
    def _create_alert(self, sensor, alert_type):
        """Create alert object"""
        return {
            'id': len(self.alerts) + 1,
            'sensor_id': sensor['id'],
            'sensor_name': sensor['name'],
            'type': alert_type,
            'aqi': sensor['aqi'],
            'status': sensor['status'],
            'location': f"{sensor['lat']:.4f}, {sensor['lng']:.4f}",
            'timestamp': datetime.now().isoformat(),
            'severity': 'High' if sensor['aqi'] > 150 else 'Medium'
        }