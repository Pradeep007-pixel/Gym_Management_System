// plans.js - JavaScript for subscription plans management

let plans = [];
let selectedPlanId = null;

/**
 * Initialize the plans page
 */
document.addEventListener('DOMContentLoaded', function() {
    loadPlans();
    
    // Setup event listeners
    document.getElementById('savePlanBtn').addEventListener('click', savePlan);
    
    // Confirmation modal setup
    document.getElementById('confirmActionBtn').addEventListener('click', function() {
        if (selectedPlanId) {
            deletePlan(selectedPlanId);
        }
    });
    
    // Reset plan form when modal is opened for a new plan
    const planModal = document.getElementById('planModal');
    planModal.addEventListener('show.bs.modal', function(event) {
        const button = event.relatedTarget;
        if (!button || !button.getAttribute('data-plan-id')) {
            // New plan
            resetPlanForm();
            document.getElementById('planModalLabel').textContent = 'Add New Plan';
        }
    });
});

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
        
        // Display plans
        displayPlans();
        
    } catch (error) {
        console.error('Error loading plans:', error);
        showToast(error.message || 'Failed to load plans', 'error');
    }
}

/**
 * Display plans in cards
 */
function displayPlans() {
    const container = document.getElementById('plansContainer');
    container.innerHTML = '';
    
    if (plans.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>No subscription plans found
                </div>
                <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#planModal">
                    <i class="fas fa-plus me-1"></i>Add New Plan
                </button>
            </div>
        `;
        return;
    }
    
    // Define card colors for different plans
    const cardColors = ['primary', 'success', 'info', 'warning'];
    
    plans.forEach((plan, index) => {
        const colorIndex = index % cardColors.length;
        const cardColor = cardColors[colorIndex];
        
        const col = document.createElement('div');
        col.className = 'col-md-3 mb-4';
        
        col.innerHTML = `
            <div class="card plan-card h-100 border-${cardColor}">
                <div class="card-header bg-${cardColor} text-white">
                    <h5 class="card-title mb-0">${plan.name}</h5>
                </div>
                <div class="card-body text-center">
                    <div class="plan-price mb-3">
                        <span class="price-currency">$</span>${plan.price.toFixed(2)}
                        <span class="price-period">/ ${plan.duration_months} ${plan.duration_months === 1 ? 'month' : 'months'}</span>
                    </div>
                    
                    <div class="mb-4">
                        <p>${plan.description || 'No description available'}</p>
                    </div>
                    
                    <div class="d-flex justify-content-between mt-auto">
                        <button class="btn btn-sm btn-${cardColor}" onclick="editPlan(${plan.id})">
                            <i class="fas fa-edit me-1"></i>Edit
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="confirmDeletePlan(${plan.id})">
                            <i class="fas fa-trash me-1"></i>Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(col);
    });
}

/**
 * Reset the plan form
 */
function resetPlanForm() {
    document.getElementById('planForm').reset();
    document.getElementById('planId').value = '';
    document.getElementById('planDuration').value = '1';
    document.getElementById('planPrice').value = '0.00';
}

/**
 * Edit a plan
 * @param {number} planId - The ID of the plan to edit
 */
async function editPlan(planId) {
    try {
        const response = await fetch(`/api/plans/${planId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load plan details');
        }
        
        const plan = await response.json();
        
        // Populate form
        document.getElementById('planId').value = plan.id;
        document.getElementById('planName').value = plan.name;
        document.getElementById('planDuration').value = plan.duration_months;
        document.getElementById('planPrice').value = plan.price;
        document.getElementById('planDescription').value = plan.description || '';
        
        // Update modal title
        document.getElementById('planModalLabel').textContent = 'Edit Plan';
        
        // Show modal
        const planModal = new bootstrap.Modal(document.getElementById('planModal'));
        planModal.show();
        
    } catch (error) {
        console.error('Error loading plan:', error);
        showToast(error.message || 'Failed to load plan details', 'error');
    }
}

/**
 * Save a plan (create or update)
 */
async function savePlan() {
    try {
        // Get form values
        const planId = document.getElementById('planId').value;
        const name = document.getElementById('planName').value;
        const duration = document.getElementById('planDuration').value;
        const price = document.getElementById('planPrice').value;
        const description = document.getElementById('planDescription').value;
        
        // Validate required fields
        if (!name || !duration || !price) {
            showToast('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate numeric fields
        if (isNaN(duration) || duration < 1 || isNaN(price) || price < 0) {
            showToast('Duration and price must be valid numbers', 'warning');
            return;
        }
        
        // Prepare plan data
        const planData = {
            name,
            duration_months: parseInt(duration),
            price: parseFloat(price),
            description
        };
        
        let response;
        
        if (planId) {
            // Update existing plan
            response = await fetch(`/api/plans/${planId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(planData)
            });
        } else {
            // Create new plan
            response = await fetch('/api/plans', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(planData)
            });
        }
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save plan');
        }
        
        // Hide modal
        const planModal = bootstrap.Modal.getInstance(document.getElementById('planModal'));
        planModal.hide();
        
        // Reload plans
        loadPlans();
        
        // Show success message
        showToast(`Plan ${planId ? 'updated' : 'added'} successfully`, 'success');
        
    } catch (error) {
        console.error('Error saving plan:', error);
        showToast(error.message || 'Failed to save plan', 'error');
    }
}

/**
 * Confirm delete plan
 * @param {number} planId - The ID of the plan to delete
 */
function confirmDeletePlan(planId) {
    selectedPlanId = planId;
    
    // Find plan name
    const plan = plans.find(p => p.id === planId);
    const planName = plan ? plan.name : 'this plan';
    
    // Set confirmation message
    document.getElementById('confirmationMessage').textContent = `Are you sure you want to delete ${planName}?`;
    
    // Show confirmation modal
    const confirmationModal = new bootstrap.Modal(document.getElementById('confirmationModal'));
    confirmationModal.show();
}

/**
 * Delete a plan
 * @param {number} planId - The ID of the plan to delete
 */
async function deletePlan(planId) {
    try {
        const response = await fetch(`/api/plans/${planId}`, {
            method: 'DELETE'
        });
        
        // Check for error response
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete plan');
        }
        
        // Hide confirmation modal
        const confirmationModal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
        confirmationModal.hide();
        
        // Reset selected plan
        selectedPlanId = null;
        
        // Reload plans
        loadPlans();
        
        // Show success message
        showToast('Plan deleted successfully', 'success');
        
    } catch (error) {
        console.error('Error deleting plan:', error);
        showToast(error.message || 'Failed to delete plan', 'error');
    }
}
