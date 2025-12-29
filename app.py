# Add these imports at the top
import os
from config import Config
from data_simulator import simulator, start_simulation_loop

from flask import Flask, render_template, jsonify, request, session
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import random
import json
from datetime import datetime, timedelta
import threading
import time
from utils.data_processor import DataProcessor
from utils.alert_system import AlertSystem

# Create Flask app and initialize extensions
app = Flask(__name__)
app.config.from_object(Config)
app.config['SECRET_KEY'] = 'air-quality-secret-key-2024'
app.config['SESSION_TYPE'] = 'filesystem'
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize systems
data_processor = DataProcessor()
alert_system = AlertSystem()

# Start simulation thread when app starts (will be started in main)

# Add these new routes to app.py
@app.route('/alerts')
def alerts_page():
    """Render alerts management page"""
    return render_template('alerts.html')

@app.route('/sensors')
def sensors_page():
    """Render sensor management page"""
    return render_template('sensors.html')

# New API endpoints for alerts page
@app.route('/api/alerts/list')
def get_alerts_list():
    """Get paginated list of alerts"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 25, type=int)
    severity = request.args.get('severity', 'all')
    status = request.args.get('status', 'all')
    
    # Filter alerts
    filtered_alerts = alert_system.alerts
    
    if severity != 'all':
        filtered_alerts = [a for a in filtered_alerts if a['severity'].lower() == severity]
    
    if status != 'all':
        filtered_alerts = [a for a in filtered_alerts if a['status'].lower() == status]
    
    # Paginate
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    paginated_alerts = filtered_alerts[start_idx:end_idx]
    
    return jsonify({
        'alerts': paginated_alerts,
        'total': len(filtered_alerts),
        'page': page,
        'per_page': per_page,
        'total_pages': (len(filtered_alerts) + per_page - 1) // per_page
    })

@app.route('/api/alerts/<int:alert_id>')
def get_alert_details(alert_id):
    """Get detailed information about an alert"""
    alert = next((a for a in alert_system.alerts if a['id'] == alert_id), None)
    if alert:
        return jsonify(alert)
    return jsonify({'error': 'Alert not found'}), 404

@app.route('/api/alerts/<int:alert_id>/update', methods=['POST'])
def update_alert_status(alert_id):
    """Update alert status"""
    data = request.json
    alert = next((a for a in alert_system.alerts if a['id'] == alert_id), None)
    
    if alert:
        alert['status'] = data.get('status', alert['status'])
        alert['assigned_to'] = data.get('assigned_to', alert.get('assigned_to', ''))
        alert['notes'] = data.get('notes', alert.get('notes', ''))
        
        # Emit update via SocketIO
        socketio.emit('alert_updated', alert)
        
        return jsonify({'success': True, 'alert': alert})
    
    return jsonify({'error': 'Alert not found'}), 404

# New API endpoints for sensors page
@app.route('/api/sensors/all')
def get_all_sensors():
    """Get all sensor information"""
    return jsonify(simulator.get_all_sensor_data())

@app.route('/api/sensors/<string:sensor_id>')
def get_sensor_details(sensor_id):
    """Get detailed information about a sensor"""
    sensor_data = simulator.get_all_sensor_data()
    sensor = next((s for s in sensor_data if s['id'] == sensor_id), None)
    
    if sensor:
        # Add historical data
        historical = simulator.get_historical_data(sensor_id, days=7)
        sensor['historical'] = historical
        
        # Add maintenance history
        sensor['maintenance_history'] = [
            {
                'date': (datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d'),
                'type': random.choice(['Calibration', 'Cleaning', 'Battery Replacement', 'Software Update']),
                'status': 'Completed',
                'technician': f'Tech {random.randint(1, 5)}'
            }
            for i in range(random.randint(1, 5))
        ]
        
        return jsonify(sensor)
    
    return jsonify({'error': 'Sensor not found'}), 404

@app.route('/api/sensors/<string:sensor_id>/data')
def get_sensor_data_history(sensor_id):
    """Get historical data for a sensor"""
    days = request.args.get('days', 7, type=int)
    data = simulator.get_historical_data(sensor_id, days)
    return jsonify(data)

@app.route('/api/sensors/add', methods=['POST'])
def add_sensor():
    """Add a new sensor"""
    data = request.json
    
    # Generate sensor ID
    sensor_id = f"SEN{random.randint(100, 999)}"
    
    # Create new sensor
    from data_simulator import Sensor, SensorType, SensorStatus
    sensor = Sensor(
        id=sensor_id,
        name=data['name'],
        type=SensorType(data['type']),
        latitude=data['latitude'],
        longitude=data['longitude'],
        status=SensorStatus.ONLINE,
        zone=data.get('zone', 'residential'),
        manufacturer=data.get('manufacturer', 'Custom'),
        installed_date=datetime.now().isoformat(),
        last_calibration=data.get('last_calibration', datetime.now().isoformat()),
        next_calibration=data.get('next_calibration', (datetime.now() + timedelta(days=30)).isoformat()),
        parameters=data.get('parameters', ['pm25', 'pm10', 'temperature', 'humidity'])
    )
    
    simulator.sensors.append(sensor)
    
    return jsonify({
        'success': True,
        'sensor_id': sensor_id,
        'message': 'Sensor added successfully'
    })

@app.route('/api/sensors/<string:sensor_id>/update', methods=['POST'])
def update_sensor(sensor_id):
    """Update sensor configuration"""
    data = request.json
    
    sensor = next((s for s in simulator.sensors if s.id == sensor_id), None)
    
    if sensor:
        if 'status' in data:
            from data_simulator import SensorStatus
            sensor.status = SensorStatus(data['status'])
        
        if 'next_calibration' in data:
            sensor.next_calibration = data['next_calibration']
        
        return jsonify({'success': True, 'message': 'Sensor updated'})
    
    return jsonify({'error': 'Sensor not found'}), 404

# Analytics endpoints for dashboard
@app.route('/api/analytics/trend')
def get_trend_analytics():
    """Get AQI trend analytics"""
    days = request.args.get('days', 30, type=int)
    city = request.args.get('city', 'all')
    
    # Generate trend data
    trend_data = []
    end_date = datetime.now()
    
    for i in range(days):
        date = (end_date - timedelta(days=i)).strftime('%Y-%m-%d')
        avg_aqi = random.uniform(40, 120)
        
        trend_data.append({
            'date': date,
            'aqi': round(avg_aqi, 1),
            'pm25': round(avg_aqi * 0.5, 1),
            'pm10': round(avg_aqi * 0.75, 1)
        })
    
    trend_data.reverse()
    
    return jsonify(trend_data)

@app.route('/api/analytics/sources')
def get_source_analytics():
    """Get pollution source analytics"""
    sources = {
        'Traffic': random.randint(30, 50),
        'Industrial': random.randint(20, 40),
        'Construction': random.randint(10, 30),
        'Domestic': random.randint(5, 15),
        'Natural': random.randint(2, 10)
    }
    
    return jsonify(sources)

@app.route('/api/analytics/pollutants')
def get_pollutant_analytics():
    """Get pollutant distribution"""
    pollutants = {
        'PM2.5': random.randint(30, 50),
        'PM10': random.randint(20, 40),
        'NO₂': random.randint(10, 25),
        'CO': random.randint(5, 15),
        'O₃': random.randint(3, 12),
        'SO₂': random.randint(2, 8)
    }
    
    return jsonify(pollutants)

# Add WebSocket events
@socketio.on('alert_update')
def handle_alert_update(data):
    """Handle alert updates from client"""
    emit('alert_updated', data, broadcast=True)

@socketio.on('sensor_update')
def handle_sensor_update(data):
    """Handle sensor updates from client"""
    emit('sensor_updated', data, broadcast=True)

# Simulated sensor data
sensors = [
    {'id': 1, 'name': 'Hitech City', 'lat': 17.4474, 'lng': 78.3814, 'aqi': 65, 'status': 'Good'},
    {'id': 2, 'name': 'Gachibowli', 'lat': 17.4401, 'lng': 78.3489, 'aqi': 78, 'status': 'Moderate'},
    {'id': 3, 'name': 'Madhapur', 'lat': 17.4480, 'lng': 78.3918, 'aqi': 85, 'status': 'Moderate'},
    {'id': 4, 'name': 'Jubilee Hills', 'lat': 17.4345, 'lng': 78.4072, 'aqi': 92, 'status': 'Moderate'},
    {'id': 5, 'name': 'Banjara Hills', 'lat': 17.4239, 'lng': 78.4316, 'aqi': 45, 'status': 'Good'},
    {'id': 6, 'name': 'Secunderabad', 'lat': 17.4399, 'lng': 78.4983, 'aqi': 110, 'status': 'Unhealthy'},
    {'id': 7, 'name': 'Kukatpally', 'lat': 17.4849, 'lng': 78.4136, 'aqi': 125, 'status': 'Unhealthy'},
    {'id': 8, 'name': 'LB Nagar', 'lat': 17.3481, 'lng': 78.5575, 'aqi': 88, 'status': 'Moderate'},
]

# Pollution sources
pollution_sources = [
    {'id': 1, 'type': 'construction', 'name': 'New Metro Construction', 'lat': 17.4434, 'lng': 78.3774, 'impact': 'High'},
    {'id': 2, 'type': 'traffic', 'name': 'PVNR Expressway', 'lat': 17.4415, 'lng': 78.3830, 'impact': 'Very High'},
    {'id': 3, 'type': 'industrial', 'name': 'Industrial Area', 'lat': 17.4850, 'lng': 78.4200, 'impact': 'High'},
    {'id': 4, 'type': 'traffic', 'name': 'JNTU Junction', 'lat': 17.4932, 'lng': 78.3914, 'impact': 'Medium'},
]

@app.route('/')
def index():
    """Render main dashboard"""
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    """Render detailed dashboard"""
    return render_template('dashboard.html')

@app.route('/api/sensors')
def get_sensors():
    """Get all sensor data"""
    # Update AQI values randomly for simulation
    for sensor in sensors:
        change = random.randint(-5, 8)
        sensor['aqi'] = max(20, min(250, sensor['aqi'] + change))
        
        # Update status based on AQI
        if sensor['aqi'] <= 50:
            sensor['status'] = 'Good'
            sensor['color'] = '#00e400'
        elif sensor['aqi'] <= 100:
            sensor['status'] = 'Moderate'
            sensor['color'] = '#ffff00'
        elif sensor['aqi'] <= 150:
            sensor['status'] = 'Unhealthy'
            sensor['color'] = '#ff7e00'
        else:
            sensor['status'] = 'Very Unhealthy'
            sensor['color'] = '#ff0000'
            
        sensor['last_updated'] = datetime.now().strftime('%H:%M:%S')
    
    return jsonify({
        'sensors': sensors,
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/pollution_sources')
def get_pollution_sources():
    """Get pollution sources"""
    return jsonify(pollution_sources)

@app.route('/api/aqi_history/<int:sensor_id>')
def get_aqi_history(sensor_id):
    """Get historical AQI data for a sensor"""
    history = []
    base_time = datetime.now()
    
    for i in range(24):
        time_point = base_time - timedelta(hours=i)
        aqi = random.randint(40, 120) + random.randint(-10, 10)
        history.append({
            'time': time_point.strftime('%H:%M'),
            'aqi': aqi,
            'pm25': random.randint(20, 80),
            'pm10': random.randint(40, 120),
            'no2': random.randint(10, 60),
            'co': round(random.uniform(0.5, 2.5), 2)
        })
    
    return jsonify(sorted(history, key=lambda x: x['time']))

@app.route('/api/alerts')
def get_alerts():
    """Get current alerts"""
    alerts = alert_system.check_alerts(sensors)
    return jsonify(alerts)

@app.route('/api/send_alert', methods=['POST'])
def send_alert():
    """Send alert to TGPCB"""
    data = request.json
    alert = {
        'id': len(alert_system.alerts) + 1,
        'type': data['type'],
        'location': data['location'],
        'message': data['message'],
        'severity': data['severity'],
        'timestamp': datetime.now().isoformat(),
        'status': 'Pending'
    }
    
    alert_system.alerts.append(alert)
    
    # Emit real-time alert via SocketIO
    socketio.emit('new_alert', alert)
    
    return jsonify({'success': True, 'alert': alert})

@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('connected', {'data': 'Connected to Air Quality Server'})

@socketio.on('request_update')
def handle_update_request():
    """Handle real-time update requests"""
    emit('sensor_update', {
        'sensors': sensors,
        'timestamp': datetime.now().isoformat()
    })

def background_updates():
    """Background thread for real-time updates"""
    while True:
        time.sleep(5)  # Update every 5 seconds
        socketio.emit('live_data', {
            'sensors': sensors,
            'timestamp': datetime.now().isoformat()
        })

if __name__ == '__main__':
    # Start background thread
    # start the simulator loop
    start_simulation_loop(interval=5)

    # Start background thread
    threading.Thread(target=background_updates, daemon=True).start()

    socketio.run(app, debug=True, port=5000)