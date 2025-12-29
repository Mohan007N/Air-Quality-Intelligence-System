class AirQualityMap {
    constructor() {
        this.map = null;
        this.heatmapLayer = null;
        this.sensorMarkers = [];
        this.sourceMarkers = [];
        this.heatmapData = [];
        this.activeLayer = 'heatmap';
        
        this.init();
    }
    
    init() {
        this.initMap();
        this.initLayers();
        this.initControls();
        
        // Load initial data
        this.loadData();
    }
    
    initMap() {
        // Center on Hyderabad
        this.map = L.map('map').setView([17.3850, 78.4867], 12);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(this.map);
        
        // Add satellite layer option
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri',
            maxZoom: 18
        });
    }
    
    initLayers() {
        // Initialize heatmap layer
        this.heatmapLayer = L.layerGroup().addTo(this.map);
        
        // Initialize sensor markers layer
        this.sensorLayer = L.layerGroup();
        
        // Initialize source markers layer
        this.sourceLayer = L.layerGroup();
    }
    
    initControls() {
        // Layer control buttons
        const buttons = document.querySelectorAll('.btn-control');
        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                const layer = e.currentTarget.dataset.layer;
                this.switchLayer(layer);
                
                // Update button states
                buttons.forEach(btn => btn.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });
    }
    
    async loadData() {
        try {
            // Load sensors
            const sensorsResponse = await fetch('/api/sensors');
            const sensorsData = await sensorsResponse.json();
            this.sensors = sensorsData.sensors;
            
            // Load pollution sources
            const sourcesResponse = await fetch('/api/pollution_sources');
            this.sources = await sourcesResponse.json();
            
            // Generate heatmap data
            this.generateHeatmapData();
            
            // Update map
            this.updateMap();
        } catch (error) {
            console.error('Failed to load map data:', error);
        }
    }
    
    generateHeatmapData() {
        this.heatmapData = [];
        
        // Add sensor data points
        this.sensors.forEach(sensor => {
            const intensity = sensor.aqi / 200; // Normalize for heatmap
            this.heatmapData.push([
                sensor.lat,
                sensor.lng,
                intensity
            ]);
        });
        
        // Add pollution source hotspots
        this.sources.forEach(source => {
            const impactMap = { 'Low': 0.5, 'Medium': 1, 'High': 1.5, 'Very High': 2 };
            const intensity = impactMap[source.impact] || 1;
            this.heatmapData.push([
                source.lat,
                source.lng,
                intensity
            ]);
        });
    }
    
    updateMap() {
        // Clear existing layers
        this.heatmapLayer.clearLayers();
        this.sensorLayer.clearLayers();
        this.sourceLayer.clearLayers();
        
        // Add heatmap if active
        if (this.activeLayer === 'heatmap') {
            this.addHeatmap();
        }
        
        // Add sensors if active
        if (this.activeLayer === 'sensors' || this.activeLayer === 'heatmap') {
            this.addSensorMarkers();
        }
        
        // Add sources if active
        if (this.activeLayer === 'sources') {
            this.addSourceMarkers();
        }
    }
    
    addHeatmap() {
        // Create custom heatmap using circles (simplified)
        this.heatmapData.forEach(point => {
            const [lat, lng, intensity] = point;
            const radius = intensity * 1000; // Scale radius based on intensity
            const color = this.getHeatmapColor(intensity);
            
            L.circle([lat, lng], {
                radius: radius,
                fillColor: color,
                color: 'transparent',
                fillOpacity: 0.3,
                weight: 0
            }).addTo(this.heatmapLayer);
        });
    }
    
    addSensorMarkers() {
        this.sensors.forEach(sensor => {
            // Create custom icon based on AQI
            const icon = this.createSensorIcon(sensor);
            
            // Create marker
            const marker = L.marker([sensor.lat, sensor.lng], { icon: icon })
                .addTo(this.sensorLayer);
            
            // Add popup
            const popupContent = `
                <div class="map-popup">
                    <h3>${sensor.name}</h3>
                    <div class="popup-stats">
                        <div class="popup-stat">
                            <span class="stat-label">AQI:</span>
                            <span class="stat-value" style="color: ${sensor.color}">${sensor.aqi}</span>
                        </div>
                        <div class="popup-stat">
                            <span class="stat-label">Status:</span>
                            <span class="stat-badge ${sensor.status.toLowerCase().replace(' ', '-')}">
                                ${sensor.status}
                            </span>
                        </div>
                        <div class="popup-stat">
                            <span class="stat-label">Updated:</span>
                            <span class="stat-time">${sensor.last_updated}</span>
                        </div>
                    </div>
                    <button class="btn-view-details" data-id="${sensor.id}">
                        View Details
                    </button>
                </div>
            `;
            
            marker.bindPopup(popupContent);
            
            // Store reference
            this.sensorMarkers.push(marker);
        });
        
        // Add sensor layer to map
        this.sensorLayer.addTo(this.map);
    }
    
    addSourceMarkers() {
        this.sources.forEach(source => {
            // Create custom icon based on type
            const icon = this.createSourceIcon(source);
            
            // Create marker
            const marker = L.marker([source.lat, source.lng], { icon: icon })
                .addTo(this.sourceLayer);
            
            // Add popup
            const popupContent = `
                <div class="map-popup">
                    <h3>${source.name}</h3>
                    <div class="popup-stats">
                        <div class="popup-stat">
                            <span class="stat-label">Type:</span>
                            <span class="stat-value">${source.type}</span>
                        </div>
                        <div class="popup-stat">
                            <span class="stat-label">Impact:</span>
                            <span class="stat-badge impact-${source.impact.toLowerCase().replace(' ', '-')}">
                                ${source.impact}
                            </span>
                        </div>
                        <div class="popup-stat">
                            <span class="stat-label">Coordinates:</span>
                            <span class="stat-coords">${source.lat.toFixed(4)}, ${source.lng.toFixed(4)}</span>
                        </div>
                    </div>
                    <button class="btn-report-source" data-id="${source.id}">
                        Report Issue
                    </button>
                </div>
            `;
            
            marker.bindPopup(popupContent);
            
            // Store reference
            this.sourceMarkers.push(marker);
        });
        
        // Add source layer to map
        this.sourceLayer.addTo(this.map);
    }
    
    createSensorIcon(sensor) {
        // Create a colored circle based on AQI
        const color = sensor.color || '#4CAF50';
        const size = 32;
        
        const iconHtml = `
            <div style="
                width: ${size}px;
                height: ${size}px;
                background: ${color};
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 5px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: 12px;
            ">
                ${sensor.aqi}
            </div>
        `;
        
        return L.divIcon({
            html: iconHtml,
            className: 'sensor-icon',
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
        });
    }
    
    createSourceIcon(source) {
        // Choose icon based on type
        const icons = {
            construction: { color: '#FF9800', icon: '🏗️' },
            traffic: { color: '#F44336', icon: '🚗' },
            industrial: { color: '#9C27B0', icon: '🏭' },
            waste: { color: '#795548', icon: '🗑️' }
        };
        
        const config = icons[source.type] || { color: '#607D8B', icon: '📍' };
        const size = 36;
        
        const iconHtml = `
            <div style="
                width: ${size}px;
                height: ${size}px;
                background: ${config.color};
                border-radius: 8px;
                border: 3px solid white;
                box-shadow: 0 2px 5px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 18px;
                font-weight: bold;
            ">
                ${config.icon}
            </div>
        `;
        
        return L.divIcon({
            html: iconHtml,
            className: 'source-icon',
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
        });
    }
    
    getHeatmapColor(intensity) {
        // Gradient from green to red based on intensity
        if (intensity < 0.25) return '#00e400'; // Good
        if (intensity < 0.5) return '#ffff00'; // Moderate
        if (intensity < 0.75) return '#ff7e00'; // Unhealthy
        if (intensity < 1) return '#ff0000'; // Very Unhealthy
        return '#8f3f97'; // Hazardous
    }
    
    switchLayer(layer) {
        this.activeLayer = layer;
        
        // Remove all layers
        this.map.removeLayer(this.heatmapLayer);
        this.map.removeLayer(this.sensorLayer);
        this.map.removeLayer(this.sourceLayer);
        
        // Add selected layers
        if (layer === 'heatmap') {
            this.heatmapLayer.addTo(this.map);
            this.sensorLayer.addTo(this.map);
        } else if (layer === 'sensors') {
            this.sensorLayer.addTo(this.map);
        } else if (layer === 'sources') {
            this.sourceLayer.addTo(this.map);
        }
    }
    
    updateSensorData(sensors) {
        this.sensors = sensors;
        this.generateHeatmapData();
        this.updateMap();
    }
}

// Initialize map when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.airQualityMap = new AirQualityMap();
    
    // Update map when new data arrives
    if (window.airQualitySystem) {
        window.airQualitySystem.socket.on('live_data', (data) => {
            if (window.airQualityMap) {
                window.airQualityMap.updateSensorData(data.sensors);
            }
        });
    }
});