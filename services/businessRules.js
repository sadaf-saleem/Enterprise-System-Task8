/**
 * Business Rule Engine
 * Handles enterprise validation checks before processing requests.
 */
class BusinessRules {
    static validateAssetRequest(data) {
        const errors = [];

        // Rule 1: Title Length & Formatting
        if (!data.title || data.title.trim().length < 5) {
            errors.push('Request title must be at least 5 characters long.');
        }

        // Rule 2: Cost Boundary
        if (data.estimated_cost <= 0) {
            errors.push('Estimated cost must be greater than $0.');
        }

        // Rule 3: Budget Limit Alert ($50,000 max single request)
        if (data.estimated_cost > 50000) {
            errors.push('Single request cannot exceed executive threshold of $50,000.');
        }

        // Rule 4: Quantity Constraint
        if (data.quantity <= 0 || data.quantity > 500) {
            errors.push('Quantity must be between 1 and 500 units.');
        }

        // Rule 5: Justification Requirement
        if (!data.justification || data.justification.trim().length < 15) {
            errors.push('Business justification must be detailed (minimum 15 characters).');
        }

        // Rule 6: Urgency & Cost Rule (Critical items must have justification > 30 chars)
        if (data.urgency === 'Critical' && data.justification.trim().length < 30) {
            errors.push('Critical urgency requests require high-detail justification (>30 chars).');
        }

        // Rule 7: Valid Category List
        const allowedCategories = ['Hardware', 'Software', 'Infrastructure', 'Services', 'Maintenance'];
        if (!allowedCategories.includes(data.category)) {
            errors.push('Invalid asset category selected.');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }
}

module.exports = BusinessRules;