class AlertManager {
    constructor() {
        this.alerts = [];
        this.currentPage = 1;
        this.itemsPerPage = 25;
        this.totalPages = 1;
        this.filters = {
            severity: 'all',
            status: 'all',
            timeRange: '7d'
        };
        
        this.init();
    }
    
    async init() {
        await this.loadAlerts();
        this.initEventListeners();
        this.initCharts();
        this.loadResponseTeams();
    }
    
    async loadAlerts() {
        try {
            const response = await fetch(`/api/alerts/list?page=${this.currentPage}&per_page=${this.itemsPerPage}&severity=${this.filters.severity}&status=${this.filters.status}`);
            const data = await response.json();
            
            this.alerts = data.alerts;
            this.totalPages = data.total_pages;
            
            this.updateAlertTable();
            this.updatePagination();
            this.updateStats();
        } catch (error) {
            console.error('Failed to load alerts:', error);
            this.showToast('Failed to load alerts', 'error');
        }
    }
    
    updateAlertTable() {
        const tbody = document.getElementById('alertsTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = this.alerts.map(alert => `
            <tr data-alert-id="${alert.id}">
                <td>${alert.id}</td>
                <td>
                    <span class="severity-badge severity-${alert.severity.toLowerCase()}">
                        ${alert.severity}
                    </span>
                </td>
                <td>${alert.type}</td>
                <td>${alert.location}</td>
                <td>
                    <div class="aqi-value" style="color: ${this.getAQIColor(alert.aqi)}">
                        ${alert.aqi}
                    </div>
                </td>
                <td>${alert.reported_by || 'System'}</td>
                <td>${this.formatDateTime(alert.timestamp)}</td>
                <td>
                    <span class="status-badge status-${alert.status.toLowerCase()}">
                        ${alert.status}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-view" onclick="alertManager.viewAlertDetails(${alert.id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn-action btn-assign" onclick="alertManager.assignAlert(${alert.id})">
                            <i class="fas fa-user-plus"></i> Assign
                        </button>
                        <button class="btn-action btn-resolve" onclick="alertManager.resolveAlert(${alert.id})">
                            <i class="fas fa-check"></i> Resolve
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }
    
    updatePagination() {
        document.getElementById('currentPage').textContent = this.currentPage;
        document.getElementById('totalPages').textContent = this.totalPages;
        
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        
        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = this.currentPage >= this.totalPages;
    }
    
    updateStats() {
        const activeAlerts = this.alerts.filter(a => a.status.toLowerCase() === 'active').length;
        const pendingAlerts = this.alerts.filter(a => a.status.toLowerCase() === 'pending').length;
        const resolvedAlerts = this.alerts.filter(a => a.status.toLowerCase() === 'resolved').length;
        
        document.getElementById('activeAlertsCount').textContent = activeAlerts;
        document.getElementById('pendingAlertsCount').textContent = pendingAlerts;
        document.getElementById('resolvedAlertsCount').textContent = resolvedAlerts;
    }
    
    initEventListeners() {
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const severity = e.currentTarget.dataset.severity;
                this.filters.severity = severity;
                
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                this.currentPage = 1;
                this.loadAlerts();
            });
        });
        
