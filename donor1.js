// BioLynx - Donor Logic (Async Version for Firebase)

const firebaseConfig = {
    apiKey: "AIzaSyD7sy6fRvdOfiQ0kkk4qgqMLSr2o1NXpcA",
    authDomain: "biolynx-db1.firebaseapp.com",
    databaseURL: "https://biolynx-db1-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "biolynx-db1",
    storageBucket: "biolynx-db1.firebasestorage.app",
    messagingSenderId: "307559800167",
    appId: "1:307559800167:web:85a1bd438911921022a3c2",
    measurementId: "G-EL6HVCWNQN"
};

class DonorManager {
    constructor() {
        this.donor = null;
        this.inactiveTimer = null;
        this.reminderTimer = null;
        this.MAX_DAILY_DONATIONS = 1; // Changed from 2 to 1 for health safety
        this.MIN_DONATION_GAP_DAYS = 90; // 3 months between donations
        this.MIN_AGE = 18;
        this.MIN_WEIGHT = 50; // kg
    }

    // Initialize donor from storage (async)
    async init() {
        this.donor = await getDonor();
        if (this.donor) {
            await this.checkAndUpdateStatus();
        }
        return this.donor;
    }

    // Validate donor eligibility
    validateEligibility(donorData) {
        const errors = [];
        const warnings = [];

        // Age check
        if (donorData.age < this.MIN_AGE) {
            errors.push(`You must be at least ${this.MIN_AGE} years old to donate blood.`);
        }

        // Weight check
        if (donorData.weight < this.MIN_WEIGHT) {
            errors.push(`You must weigh at least ${this.MIN_WEIGHT} kg to donate blood.`);
        }

        // Last donation check - STRICT 90-day rule
        if (donorData.lastDonation) {
            const lastDate = new Date(donorData.lastDonation);
            const today = new Date();
            const daysSinceDonation = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

            if (daysSinceDonation < this.MIN_DONATION_GAP_DAYS) {
                const daysRemaining = this.MIN_DONATION_GAP_DAYS - daysSinceDonation;
                const nextEligibleDate = new Date(lastDate.getTime() + this.MIN_DONATION_GAP_DAYS * 24 * 60 * 60 * 1000);

                warnings.push({
                    message: `Your last donation was ${daysSinceDonation} days ago. You need to wait ${daysRemaining} more days for your health and safety.`,
                    nextEligibleDate: nextEligibleDate.toLocaleDateString(),
                    forceInactive: true
                });
            }
        }

        return {
            isEligible: errors.length === 0,
            canDonate: errors.length === 0 && warnings.filter(w => w.forceInactive).length === 0,
            errors,
            warnings
        };
    }

    // Register new donor (async)
    async register(donorData) {
        const validation = this.validateEligibility(donorData);

        if (!validation.isEligible) {
            return { success: false, validation };
        }

        // Additional medical validation
        const medicalValidation = this.validateMedicalHistory(donorData.medical, donorData.lifestyle);
        if (!medicalValidation.isEligible) {
            return {
                success: false,
                validation: {
                    isEligible: false,
                    errors: medicalValidation.errors
                }
            };
        }

        const donor = {
            id: generateId(),
            name: donorData.name,
            bloodGroup: donorData.bloodGroup,
            age: parseInt(donorData.age),
            weight: parseInt(donorData.weight),
            // Contact Info
            phone: donorData.phone,
            email: donorData.email,
            // Medical & Lifestyle
            medicalHistory: donorData.medical || [],
            lifestyle: donorData.lifestyle || {},

            password: donorData.password, // In real app, this would be hashed
            lastDonation: donorData.lastDonation || null,
            location: donorData.location,
            isActive: validation.canDonate, // Inactive if waiting period not met
            isEligible: validation.isEligible,
            inactiveUntil: null,
            registeredAt: new Date().toISOString(),
            todayAcceptedCount: 0
        };

        await saveDonor(donor);
        this.donor = donor;

        return {
            success: true,
            donor,
            validation,
            forceInactive: !validation.canDonate
        };
    }

    // Validate medical history and lifestyle
    validateMedicalHistory(medical = [], lifestyle = {}) {
        const errors = [];

        // Permanent deferrals
        if (medical.includes('hiv')) errors.push("Permanent deferral due to HIV/AIDS history.");
        if (medical.includes('hepatitis')) errors.push("Permanent deferral due to Hepatitis history.");
        if (medical.includes('heart')) errors.push("Deferral due to heart disease history.");
        if (lifestyle.drugUse) errors.push("Deferral due to drug use history.");

        // Temporary deferrals (could be handled as warnings in a real system, but blocking for safety here)
        if (medical.includes('malaria')) errors.push("Temporary deferral: Recent Malaria (3 months).");
        if (medical.includes('tuberculosis')) errors.push("Deferral due to Tuberculosis history.");
        if (lifestyle.tattoo === 'yes') errors.push("Temporary deferral: Recent tattoo/piercing (6 months).");

        return {
            isEligible: errors.length === 0,
            errors
        };
    }

