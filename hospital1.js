// BioLynx - Hospital Logic

class HospitalManager {
    constructor() {
        this.hospital = null;
        this.mapManager = null;
        this.activeDonors = [];
    }

    // Initialize hospital
    init(hospitalData) {
        this.hospital = {
            id: generateId(),
            name: hospitalData?.name || 'City General Hospital',
            location: hospitalData?.location || { lat: 28.6139, lng: 77.2090 },
            ...hospitalData
        };
        saveHospital(this.hospital);

        // Initialize simulated donors
        initSimulatedDonors();

        return this.hospital;
    }

    // Set map manager reference
    setMapManager(mapManager) {
        this.mapManager = mapManager;
    }

    // Get eligible donors for a blood group
    getEligibleDonors(bloodGroup = null) {
        const allDonors = getAllDonors();

        return allDonors.filter(donor => {
            // Filter by blood group if specified
            if (bloodGroup && donor.bloodGroup !== bloodGroup) {
                // Also check compatible blood groups
                const compatible = this.getCompatibleDonors(bloodGroup);
                if (!compatible.includes(donor.bloodGroup)) {
                    return false;
                }
            }

            // Must be active
            if (!donor.isActive) return false;

            // Must be eligible
            if (!donor.isEligible) return false;

            // Must have location
            if (!donor.location) return false;

            // Check if within radius (if hospital location set)
            if (this.hospital?.location && this.mapManager) {
                const distance = this.mapManager.calculateDistance(
                    this.hospital.location,
                    donor.location
                );
                if (distance > 15) return false; // 15km radius
            }

            return true;
        });
    }

    // Get compatible blood group donors
    getCompatibleDonors(requiredBloodGroup) {
        const compatibility = {
            'A+': ['A+', 'A-', 'O+', 'O-'],
            'A-': ['A-', 'O-'],
            'B+': ['B+', 'B-', 'O+', 'O-'],
            'B-': ['B-', 'O-'],
            'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
            'AB-': ['A-', 'B-', 'AB-', 'O-'],
            'O+': ['O+', 'O-'],
            'O-': ['O-']
        };

        return compatibility[requiredBloodGroup] || [requiredBloodGroup];
    }

    // Send emergency blood request
    sendEmergencyRequest(bloodGroup, quantity) {
        if (!this.hospital) {
            return { success: false, error: 'Hospital not initialized' };
        }

        const request = {
            id: generateId(),
            hospitalId: this.hospital.id,
            hospitalName: this.hospital.name,
            hospitalLocation: this.hospital.location,
            bloodGroup: bloodGroup,
            quantity: parseInt(quantity),
            status: 'pending',
            createdAt: new Date().toISOString(),
            responses: []
        };

        // Save request
        saveRequest(request);

        // Get eligible donors
        const eligibleDonors = this.getEligibleDonors(bloodGroup);

        // Track notified donors
        request.notifiedDonors = eligibleDonors.map(d => d.id);

        // Update request with notified donors
        updateRequest(request.id, { notifiedDonors: request.notifiedDonors });

        return {
            success: true,
            request,
            eligibleDonorsCount: eligibleDonors.length,
            eligibleDonors
        };
    }

    // Record donor response to request
    recordDonorResponse(requestId, donorId, accepted) {
        const requests = getRequests();
        const request = requests.find(r => r.id === requestId);

        if (request) {
            if (!request.responses) request.responses = [];

            request.responses.push({
                donorId,
                accepted,
                respondedAt: new Date().toISOString()
            });

            if (accepted) {
                // Update donor marker on map
                if (this.mapManager) {
                    this.mapManager.updateDonorMarker(donorId, { hasAccepted: true });

                    // Start simulated movement
                    setTimeout(() => {
                        this.mapManager.simulateDonorMovement(donorId);
                    }, 1000);
                }
            }

            updateRequest(requestId, { responses: request.responses });
        }
    }

    // Get request statistics
    getRequestStats() {
        const requests = getRequests();

        return {
            total: requests.length,
            pending: requests.filter(r => r.status === 'pending').length,
            fulfilled: requests.filter(r => r.status === 'fulfilled').length,
            today: requests.filter(r => {
                return new Date(r.createdAt).toDateString() === new Date().toDateString();
            }).length
        };
    }

    // Get all requests
    getAllRequests() {
        return getRequests();
    }

    // Update donor markers on map
    updateMapWithDonors(bloodGroup = null) {
        if (!this.mapManager) return;

        const donors = bloodGroup ?
            this.getEligibleDonors(bloodGroup) :
            getAllDonors().filter(d => d.location);

        this.mapManager.addDonorMarkers(donors);
        this.activeDonors = donors;

        return donors.length;
    }

    // Get current hospital
    getHospital() {
        return this.hospital;
    }

    // Get donor count by status
    getDonorCounts() {
        const allDonors = getAllDonors();
        const inRadius = this.hospital?.location && this.mapManager ?
            allDonors.filter(d => {
                if (!d.location) return false;
                const distance = this.mapManager.calculateDistance(this.hospital.location, d.location);
                return distance <= 15;
            }) : allDonors;

        return {
            total: inRadius.length,
            active: inRadius.filter(d => d.isActive).length,
            inactive: inRadius.filter(d => !d.isActive).length,
            byBloodGroup: this.countByBloodGroup(inRadius)
        };
    }

    // Count donors by blood group
    countByBloodGroup(donors) {
        const counts = {};
        const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

        groups.forEach(group => {
            counts[group] = donors.filter(d => d.bloodGroup === group && d.isActive).length;
        });

        return counts;
    }
}

// Create global instance
const hospitalManager = new HospitalManager();