        // Status filter
        document.querySelectorAll('[data-status]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const status = e.currentTarget.dataset.status;
                this.filters.status = status;
                
                document.querySelectorAll('[data-status]').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                this.currentPage = 1;
                this.loadAlerts();
            });
        });
        
        // Time range
        document.getElementById('timeRange').addEventListener('change', (e) => {
            this.filters.timeRange = e.target.value;
            this.loadAlerts();
        });
        
        // Search
        document.getElementById('alertSearch').addEventListener('input', (e) => {
            this.searchAlerts(e.target.value);
        });
        
        // Sort
        document.getElementById('sortAlerts').addEventListener('change', (e) => {
            this.sortAlerts(e.target.value);
        });
        
        // Items per page
        document.getElementById('itemsPerPage').addEventListener('change', (e) => {
            this.itemsPerPage = parseInt(e.target.value);
            this.currentPage = 1;
            this.loadAlerts();
        });
        
        // Pagination
        document.getElementById('prevPage').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadAlerts();
            }
        });
        
        document.getElementById('nextPage').addEventListener('click', () => {
            if (this.currentPage < this.totalPages) {
                this.currentPage++;
                this.loadAlerts();
            }
        });
        
        // Export
        document.getElementById('exportAlerts').addEventListener('click', () => {
            this.exportAlerts();
        });
        
        // Refresh
        document.getElementById('refreshAlerts').addEventListener('click', () => {
            this.loadAlerts();
            this.showToast('Alerts refreshed', 'success');
        });
        
        // New Alert button
        document.getElementById('newAlertBtn').addEventListener('click', () => {
            this.openNewAlertModal();
        });
        
        // Modal close
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.closest('.modal').style.display = 'none';
            });
        });
        
        // Severity selector
        document.querySelectorAll('.severity-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('.severity-option').forEach(o => o.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });
        
        // Priority slider
        const prioritySlider = document.getElementById('alertPriority');
        if (prioritySlider) {
            prioritySlider.addEventListener('input', (e) => {
                document.getElementById('priorityValue').textContent = e.target.value;
            });
        }
        
        // Form submission
        const createAlertForm = document.getElementById('createAlertForm');
        if (createAlertForm) {
            createAlertForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createAlert();
            });
        }
        
        // Assign team button
        document.getElementById('assignTeamBtn').addEventListener('click', () => {
            this.showTeamAssignmentModal();
        });
    }
    
    initCharts() {
        this.initSeverityChart();
        this.initTypeChart();
        this.initTrendChart();
    }
    
    initSeverityChart() {
        const ctx = document.getElementById('severityChart');
        if (!ctx) return;
        
        const data = {
            critical: this.alerts.filter(a => a.severity === 'Critical').length,
            high: this.alerts.filter(a => a.severity === 'High').length,
            medium: this.alerts.filter(a => a.severity === 'Medium').length,
            low: this.alerts.filter(a => a.severity === 'Low').length
        };
        
        this.severityChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Critical', 'High', 'Medium', 'Low'],
                datasets: [{
                    data: [data.critical, data.high, data.medium, data.low],
                    backgroundColor: [
                        '#dc3545',
                        '#fd7e14',
                        '#ffc107',
                        '#28a745'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    initTypeChart() {
        const ctx = document.getElementById('typeChart');
        if (!ctx) return;
        
        // Group alerts by type
        const types = {};
        this.alerts.forEach(alert => {
            types[alert.type] = (types[alert.type] || 0) + 1;
        });
        
        const labels = Object.keys(types);
        const data = Object.values(types);
        
        this.typeChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Alert Count',
                    data: data,
                    backgroundColor: '#4CAF50',
                    borderColor: '#388E3C',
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
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }
    
    initTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        
        // Generate daily alert count for last 7 days
        const dates = [];
        const counts = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toLocaleDateString('en-US', { weekday: 'short' });
            dates.push(dateStr);
            
            // Simulate random count
            counts.push(Math.floor(Math.random() * 10) + 1);
        }
        
        this.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Daily Alerts',
                    data: counts,
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    borderWidth: 3,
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
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }
    
    loadResponseTeams() {
        const teamsGrid = document.getElementById('teamsGrid');
        if (!teamsGrid) return;
        
        const teams = [
            {
                id: 'team1',
                name: 'Rapid Response Team 1',
                status: 'available',
                contact: '+91-9876543210',
                assignedAlerts: 3,
                responseTime: '15 min',
                location: 'Central HQ'
            },
            {
                id: 'team2',
                name: 'Industrial Compliance Team',
                status: 'busy',
                contact: '+91-9876543211',
                assignedAlerts: 5,
                responseTime: '45 min',
                location: 'Industrial Zone'
            },
            {
                id: 'team3',
                name: 'Traffic Management Team',
                status: 'available',
                contact: '+91-9876543212',
                assignedAlerts: 2,
                responseTime: '20 min',
                location: 'Traffic Control Center'
            },
            {
                id: 'team4',
                name: 'Construction Monitoring Team',
                status: 'offline',
                contact: '+91-9876543213',
                assignedAlerts: 0,
                responseTime: '60 min',
                location: 'Construction Site A'
            }
        ];
        
        teamsGrid.innerHTML = teams.map(team => `
            <div class="team-card" data-team-id="${team.id}">
                <div class="team-header">
                    <div class="team-name">${team.name}</div>
                    <div class="team-status status-${team.status}">
                        ${team.status.charAt(0).toUpperCase() + team.status.slice(1)}
                    </div>
                </div>
                
                <div class="team-info">
                    <p><i class="fas fa-phone"></i> ${team.contact}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${team.location}</p>
                </div>
                
                <div class="team-metrics">
                    <div class="metric">
                        <div class="metric-value">${team.assignedAlerts}</div>
                        <div class="metric-label">Alerts</div>
                    </div>
                    <div class="metric">
                        <div class="metric-value">${team.responseTime}</div>
                        <div class="metric-label">Avg Response</div>
                    </div>
                </div>
                
                <div class="team-actions">
                    <button class="btn-action btn-assign" onclick="alertManager.assignToTeam('${team.id}')">
                        <i class="fas fa-user-plus"></i> Assign
                    </button>
                    <button class="btn-action btn-view" onclick="alertManager.viewTeam('${team.id}')">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                </div>
            </div>
        `).join('');
    }
    
    async viewAlertDetails(alertId) {
        try {
            const response = await fetch(`/api/alerts/${alertId}`);
            const alert = await response.json();
            
            document.getElementById('alertDetailsTitle').textContent = `Alert #${alert.id} - ${alert.type}`;
            
            const content = document.getElementById('alertDetailsContent');
            content.innerHTML = `
                <div class="detail-section">
                    <h4>Alert Information</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <div class="detail-label">Severity</div>
                            <div class="detail-value">
                                <span class="severity-badge severity-${alert.severity.toLowerCase()}">
                                    ${alert.severity}
                                </span>
                            </div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Status</div>
                            <div class="detail-value">
                                <span class="status-badge status-${alert.status.toLowerCase()}">
                                    ${alert.status}
                                </span>
                            </div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Location</div>
                            <div class="detail-value">${alert.location}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">AQI Value</div>
                            <div class="detail-value" style="color: ${this.getAQIColor(alert.aqi)}">
                                ${alert.aqi}
                            </div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Reported By</div>
                            <div class="detail-value">${alert.reported_by || 'System'}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Timestamp</div>
                            <div class="detail-value">${this.formatDateTime(alert.timestamp)}</div>
                        </div>
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4>Description</h4>
                    <p>${alert.description || 'No description provided.'}</p>
                </div>
                
                <div class="detail-section">
                    <h4>Assignment</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <div class="detail-label">Assigned To</div>
                            <div class="detail-value">${alert.assigned_to || 'Unassigned'}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Priority</div>
                            <div class="detail-value">${alert.priority || 'Medium'}</div>
                        </div>
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4>Actions</h4>
                    <div class="action-buttons">
                        <button class="btn-action btn-assign" onclick="alertManager.assignAlert(${alert.id})">
                            <i class="fas fa-user-plus"></i> Assign Team
                        </button>
                        <button class="btn-action btn-resolve" onclick="alertManager.resolveAlert(${alert.id})">
                            <i class="fas fa-check"></i> Mark as Resolved
                        </button>
                        <button class="btn-action btn-close" onclick="alertManager.closeAlert(${alert.id})">
                            <i class="fas fa-times"></i> Close Alert
                        </button>
                    </div>
                </div>
            `;
            
            document.getElementById('alertDetailsModal').style.display = 'flex';
        } catch (error) {
            console.error('Failed to load alert details:', error);
            this.showToast('Failed to load alert details', 'error');
        }
    }
    
    async assignAlert(alertId) {
        const team = prompt('Enter team name to assign alert to:');
        if (team) {
            try {
                const response = await fetch(`/api/alerts/${alertId}/update`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        assigned_to: team,
                        status: 'Assigned'
                    })
                });
                
                if (response.ok) {
                    this.showToast(`Alert assigned to ${team}`, 'success');
                    this.loadAlerts();
                }
            } catch (error) {
                console.error('Failed to assign alert:', error);
                this.showToast('Failed to assign alert', 'error');
            }
        }
    }
    
    async resolveAlert(alertId) {
        if (confirm('Mark this alert as resolved?')) {
            try {
                const response = await fetch(`/api/alerts/${alertId}/update`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        status: 'Resolved'
                    })
                });
                
                if (response.ok) {
                    this.showToast('Alert marked as resolved', 'success');
                    this.loadAlerts();
                }
            } catch (error) {
                console.error('Failed to resolve alert:', error);
                this.showToast('Failed to resolve alert', 'error');
            }
        }
    }
    
    openNewAlertModal() {
        document.getElementById('newAlertModal').style.display = 'flex';
    }
    
    async createAlert() {
        const type = document.getElementById('alertType').value;
        const severity = document.querySelector('.severity-option.active').dataset.level;
        const location = document.getElementById('alertLocation').value;
        const description = document.getElementById('alertDescription').value;
        const priority = document.getElementById('alertPriority').value;
        const assignTeam = document.getElementById('assignTeam').value;
        
        if (!type || !location) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }
        
        try {
            const response = await fetch('/api/send_alert', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    type: type,
                    location: location,
                    message: description,
                    severity: severity.charAt(0).toUpperCase() + severity.slice(1),
                    priority: priority,
                    assigned_to: assignTeam || 'Unassigned'
                })
            });
            
            if (response.ok) {
                this.showToast('Alert created successfully', 'success');
                document.getElementById('newAlertModal').style.display = 'none';
                document.getElementById('createAlertForm').reset();
                this.loadAlerts();
            }
        } catch (error) {
            console.error('Failed to create alert:', error);
            this.showToast('Failed to create alert', 'error');
        }
    }
    
    searchAlerts(query) {
        const rows = document.querySelectorAll('#alertsTableBody tr');
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
        });
    }
    
    sortAlerts(criteria) {
        switch (criteria) {
            case 'newest':
                this.alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                break;
            case 'oldest':
                this.alerts.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
                break;
            case 'severity':
                const severityOrder = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
                this.alerts.sort((a, b) => severityOrder[b.severity] - severityOrder[a.severity]);
                break;
            case 'location':
                this.alerts.sort((a, b) => a.location.localeCompare(b.location));
                break;
        }
        
        this.updateAlertTable();
    }
    
    exportAlerts() {
        // Create CSV content
        const headers = ['ID', 'Severity', 'Type', 'Location', 'AQI', 'Status', 'Timestamp'];
        const csvContent = [
            headers.join(','),
            ...this.alerts.map(alert => [
                alert.id,
                alert.severity,
                alert.type,
                alert.location,
                alert.aqi,
                alert.status,
                alert.timestamp
            ].join(','))
        ].join('\n');
        
        // Create download link
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `alerts_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.showToast('Alerts exported successfully', 'success');
    }
    
    getAQIColor(aqi) {
        if (aqi <= 50) return '#00e400';
        if (aqi <= 100) return '#ffff00';
        if (aqi <= 150) return '#ff7e00';
        if (aqi <= 200) return '#ff0000';
        return '#8f3f97';
    }
    
    formatDateTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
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

// Initialize alert manager
let alertManager;

document.addEventListener('DOMContentLoaded', () => {
    alertManager = new AlertManager();
});