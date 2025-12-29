class DashboardAnalytics {
    constructor() {
        this.charts = {};
        this.init();
    }
    
    async init() {
        await this.loadData();
        this.initCharts();
        this.initEventListeners();
        this.initDataTables();
    }
    
    async loadData() {
        // Load analytics data
        const [trendData, sourceData, pollutantData] = await Promise.all([
            this.fetchTrendData(),
            this.fetchSourceData(),
            this.fetchPollutantData()
        ]);
        
        this.trendData = trendData;
        this.sourceData = sourceData;
        this.pollutantData = pollutantData;
    }
    
    async fetchTrendData(days = 30, city = 'all') {
        try {
            const response = await fetch(`/api/analytics/trend?days=${days}&city=${city}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to fetch trend data:', error);
            return this.generateMockTrendData(days);
        }
    }
    
    async fetchSourceData() {
        try {
            const response = await fetch('/api/analytics/sources');
            return await response.json();
        } catch (error) {
            console.error('Failed to fetch source data:', error);
            return this.generateMockSourceData();
        }
    }
    
    async fetchPollutantData() {
        try {
            const response = await fetch('/api/analytics/pollutants');
            return await response.json();
        } catch (error) {
            console.error('Failed to fetch pollutant data:', error);
            return this.generateMockPollutantData();
        }
    }
    
    initCharts() {
        this.initTrendChart();
        this.initPollutantChart();
        this.initSourceChart();
        this.initTimeSeriesChart();
        this.initCorrelationMatrix();
    }
    
    initTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        
        const dates = this.trendData.map(d => d.date);
        const aqiData = this.trendData.map(d => d.aqi);
        const pm25Data = this.trendData.map(d => d.pm25);
        
        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [
                    {
                        label: 'AQI',
                        data: aqiData,
                        borderColor: '#4CAF50',
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'PM2.5',
                        data: pm25Data,
                        borderColor: '#2196F3',
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        position: 'top'
                    },
                    annotation: {
                        annotations: {
                            line1: {
                                type: 'line',
                                yMin: 100,
                                yMax: 100,
                                borderColor: '#ff9800',
                                borderWidth: 2,
                                borderDash: [5, 5],
                                label: {
                                    content: 'Moderate Threshold',
                                    enabled: true,
                                    position: 'center'
                                }
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'AQI / PM2.5 (µg/m³)'
                        }
                    }
                }
            }
        });
    }
    
    initPollutantChart() {
        const ctx = document.getElementById('pollutantChart');
        if (!ctx) return;
        
        const labels = Object.keys(this.pollutantData);
        const data = Object.values(this.pollutantData);
        
        this.charts.pollutant = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#4CAF50',
                        '#2196F3',
                        '#9C27B0',
                        '#FF9800',
                        '#00BCD4',
                        '#795548'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'right'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.label}: ${context.raw}%`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    initSourceChart() {
        const ctx = document.getElementById('sourceChart');
        if (!ctx) return;
        
        const labels = Object.keys(this.sourceData);
        const data = Object.values(this.sourceData);
        
        this.charts.source = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Contribution (%)',
                    data: data,
                    backgroundColor: '#FF9800',
                    borderColor: '#F57C00',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        title: {
                            display: true,
                            text: 'Contribution (%)'
                        }
                    }
                }
            }
        });
    }
    
    initTimeSeriesChart() {
        const ctx = document.getElementById('timeSeriesChart');
        if (!ctx) return;
        
        // Generate hourly data for last 24 hours
        const hours = [];
        const aqiData = [];
        
        for (let i = 23; i >= 0; i--) {
            const hour = new Date();
            hour.setHours(hour.getHours() - i);
            hours.push(hour.getHours().toString().padStart(2, '0') + ':00');
            aqiData.push(Math.random() * 100 + 30);
        }
        
        this.charts.timeSeries = new Chart(ctx, {
            type: 'line',
            data: {
                labels: hours,
                datasets: [{
                    label: 'AQI',
                    data: aqiData,
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'AQI'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Time'
                        }
                    }
                }
            }
        });
    }
    
    initCorrelationMatrix() {
        const matrixContainer = document.getElementById('correlationMatrix');
        if (!matrixContainer) return;
        
        const pollutants = ['PM2.5', 'PM10', 'NO₂', 'CO', 'O₃', 'SO₂', 'Temp', 'Humidity'];
        
        let html = '<table class="correlation-table">';
        html += '<tr><th></th>';
        
        // Header row
        pollutants.forEach(p => {
            html += `<th>${p}</th>`;
        });
        html += '</tr>';
        
        // Data rows
        pollutants.forEach((rowPollutant, i) => {
            html += `<tr><th>${rowPollutant}</th>`;
            
            pollutants.forEach((colPollutant, j) => {
                if (i === j) {
                    html += '<td class="diagonal">1.0</td>';
                } else {
                    const correlation = (Math.random() * 0.8 + 0.2).toFixed(2);
                    const color = this.getCorrelationColor(correlation);
                    html += `<td style="background: ${color}">${correlation}</td>`;
                }
            });
            
            html += '</tr>';
        });
        
        html += '</table>';
        matrixContainer.innerHTML = html;
    }
    
    getCorrelationColor(correlation) {
        const value = parseFloat(correlation);
        
        if (value >= 0.8) return '#4CAF50';
        if (value >= 0.6) return '#8BC34A';
        if (value >= 0.4) return '#CDDC39';
        if (value >= 0.2) return '#FFEB3B';
        if (value >= 0) return '#FFC107';
        if (value >= -0.2) return '#FF9800';
        if (value >= -0.4) return '#FF5722';
        if (value >= -0.6) return '#E91E63';
        return '#9C27B0';
    }
    
    initEventListeners() {
        // Trend city selector
        const trendCity = document.getElementById('trendCity');
        if (trendCity) {
            trendCity.addEventListener('change', async (e) => {
                this.trendData = await this.fetchTrendData(30, e.target.value);
                this.charts.trend.data.labels = this.trendData.map(d => d.date);
                this.charts.trend.data.datasets[0].data = this.trendData.map(d => d.aqi);
                this.charts.trend.data.datasets[1].data = this.trendData.map(d => d.pm25);
                this.charts.trend.update();
            });
        }
        
        // Time range buttons
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const range = e.currentTarget.dataset.range;
                
                document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                this.updateTimeSeriesChart(range);
            });
        });
        
        // Date picker
        const datePicker = document.getElementById('datePicker');
        if (datePicker) {
            datePicker.addEventListener('change', (e) => {
                this.updateDashboardForDate(e.target.value);
            });
        }
        
        // Export buttons
        document.querySelectorAll('.btn-export-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const format = e.currentTarget.dataset.format;
                this.exportData(format);
            });
        });
        
        // Metric period selector
        const metricPeriod = document.getElementById('metricPeriod');
        if (metricPeriod) {
            metricPeriod.addEventListener('change', (e) => {
                this.updateMetrics(e.target.value);
            });
        }
    }
    
    initDataTables() {
        this.initZoneTable();
    }
    
    initZoneTable() {
        const tbody = document.getElementById('zoneTableBody');
        if (!tbody) return;
        
        const zones = [
            { name: 'Hitech City', aqi: 65, pm25: 42, pm10: 78, no2: 28, co: 1.2, status: 'Good', trend: 'down' },
            { name: 'Gachibowli', aqi: 78, pm25: 48, pm10: 82, no2: 32, co: 1.4, status: 'Moderate', trend: 'stable' },
            { name: 'Madhapur', aqi: 85, pm25: 52, pm10: 88, no2: 35, co: 1.5, status: 'Moderate', trend: 'up' },
            { name: 'Kukatpally', aqi: 112, pm25: 68, pm10: 105, no2: 48, co: 2.1, status: 'Unhealthy', trend: 'up' },
            { name: 'Secunderabad', aqi: 95, pm25: 58, pm10: 92, no2: 38, co: 1.7, status: 'Moderate', trend: 'down' },
            { name: 'Jubilee Hills', aqi: 72, pm25: 45, pm10: 75, no2: 30, co: 1.3, status: 'Moderate', trend: 'stable' },
            { name: 'Uppal', aqi: 105, pm25: 62, pm10: 98, no2: 42, co: 1.9, status: 'Unhealthy', trend: 'up' },
            { name: 'LB Nagar', aqi: 88, pm25: 55, pm10: 85, no2: 36, co: 1.6, status: 'Moderate', trend: 'stable' }
        ];
        
        tbody.innerHTML = zones.map(zone => `
            <tr>
                <td><strong>${zone.name}</strong></td>
                <td>
                    <div class="aqi-value" style="color: ${this.getAQIColor(zone.aqi)}">
                        ${zone.aqi}
                    </div>
                </td>
                <td>${zone.pm25} µg/m³</td>
                <td>${zone.pm10} µg/m³</td>
                <td>${zone.no2} µg/m³</td>
                <td>${zone.co} ppm</td>
                <td>
                    <span class="status-badge status-${zone.status.toLowerCase()}">
                        ${zone.status}
                    </span>
                </td>
                <td>
                    <div class="trend-indicator trend-${zone.trend}">
                        <i class="fas fa-arrow-${zone.trend}"></i>
                    </div>
                </td>
            </tr>
        `).join('');
    }
    
    updateTimeSeriesChart(range) {
        let hours = [];
        let aqiData = [];
        
        switch (range) {
            case '24h':
                for (let i = 23; i >= 0; i--) {
                    const hour = new Date();
                    hour.setHours(hour.getHours() - i);
                    hours.push(hour.getHours().toString().padStart(2, '0') + ':00');
                    aqiData.push(Math.random() * 100 + 30);
                }
                break;
            case '7d':
                for (let i = 6; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    hours.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
                    aqiData.push(Math.random() * 100 + 40);
                }
                break;
            case '30d':
                for (let i = 29; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    hours.push(date.getDate().toString());
                    aqiData.push(Math.random() * 100 + 50);
                }
                break;
        }
        
        this.charts.timeSeries.data.labels = hours;
        this.charts.timeSeries.data.datasets[0].data = aqiData;
        this.charts.timeSeries.update();
    }
    
    updateDashboardForDate(date) {
        console.log('Updating dashboard for date:', date);
        // In a real application, this would fetch data for the selected date
        this.showToast(`Dashboard updated for ${date}`, 'success');
    }
    
    updateMetrics(period) {
        const metrics = {
            daily: { compliance: 94.2, responseTime: 42, resolution: 88.5, reports: 156 },
            weekly: { compliance: 92.8, responseTime: 45, resolution: 85.2, reports: 324 },
            monthly: { compliance: 91.5, responseTime: 48, resolution: 82.7, reports: 892 }
        };
        
        const data = metrics[period];
        
        // Update metric cards
        document.querySelectorAll('.metric-card')[0].querySelector('.metric-value').textContent = data.compliance + '%';
        document.querySelectorAll('.metric-card')[1].querySelector('.metric-value').textContent = data.responseTime + ' min';
        document.querySelectorAll('.metric-card')[2].querySelector('.metric-value').textContent = data.resolution + '%';
        document.querySelectorAll('.metric-card')[3].querySelector('.metric-value').textContent = data.reports;
    }
    
    exportData(format) {
        switch (format) {
            case 'csv':
                this.exportCSV();
                break;
            case 'pdf':
                this.showToast('PDF report generation started', 'info');
                // In real app, this would generate PDF
                setTimeout(() => {
                    this.showToast('PDF report generated successfully', 'success');
                }, 2000);
                break;
            case 'excel':
                this.showToast('Excel export started', 'info');
                setTimeout(() => {
                    this.showToast('Excel file downloaded', 'success');
                }, 1500);
                break;
            case 'api':
                this.showAPIKeyModal();
                break;
        }
    }
    
    exportCSV() {
        // Create CSV content from current data
        const headers = ['Date', 'AQI', 'PM2.5', 'PM10', 'NO₂', 'CO'];
        const rows = this.trendData.map(d => [
            d.date,
            d.aqi,
            d.pm25,
            d.pm10,
            d.no2 || 'N/A',
            d.co || 'N/A'
        ]);
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        // Trigger download
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aqi_data_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.showToast('CSV file downloaded', 'success');
    }
    
    showAPIKeyModal() {
        const apiKey = 'API_' + Math.random().toString(36).substr(2, 16).toUpperCase();
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-key"></i> API Key Generated</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Your API key has been generated. Keep this key secure and do not share it.</p>
                    <div class="api-key-display">
                        <code>${apiKey}</code>
                        <button class="btn-copy" onclick="navigator.clipboard.writeText('${apiKey}')">
                            <i class="fas fa-copy"></i> Copy
                        </button>
                    </div>
                    <div class="api-docs">
                        <h4>API Documentation:</h4>
                        <ul>
                            <li><code>GET /api/v1/sensors</code> - Get all sensors</li>
                            <li><code>GET /api/v1/sensors/{id}</code> - Get sensor data</li>
                            <li><code>GET /api/v1/alerts</code> - Get alerts</li>
                            <li><code>GET /api/v1/analytics/trend</code> - Get trend data</li>
                        </ul>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-primary" onclick="this.closest('.modal').remove()">
                        Close
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'flex';
        
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    getAQIColor(aqi) {
        if (aqi <= 50) return '#00e400';
        if (aqi <= 100) return '#ffff00';
        if (aqi <= 150) return '#ff7e00';
        if (aqi <= 200) return '#ff0000';
        return '#8f3f97';
    }
    
    generateMockTrendData(days) {
        const data = [];
        const endDate = new Date();
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(endDate);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            
            data.push({
                date: dateStr,
                aqi: Math.random() * 100 + 30,
                pm25: Math.random() * 60 + 15,
                pm10: Math.random() * 80 + 30,
                no2: Math.random() * 40 + 10,
                co: Math.random() * 1.5 + 0.5
            });
        }
        
        return data;
    }
    
    generateMockSourceData() {
        return {
            'Traffic': 45,
            'Industrial': 28,
            'Construction': 15,
            'Domestic': 8,
            'Natural': 4
        };
    }
    
    generateMockPollutantData() {
        return {
            'PM2.5': 38,
            'PM10': 25,
            'NO₂': 18,
            'CO': 12,
            'O₃': 5,
            'SO₂': 2
        };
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
    
    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            warning: 'exclamation-triangle',
            error: 'times-circle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
}

// Initialize dashboard analytics
let dashboardAnalytics;

document.addEventListener('DOMContentLoaded', () => {
    dashboardAnalytics = new DashboardAnalytics();
});