    // Login donor (async)
    async login(name, password) {
        const donors = await getAllDonors();
        const donor = donors.find(d => d.name === name && d.password === password);

        if (donor) {
            // Update current donor reference
            await saveDonor(donor);
            this.donor = donor;
            await this.checkAndUpdateStatus();
            return { success: true, donor: this.donor };
        }

        return { success: false, error: 'Invalid credentials' };
    }

    // Update donor profile (async)
    async updateProfile(updatedData) {
        if (!this.donor) return { success: false, error: 'Not logged in' };

        // fields allowed to update
        if (updatedData.phone) this.donor.phone = updatedData.phone;
        if (updatedData.email) this.donor.email = updatedData.email;
        if (updatedData.weight) this.donor.weight = parseInt(updatedData.weight);

        // Medical updates require re-validation
        let statusChanged = false;
        let validationWarnings = [];

        if (updatedData.medical) {
            this.donor.medicalHistory = updatedData.medical;

            // Re-validate medical history
            const medicalValidation = this.validateMedicalHistory(this.donor.medicalHistory, this.donor.lifestyle);
            if (!medicalValidation.isEligible) {
                this.donor.isEligible = false;
                this.donor.isActive = false;
                statusChanged = true;
                validationWarnings = medicalValidation.errors;
            } else {
                // If previously ineligible due to medical, might become eligible (simplified logic)
                // For safety, we only downgrade status automatically. 
                // To regain eligibility after permanent deferral would require manual reset (not implemented)
            }
        }

        await saveDonor(this.donor);
        await updateDonorStatus(this.donor.id, {
            isActive: this.donor.isActive,
            isEligible: this.donor.isEligible
        });

        return {
            success: true,
            donor: this.donor,
            statusChanged,
            warnings: validationWarnings
        };
    }

    // Check and update donor status (async)
    async checkAndUpdateStatus() {
        if (!this.donor) return;

        // Check if inactive period has expired
        if (this.donor.inactiveUntil) {
            const inactiveUntil = new Date(this.donor.inactiveUntil);
            if (new Date() >= inactiveUntil) {
                await this.setActive(true);
                this.donor.inactiveUntil = null;
                await saveDonor(this.donor);
            }
        }

        // Re-check donation gap eligibility - STRICT enforcement
        if (this.donor.lastDonation) {
            const validation = this.validateEligibility(this.donor);
            if (!validation.canDonate) {
                this.donor.isActive = false;
                await saveDonor(this.donor);
            }
        }
    }

    // Set active status (async)
    async setActive(active) {
        if (!this.donor) return false;

        // Check if donor is in waiting period - STRICT 90-day rule
        if (active && this.donor.lastDonation) {
            const validation = this.validateEligibility(this.donor);
            if (!validation.canDonate) {
                return { success: false, reason: 'waiting_period', validation };
            }
        }

        // Check daily limit (now 1 per day for health safety)
        if (active && this.donor.todayAcceptedCount >= this.MAX_DAILY_DONATIONS) {
            return { success: false, reason: 'daily_limit' };
        }

        this.donor.isActive = active;
        this.donor.inactiveUntil = null;
        await saveDonor(this.donor);
        await updateDonorStatus(this.donor.id, { isActive: active, inactiveUntil: null });

        return { success: true };
    }

    // Schedule inactive period (async)
    async scheduleInactive(hours) {
        if (!this.donor) return false;

        const inactiveUntil = new Date(Date.now() + hours * 60 * 60 * 1000);

        this.donor.isActive = false;
        this.donor.inactiveUntil = inactiveUntil.toISOString();
        await saveDonor(this.donor);
        await updateDonorStatus(this.donor.id, {
            isActive: false,
            inactiveUntil: inactiveUntil.toISOString()
        });

        // Clear any existing timers
        if (this.inactiveTimer) clearTimeout(this.inactiveTimer);
        if (this.reminderTimer) clearTimeout(this.reminderTimer);

        // Set timer to reactivate
        this.inactiveTimer = setTimeout(async () => {
            await this.setActive(true);
            this.donor.inactiveUntil = null;
            await saveDonor(this.donor);
            notificationManager.showToast('Your inactive period has ended. You are now available for requests.', 'info');
        }, hours * 60 * 60 * 1000);

        // Set reminder 15 minutes before
        const reminderTime = (hours * 60 - 15) * 60 * 1000;
        if (reminderTime > 0) {
            this.reminderTimer = setTimeout(() => {
                notificationManager.showInactiveReminder(15);
            }, reminderTime);
        }

        return true;
    }

