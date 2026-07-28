// trainers.js - JavaScript for trainers management

let trainers = [];
let specialties = [];
let currentPage = 1;
const itemsPerPage = 8; // Show 8 trainer cards per page
let selectedTrainerId = null;

/**
 * Initialize the trainers page
 */
document.addEventListener('DOMContentLoaded', function() {
    loadTrainers();
    
    // Setup event listeners
    document.getElementById('searchBtn').addEventListener('click', function() {
        currentPage = 1;
        loadTrainers();
    });
    
    document.getElementById('clearBtn').addEventListener('click', function() {
        document.getElementById('searchInput').value = '';
        document.getElementById('specialtyFilter').value = '';
        currentPage = 1;
        loadTrainers();
    });
    
    document.getElementById('specialtyFilter').addEventListener('change', function() {
        currentPage = 1;
        loadTrainers();
    });
    
    document.getElementById('saveTrainerBtn').addEventListener('click', saveTrainer);
    
    document.getElementById('searchInput').addEventListener('keyup', function(event) {
        if (event.key === 'Enter') {
            currentPage = 1;
            loadTrainers();
        }
    });
    
    // Confirmation modal setup
    document.getElementById('confirmActionBtn').addEventListener('click', function() {
        if (selectedTrainerId) {
            deleteTrainer(selectedTrainerId);
        }
    });
    
    // Reset trainer form when modal is opened for a new trainer
    const trainerModal = document.getElementById('trainerModal');
    trainerModal.addEventListener('show.bs.modal', function(event) {
        const button = event.relatedTarget;
        if (!button || !button.getAttribute('data-trainer-id')) {
            // New trainer
            resetTrainerForm();
            document.getElementById('trainerModalLabel').textContent = 'Add New Trainer';
        }
    });
    
    // Edit trainer from details modal
    document.getElementById('editTrainerFromDetailsBtn').addEventListener('click', function() {
        const trainerId = document.getElementById('detailTrainerName').getAttribute('data-trainer-id');
        if (trainerId) {
            // Hide details modal
            const detailsModal = bootstrap.Modal.getInstance(document.getElementById('trainerDetailsModal'));
            detailsModal.hide();
            
            // Edit trainer
            editTrainer(parseInt(trainerId));
        }
    });
});

/**
 * Load trainers from the API
 */
