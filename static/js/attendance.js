// attendance.js - JavaScript for attendance management

let attendanceRecords = [];
let members = [];
let currentPage = 1;
const itemsPerPage = 10;
let selectedAttendanceId = null;

/**
 * Initialize the attendance page
 */
document.addEventListener('DOMContentLoaded', function() {
    loadMembers();
    loadAttendance();
    
    // Setup event listeners
    document.getElementById('filterBtn').addEventListener('click', function() {
        currentPage = 1;
        loadAttendance();
    });
    
    document.getElementById('resetFilterBtn').addEventListener('click', function() {
        document.getElementById('memberFilter').value = '';
        document.getElementById('dateFrom').value = '';
        document.getElementById('dateTo').value = '';
        currentPage = 1;
        loadAttendance();
    });
    
    document.getElementById('memberFilter').addEventListener('change', function() {
        currentPage = 1;
        loadAttendance();
    });
    
    document.getElementById('saveAttendanceBtn').addEventListener('click', saveAttendance);
    
    document.getElementById('quickCheckInBtn').addEventListener('click', quickCheckIn);
    
    document.getElementById('saveCheckOutBtn').addEventListener('click', saveCheckOut);
    
    // Confirmation modal setup
    document.getElementById('confirmActionBtn').addEventListener('click', function() {
        if (selectedAttendanceId) {
            deleteAttendance(selectedAttendanceId);
        }
    });
    
    // Set default date values
    const today = new Date();
    
    // Set check-in time to current date and time by default
    document.getElementById('checkInTime').value = formatDateTimeForInput(today);
    
    // Reset attendance form when modal is opened for new record
    const attendanceModal = document.getElementById('attendanceModal');
    attendanceModal.addEventListener('show.bs.modal', function(event) {
        const button = event.relatedTarget;
        if (!button || !button.getAttribute('data-attendance-id')) {
            // New attendance record
            resetAttendanceForm();
            document.getElementById('attendanceModalLabel').textContent = 'Add Attendance Record';
        }
    });
});

/**
 * Load members from the API
 */
async function loadMembers() {
    try {
        const response = await fetch('/api/members');
        
        if (!response.ok) {
            throw new Error('Failed to load members');
        }
        
        members = await response.json();
        
        // Populate member select elements
        populateMemberSelects();
        
    } catch (error) {
        console.error('Error loading members:', error);
        showToast(error.message || 'Failed to load members', 'error');
    }
}

/**
 * Populate member select elements
 */
function populateMemberSelects() {
    // Sort members by name
    members.sort((a, b) => a.name.localeCompare(b.name));
    
    const selects = [
        document.getElementById('memberFilter'),
        document.getElementById('attendanceMember'),
        document.getElementById('quickMember')
    ];
    
    selects.forEach(select => {
        if (!select) return;
        
        // Clear existing options, keeping the first one
        select.innerHTML = select.id === 'memberFilter' 
            ? '<option value="">All Members</option>' 
            : '<option value="">-- Select Member --</option>';
        
        // Add member options
        members.forEach(member => {
            const option = document.createElement('option');
            option.value = member.id;
            option.textContent = member.name;
            select.appendChild(option);
        });
    });
}

/**
 * Load attendance records from the API
 */
async function loadAttendance() {
    try {
        const memberFilter = document.getElementById('memberFilter').value;
        const dateFrom = document.getElementById('dateFrom').value;
        const dateTo = document.getElementById('dateTo').value;
        
        let url = '/api/attendance?';
        
        if (memberFilter) {
            url += `member_id=${memberFilter}&`;
        }
        
        if (dateFrom) {
            url += `date_from=${dateFrom}&`;
        }
        
        if (dateTo) {
            url += `date_to=${dateTo}&`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to load attendance records');
        }
        
        attendanceRecords = await response.json();
        
        // Display attendance records
        displayAttendance();
        
    } catch (error) {
        console.error('Error loading attendance:', error);
        showToast(error.message || 'Failed to load attendance records', 'error');
    }
}

/**
 * Display attendance records in the table
 */
