import os
from datetime import timedelta

class Config:
    """Application configuration"""
    
    # Flask Configuration
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'air-quality-secret-key-2024'
    SESSION_TYPE = 'filesystem'
    PERMANENT_SESSION_LIFETIME = timedelta(hours=24)
    
    # Database Configuration
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///air_quality.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Sensor Network Configuration
    SENSOR_UPDATE_INTERVAL = 5  # seconds
    DATA_RETENTION_DAYS = 30
    MAX_SENSORS_PER_ZONE = 50
    
    # Alert Configuration
    ALERT_THRESHOLDS = {
        'PM2.5': {
            'good': 12,
            'moderate': 35,
            'unhealthy': 55,
            'very_unhealthy': 150,
            'hazardous': 250
        },
        'PM10': {
            'good': 54,
            'moderate': 154,
            'unhealthy': 254,
            'very_unhealthy': 354,
            'hazardous': 424
        },
        'AQI': {
            'good': 50,
            'moderate': 100,
            'unhealthy': 150,
            'very_unhealthy': 200,
            'hazardous': 300
        }
    }
    
    # Notification Configuration
    EMAIL_NOTIFICATIONS = os.environ.get('EMAIL_NOTIFICATIONS', 'False').lower() == 'true'
    SMS_NOTIFICATIONS = os.environ.get('SMS_NOTIFICATIONS', 'False').lower() == 'true'
    
    # API Configuration
    API_RATE_LIMIT = "100 per hour"
    API_VERSION = "v1"
    
    # CORS Configuration
    CORS_ORIGINS = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://tgpcb-airquality.gov.in"
    ]
    
    # Map Configuration
    DEFAULT_MAP_CENTER = [17.3850, 78.4867]  # Hyderabad
    DEFAULT_MAP_ZOOM = 12
    MAP_TILES = {
        'default': 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        'satellite': 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    }
    
    # Data Sources Configuration
    DATA_SOURCES = {
        'satellite': {
            'enabled': True,
            'provider': 'NASA',
            'update_frequency': 'daily'
        },
        'traffic': {
            'enabled': True,
            'provider': 'Google Maps',
            'update_frequency': 'hourly'
        },
        'weather': {
            'enabled': True,
            'provider': 'OpenWeatherMap',
            'update_frequency': 'hourly'
        }
    }
    
    # External API Keys (should be in environment variables in production)
    OPENWEATHER_API_KEY = os.environ.get('OPENWEATHER_API_KEY', '')
    GOOGLE_MAPS_API_KEY = os.environ.get('GOOGLE_MAPS_API_KEY', '')
    SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY', '')
    
    # File Upload Configuration
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB max file size
    UPLOAD_FOLDER = 'uploads/'
    ALLOWED_EXTENSIONS = {'csv', 'json', 'xlsx', 'txt'}
    
    # Logging Configuration
    LOG_LEVEL = 'INFO'
    LOG_FILE = 'air_quality.log'
    
    # Cache Configuration
    CACHE_TYPE = 'simple'
    CACHE_DEFAULT_TIMEOUT = 300
    
    # Sensor Calibration Settings
    CALIBRATION_INTERVAL_DAYS = 30
    DRIFT_THRESHOLD = 0.15  # 15% drift requires recalibration
    
    # Citizen Reporting
    CITIZEN_REPORT_ENABLED = True
    REPORT_VERIFICATION_REQUIRED = False
    MIN_REPORT_CONFIDENCE = 0.7
    
    # Response Teams
    RESPONSE_TEAMS = {
        'team1': {'name': 'Rapid Response Team 1', 'contact': '+91-9876543210'},
        'team2': {'name': 'Industrial Compliance Team', 'contact': '+91-9876543211'},
        'team3': {'name': 'Traffic Management Team', 'contact': '+91-9876543212'},
        'team4': {'name': 'Construction Monitoring Team', 'contact': '+91-9876543213'}
    }
    
    # Performance Monitoring
    MONITORING_ENABLED = True
    METRICS_UPDATE_INTERVAL = 60  # seconds
    PERFORMANCE_THRESHOLDS = {
        'response_time': 60,  # minutes
        'resolution_rate': 0.8,  # 80%
        'sensor_uptime': 0.95  # 95%
    }