async function loadTrainers() {
    try {
        const search = document.getElementById('searchInput').value;
        const specialtyFilter = document.getElementById('specialtyFilter').value;
        
        let url = `/api/trainers?search=${encodeURIComponent(search)}`;
        if (specialtyFilter) {
            url += `&specialty=${encodeURIComponent(specialtyFilter)}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to load trainers');
        }
        
        trainers = await response.json();
        
        // Extract unique specialties for filtering
        updateSpecialties();
        
        // Display trainers
        displayTrainers();
        
    } catch (error) {
        console.error('Error loading trainers:', error);
        showToast(error.message || 'Failed to load trainers', 'error');
    }
}

/**
 * Update specialties array and populate filter
 */
function updateSpecialties() {
    // Extract unique specialties
    specialties = [...new Set(trainers.map(trainer => trainer.specialty))];
    
    // Sort alphabetically
    specialties.sort();
    
    // Populate specialty filter
    const specialtyFilter = document.getElementById('specialtyFilter');
    
    // Keep the current selected value
    const currentValue = specialtyFilter.value;
    
    // Clear existing options
    specialtyFilter.innerHTML = '<option value="">All Specialties</option>';
    
    // Add specialty options
    specialties.forEach(specialty => {
        const option = document.createElement('option');
        option.value = specialty;
        option.textContent = specialty;
        specialtyFilter.appendChild(option);
    });
    
    // Restore selected value if it still exists
    if (specialties.includes(currentValue)) {
        specialtyFilter.value = currentValue;
    }
}

/**
 * Display trainers in cards
 */
function displayTrainers() {
    const container = document.getElementById('trainersContainer');
    container.innerHTML = '';
    
    // Calculate pagination
    const totalPages = Math.ceil(trainers.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, trainers.length);
    
    if (trainers.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>No trainers found
                </div>
                <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#trainerModal">
                    <i class="fas fa-plus me-1"></i>Add New Trainer
                </button>
            </div>
        `;
        document.getElementById('trainerCount').textContent = 'Total: 0 trainers';
        return;
    }
    
    // Update trainers count
    document.getElementById('trainerCount').textContent = `Total: ${trainers.length} trainers`;
    
    // Display trainers for current page
    for (let i = start; i < end; i++) {
        const trainer = trainers[i];
        const col = document.createElement('div');
        col.className = 'col-md-3 mb-4';
        
        col.innerHTML = `
            <div class="card trainer-card h-100">
                <div class="card-header bg-dark text-white">
                    <h5 class="card-title mb-0">${trainer.name}</h5>
                </div>
                <div class="card-body">
                    <p class="trainer-specialty mb-3">${trainer.specialty}</p>
                    <p class="mb-2"><i class="fas fa-envelope me-2"></i>${trainer.email}</p>
                    <p class="mb-2"><i class="fas fa-phone me-2"></i>${trainer.phone}</p>
                    <p class="mb-3"><i class="fas fa-calendar-alt me-2"></i>Hired: ${trainer.hire_date}</p>
                    
                    <div class="d-flex justify-content-between mt-auto">
                        <button class="btn btn-sm btn-info" onclick="viewTrainerDetails(${trainer.id})">
                            <i class="fas fa-info-circle me-1"></i>Details
                        </button>
                        <div>
                            <button class="btn btn-sm btn-primary" onclick="editTrainer(${trainer.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="confirmDeleteTrainer(${trainer.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(col);
    }
    
    // Create pagination
    createPagination(currentPage, totalPages, 'trainersPagination', (page) => {
        currentPage = page;
        displayTrainers();
    });
}

/**
 * Reset the trainer form
 */
function resetTrainerForm() {
    document.getElementById('trainerForm').reset();
    document.getElementById('trainerId').value = '';
    
    // Set hire date to today by default for new trainers
    document.getElementById('trainerHireDate').value = formatDate(new Date());
}

/**
 * Edit a trainer
 * @param {number} trainerId - The ID of the trainer to edit
 */
async function editTrainer(trainerId) {
    try {
        const response = await fetch(`/api/trainers/${trainerId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load trainer details');
        }
        
        const trainer = await response.json();
        
        // Populate form
        document.getElementById('trainerId').value = trainer.id;
        document.getElementById('trainerName').value = trainer.name;
        document.getElementById('trainerEmail').value = trainer.email;
        document.getElementById('trainerPhone').value = trainer.phone;
        document.getElementById('trainerHireDate').value = formatDate(trainer.hire_date);
        document.getElementById('trainerSpecialty').value = trainer.specialty;
        document.getElementById('trainerBio').value = trainer.bio || '';
        
        // Update modal title
        document.getElementById('trainerModalLabel').textContent = 'Edit Trainer';
        
        // Show modal
        const trainerModal = new bootstrap.Modal(document.getElementById('trainerModal'));
        trainerModal.show();
        
    } catch (error) {
        console.error('Error loading trainer:', error);
        showToast(error.message || 'Failed to load trainer details', 'error');
    }
}

/**
 * Save a trainer (create or update)
 */
async function saveTrainer() {
    try {
        // Get form values
        const trainerId = document.getElementById('trainerId').value;
        const name = document.getElementById('trainerName').value;
        const email = document.getElementById('trainerEmail').value;
        const phone = document.getElementById('trainerPhone').value;
        const hireDate = document.getElementById('trainerHireDate').value;
        const specialty = document.getElementById('trainerSpecialty').value;
        const bio = document.getElementById('trainerBio').value;
        
        // Validate required fields
        if (!name || !email || !phone || !hireDate || !specialty) {
            showToast('Please fill in all required fields', 'warning');
            return;
        }
        
        // Prepare trainer data
        const trainerData = {
            name,
            email,
            phone,
            hire_date: hireDate,
            specialty,
            bio
        };
        
        let response;
        
        if (trainerId) {
            // Update existing trainer
            response = await fetch(`/api/trainers/${trainerId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(trainerData)
            });
        } else {
            // Create new trainer
            response = await fetch('/api/trainers', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(trainerData)
            });
        }
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save trainer');
        }
        
        // Hide modal
        const trainerModal = bootstrap.Modal.getInstance(document.getElementById('trainerModal'));
        trainerModal.hide();
        
        // Reload trainers
        loadTrainers();
        
        // Show success message
        showToast(`Trainer ${trainerId ? 'updated' : 'added'} successfully`, 'success');
        
    } catch (error) {
        console.error('Error saving trainer:', error);
        showToast(error.message || 'Failed to save trainer', 'error');
    }
}

/**
 * Confirm delete trainer
 * @param {number} trainerId - The ID of the trainer to delete
 */
function confirmDeleteTrainer(trainerId) {
    selectedTrainerId = trainerId;
    
    // Find trainer name
    const trainer = trainers.find(t => t.id === trainerId);
    const trainerName = trainer ? trainer.name : 'this trainer';
    
    // Set confirmation message
    document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete ${trainerName}?`;
    
    // Show confirmation modal
    const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
    confirmationModal.show();
}

/**
 * Delete a trainer
 * @param {number} trainerId - The ID of the trainer to delete
 */
async function deleteTrainer(trainerId) {
    try {
        const response = await fetch(`/api/trainers/${trainerId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete trainer');
        }
        
        // Hide confirmation modal
        const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
        confirmationModal.hide();
        
        // Reset selected trainer
        selectedTrainerId = null;
        
        // Reload trainers
        loadTrainers();
        
        // Show success message
        showToast('Trainer deleted successfully', 'success');
        
    } catch (error) {
        console.error('Error deleting trainer:', error);
        showToast(error.message || 'Failed to delete trainer', 'error');
    }
}

/**
 * View trainer details
 * @param {number} trainerId - The ID of the trainer to view
 */
async function viewTrainerDetails(trainerId) {
    try {
        // Get trainer details
        const trainerResponse = await fetch(`/api/trainers/${trainerId}`);
        
        if (!trainerResponse.ok) {
            throw new Error('Failed to load trainer details');
        }
        
        const trainer = await trainerResponse.json();
        
        // Get trainer's assignments
        const assignmentsResponse = await fetch(`/api/assignments?trainer_id=${trainerId}`);
        
        if (!assignmentsResponse.ok) {
            throw new Error('Failed to load trainer assignments');
        }
        
        const assignments = await assignmentsResponse.json();
        
        // Populate details modal
        document.getElementById('detailTrainerName').textContent = trainer.name;
        document.getElementById('detailTrainerName').setAttribute('data-trainer-id', trainer.id);
        document.getElementById('detailTrainerSpecialty').textContent = trainer.specialty;
        document.getElementById('detailTrainerEmail').textContent = trainer.email;
        document.getElementById('detailTrainerPhone').textContent = trainer.phone;
        document.getElementById('detailTrainerHireDate').textContent = trainer.hire_date;
        document.getElementById('detailTrainerBio').textContent = trainer.bio || 'No bio available';
        
        // Display assignment count
        document.getElementById('assignmentCount').textContent = 
            `${assignments.length} ${assignments.length === 1 ? 'member' : 'members'} assigned`;
        
        // Display members list
        const membersList = document.getElementById('membersList');
        membersList.innerHTML = '';
        
        if (assignments.length === 0) {
            membersList.innerHTML = '<p class="text-center text-muted">No members assigned</p>';
        } else {
            const ul = document.createElement('ul');
            ul.className = 'list-group list-group-flush';
            
            assignments.forEach(assignment => {
                const li = document.createElement('li');
                li.className = 'list-group-item d-flex justify-content-between align-items-center';
                li.innerHTML = `
                    <span>${assignment.member_name}</span>
                    <span class="badge bg-primary">${formatDate(assignment.start_date)}</span>
                `;
                ul.appendChild(li);
            });
            
            membersList.appendChild(ul);
        }
        
        // Show details modal
        const detailsModal = new bootstrap.Modal(document.getElementById('trainerDetailsModal'));
        detailsModal.show();
        
    } catch (error) {
        console.error('Error loading trainer details:', error);
        showToast(error.message || 'Failed to load trainer details', 'error');
    }
}