function displayAttendance() {
    const tableBody = document.getElementById('attendanceTableBody');
    tableBody.innerHTML = '';
    
    // Calculate pagination
    const totalPages = Math.ceil(attendanceRecords.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, attendanceRecords.length);
    
    if (attendanceRecords.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4">No attendance records found</td></tr>';
        document.getElementById('attendanceCount').textContent = 'Total: 0 records';
        return;
    }
    
    // Update records count
    document.getElementById('attendanceCount').textContent = `Total: ${attendanceRecords.length} records`;
    
    // Display records for current page
    for (let i = start; i < end; i++) {
        const record = attendanceRecords[i];
        const row = document.createElement('tr');
        
        // Check if the record has a check-out time
        const hasCheckOut = record.check_out_time !== null;
        
        row.innerHTML = `
            <td>${record.id}</td>
            <td>${record.member_name}</td>
            <td>${record.check_in_time}</td>
            <td>${record.check_out_time || '<span class="text-warning">Not checked out</span>'}</td>
            <td>${record.notes || ''}</td>
            <td>
                <button class="btn btn-sm btn-primary me-1" onclick="editAttendance(${record.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ${!hasCheckOut ? `
                <button class="btn btn-sm btn-success me-1" onclick="showCheckOutModal(${record.id})">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
                ` : ''}
                <button class="btn btn-sm btn-danger" onclick="confirmDeleteAttendance(${record.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    }
    
    // Create pagination
    createPagination(currentPage, totalPages, 'attendancePagination', (page) => {
        currentPage = page;
        displayAttendance();
    });
}

/**
 * Reset the attendance form
 */
function resetAttendanceForm() {
    document.getElementById('attendanceForm').reset();
    document.getElementById('attendanceId').value = '';
    
    // Set check-in time to current date and time
    document.getElementById('checkInTime').value = formatDateTimeForInput(new Date());
}

/**
 * Edit an attendance record
 * @param {number} attendanceId - The ID of the attendance record to edit
 */
async function editAttendance(attendanceId) {
    try {
        // Find attendance record
        const record = attendanceRecords.find(r => r.id === attendanceId);
        
        if (!record) {
            throw new Error('Attendance record not found');
        }
        
        // Populate form
        document.getElementById('attendanceId').value = record.id;
        document.getElementById('attendanceMember').value = record.member_id;
        document.getElementById('checkInTime').value = formatDateTimeForInput(record.check_in_time);
        
        if (record.check_out_time) {
            document.getElementById('checkOutTime').value = formatDateTimeForInput(record.check_out_time);
        } else {
            document.getElementById('checkOutTime').value = '';
        }
        
        document.getElementById('attendanceNotes').value = record.notes || '';
        
        // Update modal title
        document.getElementById('attendanceModalLabel').textContent = 'Edit Attendance Record';
        
        // Show modal
        const attendanceModal = new bootstrap.Modal(document.getElementById('attendanceModal'));
        attendanceModal.show();
        
    } catch (error) {
        console.error('Error editing attendance:', error);
        showToast(error.message || 'Failed to load attendance record', 'error');
    }
}

/**
 * Save an attendance record (create or update)
 */
async function saveAttendance() {
    try {
        // Get form values
        const attendanceId = document.getElementById('attendanceId').value;
        const memberId = document.getElementById('attendanceMember').value;
        const checkInTime = document.getElementById('checkInTime').value;
        const checkOutTime = document.getElementById('checkOutTime').value;
        const notes = document.getElementById('attendanceNotes').value;
        
        // Validate required fields
        if (!memberId || !checkInTime) {
            showToast('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate check-out time if provided
        if (checkOutTime && new Date(checkOutTime) < new Date(checkInTime)) {
            showToast('Check-out time cannot be earlier than check-in time', 'warning');
            return;
        }
        
        // Prepare attendance data
        const attendanceData = {
            member_id: memberId,
            check_in_time: checkInTime,
            notes
        };
        
        // Add check-out time if provided
        if (checkOutTime) {
            attendanceData.check_out_time = checkOutTime;
        }
        
        let response;
        
        if (attendanceId) {
            // Update existing record
            response = await fetch(`/api/attendance/${attendanceId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(attendanceData)
            });
        } else {
            // Create new record
            response = await fetch('/api/attendance', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(attendanceData)
            });
        }
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save attendance record');
        }
        
        // Hide modal
        const attendanceModal = bootstrap.Modal.getInstance(document.getElementById('attendanceModal'));
        attendanceModal.hide();
        
        // Reload attendance records
        loadAttendance();
        
        // Show success message
        showToast(`Attendance record ${attendanceId ? 'updated' : 'added'} successfully`, 'success');
        
    } catch (error) {
        console.error('Error saving attendance:', error);
        showToast(error.message || 'Failed to save attendance record', 'error');
    }
}

/**
 * Quick check-in for a member
 */
