// members.js - JavaScript for members management

let members = [];
let plans = [];
let trainers = [];
let currentPage = 1;
const itemsPerPage = 10;
let selectedMemberId = null;

/**
 * Initialize the members page
 */
document.addEventListener('DOMContentLoaded', function() {
    loadPlans();
    loadMembers();
    loadTrainers();
    
    // Setup event listeners
    document.getElementById('searchBtn').addEventListener('click', function() {
        currentPage = 1;
        loadMembers();
    });
    
    document.getElementById('clearBtn').addEventListener('click', function() {
        document.getElementById('searchInput').value = '';
        document.getElementById('planFilter').value = '';
        currentPage = 1;
        loadMembers();
    });
    
    document.getElementById('planFilter').addEventListener('change', function() {
        currentPage = 1;
        loadMembers();
    });
    
    document.getElementById('saveMemberBtn').addEventListener('click', saveMember);
    
    document.getElementById('searchInput').addEventListener('keyup', function(event) {
        if (event.key === 'Enter') {
            currentPage = 1;
            loadMembers();
        }
    });
    
    // Confirmation modal setup
    document.getElementById('confirmActionBtn').addEventListener('click', function() {
        if (selectedMemberId) {
            deleteMember(selectedMemberId);
        }
    });
    
    // Trainer assignment
    document.getElementById('saveAssignmentBtn').addEventListener('click', saveTrainerAssignment);
    
    // Reset member form when modal is opened for a new member
    const memberModal = document.getElementById('memberModal');
    memberModal.addEventListener('show.bs.modal', function(event) {
        const button = event.relatedTarget;
        if (!button || !button.getAttribute('data-member-id')) {
            // New member
            resetMemberForm();
            document.getElementById('memberModalLabel').textContent = 'Add New Member';
        }
    });
});

/**
 * Load members from the API
 */
