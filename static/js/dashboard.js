// dashboard.js - JavaScript for dashboard functionality

/**
 * Initialize the dashboard page
 */
document.addEventListener('DOMContentLoaded', function() {
    // Setup event listeners
    document.getElementById('refresh-dashboard').addEventListener('click', function() {
        location.reload();
    });
    
    // Make sure the charts are properly rendered when the page loads
    updateChartDisplay();
    
    // Add window resize listener to update charts
    window.addEventListener('resize', updateChartDisplay);
});

/**
 * Update chart display when window resizes
 * This ensures charts are properly sized and rendered
 */
function updateChartDisplay() {
    // Get all chart canvases
    const chartCanvases = document.querySelectorAll('canvas');
    
    // Force chart resize by updating their display style
    chartCanvases.forEach(canvas => {
        canvas.style.display = 'none';
        // Force reflow
        canvas.offsetHeight;
        canvas.style.display = 'block';
    });
}

/**
 * Load additional dashboard data via AJAX
 * This can be used to update dashboard without full page reload
 */
async function loadDashboardData() {
    try {
        const response = await fetch('/api/dashboard');
        
        if (!response.ok) {
            throw new Error('Failed to load dashboard data');
        }
        
        const dashboardData = await response.json();
        
        // Update dashboard stats
        updateDashboardStats(dashboardData);
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast(error.message || 'Failed to load dashboard data', 'error');
    }
}

/**
 * Update dashboard statistics
 * @param {Object} data - Dashboard data from API
 */
function updateDashboardStats(data) {
    // Update member count
    if (data.total_members !== undefined) {
        document.querySelector('.card-title:contains("Total Members")').textContent = data.total_members;
    }
    
    // Update trainer count
    if (data.total_trainers !== undefined) {
        document.querySelector('.card-title:contains("Total Trainers")').textContent = data.total_trainers;
    }
    
    // Update today's attendance
    if (data.today_attendance !== undefined) {
        document.querySelector('.card-title:contains("Today\'s Check-ins")').textContent = data.today_attendance;
    }
    
    // Update plans count
    if (data.members_per_plan !== undefined) {
        document.querySelector('.card-title:contains("Subscription Plans")').textContent = data.members_per_plan.length;
    }
    
    // If charts need to be updated, we would do that here
    if (data.members_per_plan !== undefined) {
        updateMembersPerPlanChart(data.members_per_plan);
    }
    
    if (data.attendance_trend !== undefined) {
        updateAttendanceTrendChart(data.attendance_trend);
    }
    
    // Update recent members table
    if (data.recent_members !== undefined) {
        updateRecentMembers(data.recent_members);
    }
    
    // Update recent check-ins table
    if (data.recent_checkins !== undefined) {
        updateRecentCheckins(data.recent_checkins);
    }
}

/**
 * Update members per plan chart
 * @param {Array} membersPerPlan - Members per plan data
 */
function updateMembersPerPlanChart(membersPerPlan) {
    const chartCanvas = document.getElementById('membersPerPlanChart');
    if (!chartCanvas) return;
    
    // Get chart instance if it exists
    const chartInstance = Chart.getChart(chartCanvas);
    
    if (chartInstance) {
        // Update existing chart
        chartInstance.data.labels = membersPerPlan.map(item => item.plan);
        chartInstance.data.datasets[0].data = membersPerPlan.map(item => item.count);
        chartInstance.update();
    }
}

/**
 * Update attendance trend chart
 * @param {Array} attendanceTrend - Attendance trend data
 */
function updateAttendanceTrendChart(attendanceTrend) {
    const chartCanvas = document.getElementById('attendanceTrendChart');
    if (!chartCanvas) return;
    
    // Get chart instance if it exists
    const chartInstance = Chart.getChart(chartCanvas);
    
    if (chartInstance && attendanceTrend.labels && attendanceTrend.data) {
        // Update existing chart
        chartInstance.data.labels = attendanceTrend.labels;
        chartInstance.data.datasets[0].data = attendanceTrend.data;
        chartInstance.update();
    }
}

/**
 * Update recent members table
 * @param {Array} recentMembers - Recent members data
 */
function updateRecentMembers(recentMembers) {
    const tableBody = document.querySelector('table:contains("Recent Members") tbody');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (recentMembers.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3" class="text-center py-3">No members found</td></tr>';
        return;
    }
    
    recentMembers.forEach(member => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${member.name}</td>
            <td>${member.email}</td>
            <td>${member.join_date}</td>
        `;
        tableBody.appendChild(row);
    });
}

/**
 * Update recent check-ins table
 * @param {Array} recentCheckins - Recent check-ins data
 */
function updateRecentCheckins(recentCheckins) {
    const tableBody = document.querySelector('table:contains("Recent Check-ins") tbody');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (recentCheckins.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="2" class="text-center py-3">No check-ins found</td></tr>';
        return;
    }
    
    recentCheckins.forEach(checkin => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${checkin.name}</td>
            <td>${checkin.time}</td>
        `;
        tableBody.appendChild(row);
    });
}
