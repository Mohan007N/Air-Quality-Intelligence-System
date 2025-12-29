class AirQualitySystem {
    constructor() {
        this.socket = null;
        this.sensors = [];
        this.alerts = [];
        this.pollutionSources = [];
        this.currentAQI = 85;
        this.connected = false;
        
        this.init();
    }
    
    async init() {
        // Initialize Socket.IO connection
        this.connectSocket();
        
        // Load initial data
        await this.loadSensors();
        await this.loadPollutionSources();
        await this.loadAlerts();
        
        // Initialize event listeners
        this.initEventListeners();
        
        // Start periodic updates
        this.startUpdates();
        
        console.log('Air Quality System initialized');
    }
    
    connectSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.connected = true;
            console.log('Connected to server');
            this.showToast('Connected to live data feed', 'success');
        });
        
        this.socket.on('live_data', (data) => {
            this.updateLiveData(data);
        });
        
        this.socket.on('new_alert', (alert) => {
            this.handleNewAlert(alert);
        });
        
        this.socket.on('disconnect', () => {
            this.connected = false;
            console.log('Disconnected from server');
            this.showToast('Connection lost. Attempting to reconnect...', 'warning');
        });
    }
    
    async loadSensors() {
        try {
            const response = await fetch('/api/sensors');
            const data = await response.json();
            this.sensors = data.sensors;
            this.renderSensors();
            this.updateStats();
        } catch (error) {
            console.error('Failed to load sensors:', error);
            this.showToast('Failed to load sensor data', 'error');
        }
    }
    
    async loadPollutionSources() {
        try {
            const response = await fetch('/api/pollution_sources');
            this.pollutionSources = await response.json();
            this.renderPollutionSources();
        } catch (error) {
            console.error('Failed to load pollution sources:', error);
        }
    }
    
    async loadAlerts() {
        try {
            const response = await fetch('/api/alerts');
            this.alerts = await response.json();
            this.renderAlerts();
        } catch (error) {
            console.error('Failed to load alerts:', error);
        }
    }
    
    updateLiveData(data) {
        this.sensors = data.sensors;
        this.renderSensors();
        this.updateStats();
        this.updateLastUpdate();
    }
    
    handleNewAlert(alert) {
        this.alerts.unshift(alert);
        this.renderAlerts();
        
        // Show notification
        this.showNotification(alert);
    }
    
    renderSensors() {
        const container = document.getElementById('sensorsList');
        if (!container) return;
        
        container.innerHTML = this.sensors.map(sensor => `
            <div class="sensor-item" data-id="${sensor.id}">
                <div class="sensor-icon" style="background: ${sensor.color || '#4CAF50'}">
                    <i class="fas fa-microchip"></i>
                </div>
                <div class="sensor-info">
                    <h4>${sensor.name}</h4>
                    <div class="sensor-meta">
                        <span class="sensor-status ${sensor.status.toLowerCase().replace(' ', '-')}">
                            ${sensor.status}
                        </span>
                        <span class="sensor-time">${sensor.last_updated || '--:--:--'}</span>
                    </div>
                </div>
                <div class="sensor-value" style="color: ${sensor.color}">
                    ${sensor.aqi}
                    <div class="sensor-aqi">AQI</div>
                </div>
            </div>
        `).join('');
    }
    
    renderPollutionSources() {
        const container = document.getElementById('sourcesList');
        if (!container) return;
        
        container.innerHTML = this.pollutionSources.map(source => `
            <div class="source-item" data-id="${source.id}">
                <div class="source-icon ${source.type}">
                    <i class="${this.getSourceIcon(source.type)}"></i>
                </div>
                <div class="source-info">
                    <h4>${source.name}</h4>
                    <p>${source.type.charAt(0).toUpperCase() + source.type.slice(1)} Source</p>
                </div>
                <div class="source-impact ${source.impact.toLowerCase().replace(' ', '-')}">
                    ${source.impact}
                </div>
            </div>
        `).join('');
    }
    
    renderAlerts() {
        const container = document.getElementById('alertsList');
        const countElement = document.getElementById('alertCount');
        
        if (!container) return;
        
        container.innerHTML = this.alerts.map(alert => `
            <div class="alert-item">
                <div class="alert-icon ${alert.severity.toLowerCase()}">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="alert-content">
                    <div class="alert-title">${alert.type}</div>
                    <div class="alert-meta">
                        <span>${alert.sensor_name || alert.location}</span>
                        <span class="alert-time">
                            <i class="far fa-clock"></i>
                            ${this.formatTime(alert.timestamp)}
                        </span>
                    </div>
                </div>
            </div>
        `).join('');
        
        if (countElement) {
            countElement.textContent = this.alerts.length;
        }
    }
    
    updateStats() {
        // Update average AQI
        const avgAQI = Math.round(this.sensors.reduce((sum, sensor) => sum + sensor.aqi, 0) / this.sensors.length);
        document.getElementById('avgAQI').textContent = avgAQI;
        
        // Update active sensors count
        document.getElementById('activeSensors').textContent = this.sensors.length;
        
        // Update active alerts count
        document.getElementById('activeAlerts').textContent = this.alerts.length;
        
        // Update current AQI
        this.currentAQI = avgAQI;
        this.updateGauge(avgAQI);
        this.updateAQIStatus(avgAQI);
    }
    
    updateGauge(aqi) {
        const needle = document.getElementById('gaugeNeedle');
        const valueElement = document.getElementById('currentAQI');
        
        if (needle && valueElement) {
            // AQI scale: 0-300
            const angle = (aqi / 300) * 180 - 90; // -90 to 90 degrees
            needle.style.transform = `translateX(-50%) rotate(${angle}deg)`;
            valueElement.textContent = aqi;
        }
    }
    
    updateAQIStatus(aqi) {
        const statusElement = document.getElementById('aqiStatus');
        if (!statusElement) return;
        
        let status = 'Good';
        let className = 'good';
        
        if (aqi > 150) {
            status = 'Very Unhealthy';
            className = 'very-unhealthy';
        } else if (aqi > 100) {
            status = 'Unhealthy';
            className = 'unhealthy';
        } else if (aqi > 50) {
            status = 'Moderate';
            className = 'moderate';
        }
        
        statusElement.innerHTML = `<span class="status-badge ${className}">${status}</span>`;
    }
    
    updateLastUpdate() {
        const element = document.getElementById('lastUpdate');
        if (element) {
            const now = new Date();
            element.textContent = now.toLocaleTimeString();
        }
    }
    
    getSourceIcon(type) {
        const icons = {
            construction: 'fas fa-hard-hat',
            traffic: 'fas fa-car',
            industrial: 'fas fa-industry',
            waste: 'fas fa-trash',
            other: 'fas fa-exclamation-circle'
        };
        return icons[type] || 'fas fa-question-circle';
    }
    
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
        return date.toLocaleDateString();
    }
    
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas fa-${this.getToastIcon(type)}"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
    
    showNotification(alert) {
        if (Notification.permission === 'granted') {
            new Notification('Air Quality Alert', {
                body: `${alert.type} at ${alert.location}`,
                icon: '/static/images/alert-icon.png'
            });
        }
    }
    
    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            warning: 'exclamation-triangle',
            error: 'times-circle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
    
    initEventListeners() {
        // Report button
        const reportBtn = document.getElementById('reportBtn');
        const reportModal = document.getElementById('reportModal');
        const modalClose = reportModal.querySelector('.modal-close');
        const severityButtons = reportModal.querySelectorAll('.severity-btn');
        const reportForm = document.getElementById('reportForm');
        
        if (reportBtn) {
            reportBtn.addEventListener('click', () => {
                reportModal.style.display = 'flex';
            });
        }
        
        if (modalClose) {
            modalClose.addEventListener('click', () => {
                reportModal.style.display = 'none';
            });
        }
        
        // Close modal when clicking outside
        reportModal.addEventListener('click', (e) => {
            if (e.target === reportModal) {
                reportModal.style.display = 'none';
            }
        });
        
        // Severity buttons
        severityButtons.forEach(button => {
            button.addEventListener('click', () => {
                severityButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
            });
        });
        
        // Report form submission
        if (reportForm) {
            reportForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const type = document.getElementById('incidentType').value;
                const location = document.getElementById('location').value;
                const description = document.getElementById('description').value;
                const severity = reportModal.querySelector('.severity-btn.active').dataset.severity;
                
                try {
                    const response = await fetch('/api/send_alert', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            type: `Citizen Report: ${type}`,
                            location: location,
                            message: description,
                            severity: severity.charAt(0).toUpperCase() + severity.slice(1)
                        })
                    });
                    
                    if (response.ok) {
                        this.showToast('Alert sent to TGPCB successfully!', 'success');
                        reportModal.style.display = 'none';
                        reportForm.reset();
                    }
                } catch (error) {
                    console.error('Failed to send alert:', error);
                    this.showToast('Failed to send alert', 'error');
                }
            });
        }
        
        // Refresh sensors button
        const refreshBtn = document.getElementById('refreshSensors');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadSensors();
                refreshBtn.style.transform = 'rotate(360deg)';
                setTimeout(() => {
                    refreshBtn.style.transform = 'rotate(0deg)';
                }, 300);
            });
        }
        
        // Sensor select for chart
        const sensorSelect = document.getElementById('sensorSelect');
        if (sensorSelect) {
            sensorSelect.addEventListener('change', (e) => {
                this.loadChartData(e.target.value);
            });
        }
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
    
    async loadChartData(sensorId) {
        try {
            const response = await fetch(`/api/aqi_history/${sensorId}`);
            const data = await response.json();
            
            this.renderChart(data);
        } catch (error) {
            console.error('Failed to load chart data:', error);
        }
    }
    
    renderChart(data) {
        const ctx = document.getElementById('aqiChart');
        if (!ctx) return;
        
        // Destroy existing chart if it exists
        if (this.chartInstance) {
            this.chartInstance.destroy();
        }
        
        const labels = data.map(item => item.time);
        const aqiData = data.map(item => item.aqi);
        
        this.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.reverse(),
                datasets: [{
                    label: 'AQI Index',
                    data: aqiData.reverse(),
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#4CAF50',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: function(value) {
                                return value;
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'nearest'
                }
            }
        });
    }
    
    startUpdates() {
        // Request updates every 10 seconds
        setInterval(() => {
            if (this.socket && this.connected) {
                this.socket.emit('request_update');
            }
        }, 10000);
        
        // Load chart data initially
        setTimeout(() => {
            this.loadChartData(1);
        }, 1000);
    }
}

// Initialize the system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.airQualitySystem = new AirQualitySystem();
});