async function loadMembers() {
    try {
        const search = document.getElementById('searchInput').value;
        const planFilter = document.getElementById('planFilter').value;
        
        let url = `/api/members?search=${encodeURIComponent(search)}`;
        if (planFilter) {
            url += `&plan_id=${planFilter}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to load members');
        }
        
        members = await response.json();
        
        // Display members
        displayMembers();
        
    } catch (error) {
        console.error('Error loading members:', error);
        showToast(error.message || 'Failed to load members', 'error');
    }
}

/**
 * Display members in the table
 */
function displayMembers() {
    const tableBody = document.getElementById('membersTableBody');
    tableBody.innerHTML = '';
    
    // Calculate pagination
    const totalPages = Math.ceil(members.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, members.length);
    
    if (members.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center py-4">No members found</td></tr>';
        document.getElementById('memberCount').textContent = 'Total: 0 members';
        return;
    }
    
    // Update members count
    document.getElementById('memberCount').textContent = `Total: ${members.length} members`;
    
    // Display members for current page
    for (let i = start; i < end; i++) {
        const member = members[i];
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${member.id}</td>
            <td>${member.name}</td>
            <td>${member.email}</td>
            <td>${member.phone}</td>
            <td>${member.join_date || ''}</td>
            <td>${member.plan_name || ''}</td>
            <td class="member-actions">
                <button class="btn btn-sm btn-primary" onclick="editMember(${member.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-success" onclick="showAssignTrainer(${member.id})">
                    <i class="fas fa-user-tie"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="confirmDeleteMember(${member.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    }
    
    // Create pagination
    createPagination(currentPage, totalPages, 'membersPagination', (page) => {
        currentPage = page;
        displayMembers();
    });
}

/**
 * Load plans from the API
 */
async function loadPlans() {
    try {
        const response = await fetch('/api/plans');
        
        if (!response.ok) {
            throw new Error('Failed to load plans');
        }
        
        plans = await response.json();
        
        // Populate plan select elements
        populatePlanSelects();
        
    } catch (error) {
        console.error('Error loading plans:', error);
        showToast(error.message || 'Failed to load plans', 'error');
    }
}

/**
 * Load trainers from the API
 */
async function loadTrainers() {
    try {
        const response = await fetch('/api/trainers');
        
        if (!response.ok) {
            throw new Error('Failed to load trainers');
        }
        
        trainers = await response.json();
        
        // Populate trainer select
        populateTrainerSelect();
        
    } catch (error) {
        console.error('Error loading trainers:', error);
        showToast(error.message || 'Failed to load trainers', 'error');
    }
}

/**
 * Populate plan select elements
 */
function populatePlanSelects() {
    const planFilter = document.getElementById('planFilter');
    const memberPlan = document.getElementById('memberPlan');
    
    // Clear existing options
    planFilter.innerHTML = '<option value="">All Plans</option>';
    memberPlan.innerHTML = '<option value="">-- Select Plan --</option>';
    
    plans.forEach(plan => {
        // Add to filter
        const filterOption = document.createElement('option');
        filterOption.value = plan.id;
        filterOption.textContent = plan.name;
        planFilter.appendChild(filterOption);
        
        // Add to member form
        const memberOption = document.createElement('option');
        memberOption.value = plan.id;
        memberOption.textContent = `${plan.name} (${formatPrice(plan.price)} / ${plan.duration_months} months)`;
        memberPlan.appendChild(memberOption);
    });
}

/**
 * Populate trainer select element
 */
function populateTrainerSelect() {
    const assignTrainer = document.getElementById('assignTrainer');
    
    // Clear existing options
    assignTrainer.innerHTML = '<option value="">-- Select Trainer --</option>';
    
    trainers.forEach(trainer => {
        const option = document.createElement('option');
        option.value = trainer.id;
        option.textContent = `${trainer.name} (${trainer.specialty})`;
        assignTrainer.appendChild(option);
    });
}

/**
 * Reset the member form
 */
function resetMemberForm() {
    document.getElementById('memberForm').reset();
    document.getElementById('memberId').value = '';
    
    // Set join date to today by default for new members
    document.getElementById('memberJoinDate').value = formatDate(new Date());
}

/**
 * Edit a member
 * @param {number} memberId - The ID of the member to edit
 */
async function editMember(memberId) {
    try {
        const response = await fetch(`/api/members/${memberId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load member details');
        }
        
        const member = await response.json();
        
        // Populate form
        document.getElementById('memberId').value = member.id;
        document.getElementById('memberName').value = member.name;
        document.getElementById('memberEmail').value = member.email;
        document.getElementById('memberPhone').value = member.phone;
        document.getElementById('memberJoinDate').value = formatDate(member.join_date);
        document.getElementById('memberPlan').value = member.plan_id || '';
        document.getElementById('memberAddress').value = member.address || '';
        document.getElementById('memberEmergencyContact').value = member.emergency_contact || '';
        document.getElementById('memberNotes').value = member.notes || '';
        
        // Update modal title
        document.getElementById('memberModalLabel').textContent = 'Edit Member';
        
        // Show modal
        const memberModal = new bootstrap.Modal(document.getElementById('memberModal'));
        memberModal.show();
        
    } catch (error) {
        console.error('Error loading member:', error);
        showToast(error.message || 'Failed to load member details', 'error');
    }
}

/**
 * Save a member (create or update)
 */
async function saveMember() {
    try {
        // Get form values
        const memberId = document.getElementById('memberId').value;
        const name = document.getElementById('memberName').value;
        const email = document.getElementById('memberEmail').value;
        const phone = document.getElementById('memberPhone').value;
        const joinDate = document.getElementById('memberJoinDate').value;
        const planId = document.getElementById('memberPlan').value;
        const address = document.getElementById('memberAddress').value;
        const emergencyContact = document.getElementById('memberEmergencyContact').value;
        const notes = document.getElementById('memberNotes').value;
        
        // Validate required fields
        if (!name || !email || !phone || !joinDate || !planId) {
            showToast('Please fill in all required fields', 'warning');
            return;
        }
        
        // Prepare member data
        const memberData = {
            name,
            email,
            phone,
            join_date: joinDate,
            plan_id: planId,
            address,
            emergency_contact: emergencyContact,
            notes
        };
        
        let response;
        
        if (memberId) {
            // Update existing member
            response = await fetch(`/api/members/${memberId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(memberData)
            });
        } else {
            // Create new member
            response = await fetch('/api/members', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(memberData)
            });
        }
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save member');
        }
        
        // Hide modal
        const memberModal = bootstrap.Modal.getInstance(document.getElementById('memberModal'));
        memberModal.hide();
        
        // Reload members
        loadMembers();
        
        // Show success message
        showToast(`Member ${memberId ? 'updated' : 'added'} successfully`, 'success');
        
    } catch (error) {
        console.error('Error saving member:', error);
        showToast(error.message || 'Failed to save member', 'error');
    }
}

/**
 * Confirm delete member
 * @param {number} memberId - The ID of the member to delete
 */
function confirmDeleteMember(memberId) {
    selectedMemberId = memberId;
    
    // Find member name
    const member = members.find(m => m.id === memberId);
    const memberName = member ? member.name : 'this member';
    
    // Set confirmation message
    document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete ${memberName}?`;
    
    // Show confirmation modal
    const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
    confirmationModal.show();
}

/**
 * Delete a member
 * @param {number} memberId - The ID of the member to delete
 */
async function deleteMember(memberId) {
    try {
        const response = await fetch(`/api/members/${memberId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete member');
        }
        
        // Hide confirmation modal
        const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
        confirmationModal.hide();
        
        // Reset selected member
        selectedMemberId = null;
        
        // Reload members
        loadMembers();
        
        // Show success message
        showToast('Member deleted successfully', 'success');
        
    } catch (error) {
        console.error('Error deleting member:', error);
        showToast(error.message || 'Failed to delete member', 'error');
    }
}

/**
 * Show assign trainer modal
 * @param {number} memberId - The ID of the member to assign a trainer to
 */
async function showAssignTrainer(memberId) {
    try {
        // Set member ID
        document.getElementById('assignMemberId').value = memberId;
        
        // Reset form
        document.getElementById('assignTrainerForm').reset();
        
        // Set default start date to today
        document.getElementById('assignStartDate').value = formatDate(new Date());
        
        // Load current assignments
        await loadAssignments(memberId);
        
        // Find member name
        const member = members.find(m => m.id === memberId);
        const memberName = member ? member.name : 'Member';
        
        // Update modal title
        const modalTitle = document.querySelector('#assignTrainerModal .modal-title');
        modalTitle.textContent = `Assign Trainer to ${memberName}`;
        
        // Show modal
        const assignTrainerModal = new bootstrap.Modal(document.getElementById('assignTrainerModal'));
        assignTrainerModal.show();
        
    } catch (error) {
        console.error('Error showing assign trainer modal:', error);
        showToast(error.message || 'Failed to load assignments', 'error');
    }
}

/**
 * Load trainer assignments for a member
 * @param {number} memberId - The ID of the member
 */
async function loadAssignments(memberId) {
    try {
        const response = await fetch(`/api/assignments?member_id=${memberId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load assignments');
        }
        
        const assignments = await response.json();
        
        // Display assignments
        const tableBody = document.getElementById('assignmentsTableBody');
        tableBody.innerHTML = '';
        
        if (assignments.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4" class="text-center">No assignments found</td></tr>';
            return;
        }
        
        assignments.forEach(assignment => {
            const row = document.createElement('tr');
            
            row.innerHTML = `
                <td>${assignment.trainer_name}</td>
                <td>${assignment.start_date}</td>
                <td>${assignment.end_date || 'Ongoing'}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteAssignment(${assignment.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading assignments:', error);
        showToast(error.message || 'Failed to load assignments', 'error');
    }
}

/**
 * Save trainer assignment
 */
async function saveTrainerAssignment() {
    try {
        // Get form values
        const memberId = document.getElementById('assignMemberId').value;
        const trainerId = document.getElementById('assignTrainer').value;
        const startDate = document.getElementById('assignStartDate').value;
        const endDate = document.getElementById('assignEndDate').value;
        const notes = document.getElementById('assignNotes').value;
        
        // Validate required fields
        if (!memberId || !trainerId || !startDate) {
            showToast('Please fill in all required fields', 'warning');
            return;
        }
        
        // Prepare assignment data
        const assignmentData = {
            member_id: memberId,
            trainer_id: trainerId,
            start_date: startDate,
            end_date: endDate || null,
            notes
        };
        
        // Create assignment
        const response = await fetch('/api/assignments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(assignmentData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to assign trainer');
        }
        
        // Reload assignments
        await loadAssignments(memberId);
        
        // Reset form
        document.getElementById('assignTrainerForm').reset();
        document.getElementById('assignStartDate').value = formatDate(new Date());
        
        // Show success message
        showToast('Trainer assigned successfully', 'success');
        
    } catch (error) {
        console.error('Error assigning trainer:', error);
        showToast(error.message || 'Failed to assign trainer', 'error');
    }
}

/**
 * Delete a trainer assignment
 * @param {number} assignmentId - The ID of the assignment to delete
 */
async function deleteAssignment(assignmentId) {
    try {
        const response = await fetch(`/api/assignments/${assignmentId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete assignment');
        }
        
        // Reload assignments
        const memberId = document.getElementById('assignMemberId').value;
        await loadAssignments(memberId);
        
        // Show success message
        showToast('Assignment deleted successfully', 'success');
        
    } catch (error) {
        console.error('Error deleting assignment:', error);
        showToast(error.message || 'Failed to delete assignment', 'error');
    }
}