    // Get remaining inactive time
    getRemainingInactiveTime() {
        if (!this.donor || !this.donor.inactiveUntil) return null;

        const inactiveUntil = new Date(this.donor.inactiveUntil);
        const remaining = inactiveUntil - new Date();

        if (remaining <= 0) return null;

        const hours = Math.floor(remaining / (60 * 60 * 1000));
        const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));

        return { hours, minutes, totalMs: remaining };
    }

    // Accept blood request - UPDATED with stricter limits (async)
    async acceptRequest(request) {
        if (!this.donor) return { success: false, reason: 'not_logged_in' };

        // Check if donor is active
        if (!this.donor.isActive) {
            return { success: false, reason: 'inactive' };
        }

        // Check if donor already has an active accepted request
        if (this.donor.currentAcceptedRequestId) {
            return { success: false, reason: 'already_has_request' };
        }

        // STRICT: Check if donor has donated in the last 90 days
        if (this.donor.lastDonation) {
            const lastDate = new Date(this.donor.lastDonation);
            const daysSince = Math.floor((new Date() - lastDate) / (1000 * 60 * 60 * 24));

            if (daysSince < this.MIN_DONATION_GAP_DAYS) {
                const daysRemaining = this.MIN_DONATION_GAP_DAYS - daysSince;
                return {
                    success: false,
                    reason: 'donation_gap_not_met',
                    daysRemaining: daysRemaining,
                    message: `For your health and safety, you must wait ${daysRemaining} more days before your next donation.`
                };
            }
        }

        // Check daily limit (now 1 per day)
        if (this.donor.todayAcceptedCount >= this.MAX_DAILY_DONATIONS) {
            return { success: false, reason: 'daily_limit' };
        }

        // Record the acceptance
        const acceptedRequest = {
            ...request,
            status: 'accepted',
            respondedAt: new Date().toISOString()
        };

        await saveDonorRequest(this.donor.id, acceptedRequest);

        // Set current accepted request
        this.donor.currentAcceptedRequestId = request.id;

        // Update counts
        this.donor.todayAcceptedCount = (this.donor.todayAcceptedCount || 0) + 1;

        // After accepting, donor becomes inactive automatically for health safety
        this.donor.isActive = false;

        // Set the last donation date to today (assuming donation will happen)
        this.donor.lastDonation = new Date().toISOString();

        // Calculate next eligible date (90 days from now)
        const nextEligibleDate = new Date();
        nextEligibleDate.setDate(nextEligibleDate.getDate() + this.MIN_DONATION_GAP_DAYS);

        this.donor.autoInactiveReason = 'donation_completed';
        this.donor.nextActiveDate = nextEligibleDate.toISOString();

        await saveDonor(this.donor);
        await updateDonorStatus(this.donor.id, {
            isActive: this.donor.isActive,
            todayAcceptedCount: this.donor.todayAcceptedCount,
            currentAcceptedRequestId: this.donor.currentAcceptedRequestId,
            lastDonation: this.donor.lastDonation
        });

        return {
            success: true,
            nextEligibleDate: nextEligibleDate.toLocaleDateString(),
            message: `Thank you for your donation! For your health, your next donation will be available on ${nextEligibleDate.toLocaleDateString()} (90 days from now).`
        };
    }

    // Clear current accepted request (when donation is complete) (async)
    async clearCurrentAcceptedRequest() {
        if (!this.donor) return;

        this.donor.currentAcceptedRequestId = null;
        await saveDonor(this.donor);
        await updateDonorStatus(this.donor.id, { currentAcceptedRequestId: null });
    }

    // Ignore blood request (async)
    async ignoreRequest(request) {
        if (!this.donor) return { success: false };

        const ignoredRequest = {
            ...request,
            status: 'ignored',
            respondedAt: new Date().toISOString()
        };

        await saveDonorRequest(this.donor.id, ignoredRequest);

        return { success: true };
    }

    // Get request history for this donor (async)
    async getRequestHistory() {
        if (!this.donor) return [];
        return await getDonorRequests(this.donor.id);
    }

    // Get next eligible donation date
    getNextEligibleDate() {
        if (!this.donor || !this.donor.lastDonation) {
            return new Date(); // Already eligible
        }

        const lastDate = new Date(this.donor.lastDonation);
        return new Date(lastDate.getTime() + this.MIN_DONATION_GAP_DAYS * 24 * 60 * 60 * 1000);
    }

    // Get current donor
    getCurrentDonor() {
        return this.donor;
    }

    // Logout (async)
    async logout() {
        this.donor = null;
        if (this.inactiveTimer) clearTimeout(this.inactiveTimer);
        if (this.reminderTimer) clearTimeout(this.reminderTimer);
        await removeData(STORAGE_KEYS?.DONOR || 'donors');
        // Also clear local session
        localStorage.removeItem('biolynk_current_donor_id');
    }
}

// Create global instance
const donorManager = new DonorManager();