async function quickCheckIn() {
    try {
        const memberId = document.getElementById('quickMember').value;
        
        if (!memberId) {
            showToast('Please select a member', 'warning');
            return;
        }
        
        // Prepare attendance data
        const attendanceData = {
            member_id: memberId,
            check_in_time: new Date().toISOString()
        };
        
        const response = await fetch('/api/attendance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(attendanceData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to check in member');
        }
        
        // Reset quick check-in form
        document.getElementById('quickMember').value = '';
        
        // Reload attendance records
        loadAttendance();
        
        // Find member name
        const member = members.find(m => m.id == memberId);
        const memberName = member ? member.name : 'Member';
        
        // Show success message
        showToast(`${memberName} checked in successfully`, 'success');
        
    } catch (error) {
        console.error('Error checking in member:', error);
        showToast(error.message || 'Failed to check in member', 'error');
    }
}

/**
 * Show check-out modal for an attendance record
 * @param {number} attendanceId - The ID of the attendance record
 */
function showCheckOutModal(attendanceId) {
    // Find attendance record
    const record = attendanceRecords.find(r => r.id === attendanceId);
    
    if (!record) {
        showToast('Attendance record not found', 'error');
        return;
    }
    
    // Set attendance ID in form
    document.getElementById('checkOutAttendanceId').value = record.id;
    
    // Set current time as check-out time
    document.getElementById('checkOutDateTime').value = formatDateTimeForInput(new Date());
    
    // Clear notes
    document.getElementById('checkOutNotes').value = '';
    
    // Find member name
    const memberName = record.member_name;
    
    // Update modal title
    const modalTitle = document.querySelector('#checkOutModal .modal-title');
    modalTitle.textContent = `Record Check-out for ${memberName}`;
    
    // Show modal
    const checkOutModal = new bootstrap.Modal(document.getElementById('checkOutModal'));
    checkOutModal.show();
}

/**
 * Save check-out for an attendance record
 */
async function saveCheckOut() {
    try {
        // Get form values
        const attendanceId = document.getElementById('checkOutAttendanceId').value;
        const checkOutTime = document.getElementById('checkOutDateTime').value;
        const notes = document.getElementById('checkOutNotes').value;
        
        // Validate required fields
        if (!attendanceId || !checkOutTime) {
            showToast('Check-out time is required', 'warning');
            return;
        }
        
        // Find attendance record
        const record = attendanceRecords.find(r => r.id == attendanceId);
        
        if (!record) {
            throw new Error('Attendance record not found');
        }
        
        // Validate check-out time
        if (new Date(checkOutTime) < new Date(record.check_in_time)) {
            showToast('Check-out time cannot be earlier than check-in time', 'warning');
            return;
        }
        
        // Prepare update data
        const updateData = {
            check_out_time: checkOutTime
        };
        
        // Add notes if provided
        if (notes) {
            // Combine existing notes with new ones
            updateData.notes = record.notes 
                ? record.notes + '\n\nCheck-out notes: ' + notes 
                : 'Check-out notes: ' + notes;
        }
        
        const response = await fetch(`/api/attendance/${attendanceId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to record check-out');
        }
        
        // Hide modal
        const checkOutModal = bootstrap.Modal.getInstance(document.getElementById('checkOutModal'));
        checkOutModal.hide();
        
        // Reload attendance records
        loadAttendance();
        
        // Show success message
        showToast(`Check-out recorded successfully`, 'success');
        
    } catch (error) {
        console.error('Error recording check-out:', error);
        showToast(error.message || 'Failed to record check-out', 'error');
    }
}

/**
 * Confirm delete attendance record
 * @param {number} attendanceId - The ID of the attendance record to delete
 */
function confirmDeleteAttendance(attendanceId) {
    selectedAttendanceId = attendanceId;
    
    // Find attendance record
    const record = attendanceRecords.find(r => r.id === attendanceId);
    const memberName = record ? record.member_name : 'this record';
    
    // Set confirmation message
    document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete the attendance record for ${memberName}?`;
    
    // Show confirmation modal
    const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
    confirmationModal.show();
}

/**
 * Delete an attendance record
 * @param {number} attendanceId - The ID of the attendance record to delete
 */
async function deleteAttendance(attendanceId) {
    try {
        const response = await fetch(`/api/attendance/${attendanceId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete attendance record');
        }
        
        // Hide confirmation modal
        const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
        confirmationModal.hide();
        
        // Reset selected attendance record
        selectedAttendanceId = null;
        
        // Reload attendance records
        loadAttendance();
        
        // Show success message
        showToast('Attendance record deleted successfully', 'success');
        
    } catch (error) {
        console.error('Error deleting attendance:', error);
        showToast(error.message || 'Failed to delete attendance record', 'error');
    }
}
