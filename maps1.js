// BioLynk - Google Maps Integration with Enhanced Info Windows

class MapManager {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.map = null;
        this.markers = [];
        this.radiusCircle = null;
        this.hospitalMarker = null;
        this.selectedLocation = null;
        this.options = {
            defaultCenter: { lat: 28.6139, lng: 77.2090 }, // Delhi
            defaultZoom: 13,
            radiusKm: 15,
            ...options
        };
        this.infoWindow = null;
        this.activeInfoWindow = null;
    }

    // Initialize the map
    async init() {
        const container = document.getElementById(this.containerId);
        if (!container) {
            console.error(`Map container #${this.containerId} not found`);
            return false;
        }

        // Create map with custom styling
        this.map = new google.maps.Map(container, {
            center: this.options.defaultCenter,
            zoom: this.options.defaultZoom,
            styles: this.getMapStyles(),
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true
        });

        // Initialize info window with custom styling - LARGER WIDTH
        this.infoWindow = new google.maps.InfoWindow({
            maxWidth: 400,
            disableAutoPan: false
        });

        // Add custom CSS for info windows
        this.addCustomStyles();

        return true;
    }

    // Add custom styles to document
    addCustomStyles() {
        if (document.getElementById('map-custom-styles')) return;

        const style = document.createElement('style');
        style.id = 'map-custom-styles';
        style.textContent = `
            .gm-style-iw-c {
                padding: 0 !important;
                border-radius: 20px !important;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
                overflow: hidden !important;
            }
            .gm-style-iw-d {
                overflow: hidden !important;
                padding: 0 !important;
            }
            .gm-style-iw-tc::after {
                background: #fff !important;
            }
            .gm-ui-hover-effect {
                top: 8px !important;
                right: 8px !important;
                background: #f3f4f6 !important;
                border-radius: 50% !important;
                width: 32px !important;
                height: 32px !important;
                opacity: 1 !important;
            }
            .gm-ui-hover-effect:hover {
                background: #e5e7eb !important;
            }
            .donor-info-card {
                font-family: 'Poppins', sans-serif;
            }
            @keyframes slideUp {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .donor-info-card {
                animation: slideUp 0.3s ease-out;
            }
        `;
        document.head.appendChild(style);
    }

    // Custom map styles for dark mode / healthcare theme
    getMapStyles() {
        return [
            {
                featureType: 'poi.medical',
                elementType: 'geometry',
                stylers: [{ color: '#fce4ec' }]
            },
            {
                featureType: 'poi.medical',
                elementType: 'labels.icon',
                stylers: [{ color: '#dc2626' }]
            },
            {
                featureType: 'water',
                elementType: 'geometry',
                stylers: [{ color: '#e3f2fd' }]
            },
            {
                featureType: 'landscape',
                elementType: 'geometry',
                stylers: [{ color: '#f5f5f5' }]
            },
            {
                featureType: 'road',
                elementType: 'geometry',
                stylers: [{ color: '#ffffff' }]
            },
            {
                featureType: 'road',
                elementType: 'geometry.stroke',
                stylers: [{ color: '#e5e7eb' }]
            }
        ];
    }

    // Get user's current location
    async getCurrentLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    resolve(location);
                },
                (error) => {
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        });
    }

    // Center map on location
    centerOn(location) {
        if (this.map) {
            this.map.setCenter(location);
            this.map.setZoom(15);
        }
    }
    
    // Focus on a specific donor marker
    focusOnDonor(donorId) {
        const markerData = this.markers.find(m => m.donor.id === donorId);
        if (markerData) {
            const position = markerData.marker.getPosition();
            this.map.setCenter(position);
            this.map.setZoom(16);
            // Trigger click to show info window
            google.maps.event.trigger(markerData.marker, 'click');
        }
    }

    // Add hospital marker at center
    addHospitalMarker(location, hospitalName = 'Hospital') {
        if (this.hospitalMarker) {
            this.hospitalMarker.setMap(null);
        }

        // Create custom hospital icon
        this.hospitalMarker = new google.maps.Marker({
            position: location,
            map: this.map,
            title: hospitalName,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 18,
                fillColor: '#2563eb',
                fillOpacity: 1,
                strokeColor: '#FFFFFF',
                strokeWeight: 4
            },
            label: {
                text: '🏥',
                fontSize: '16px'
            },
            zIndex: 1000
        });

        // Add info window for hospital
        this.hospitalMarker.addListener('click', () => {
            this.infoWindow.setContent(`
                <div class="donor-info-card" style="width: 280px;">
                    <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 20px; color: white;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div style="width: 50px; height: 50px; background: rgba(255,255,255,0.2); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px;">
                                🏥
                            </div>
                            <div>
                                <h3 style="font-weight: 700; font-size: 18px; margin: 0;">${hospitalName}</h3>
                                <p style="font-size: 12px; opacity: 0.9; margin: 4px 0 0 0;">Emergency Blood Center</p>
                            </div>
                        </div>
                    </div>
                    <div style="padding: 16px; background: white;">
                        <div style="display: flex; align-items: center; gap: 8px; color: #16a34a; font-size: 14px; font-weight: 600;">
                            <span style="width: 8px; height: 8px; background: #16a34a; border-radius: 50%; animation: pulse 2s infinite;"></span>
                            Connected to BioLynk Network
                        </div>
                    </div>
                </div>
            `);
            this.infoWindow.open(this.map, this.hospitalMarker);
        });

        this.centerOn(location);
        this.addRadiusCircle(location);
    }

    // Add 15km radius circle
    addRadiusCircle(center) {
        if (this.radiusCircle) {
            this.radiusCircle.setMap(null);
        }

        this.radiusCircle = new google.maps.Circle({
            map: this.map,
            center: center,
            radius: this.options.radiusKm * 1000, // Convert to meters
            fillColor: '#DC2626',
            fillOpacity: 0.08,
            strokeColor: '#DC2626',
            strokeOpacity: 0.4,
            strokeWeight: 2
        });

        // Fit map to circle bounds
        this.map.fitBounds(this.radiusCircle.getBounds());
    }

    // Add donor markers with enhanced info windows
    addDonorMarkers(donors) {
        // Clear existing donor markers
        this.clearDonorMarkers();

        donors.forEach((donor, index) => {
            if (!donor.location) return;

            const isAccepted = donor.hasAccepted;
            const isActive = donor.isActive !== false; // Default to active

            // Determine marker color based on status
            let markerColor = '#6B7280'; // Gray for inactive
            if (isAccepted) {
                markerColor = '#10B981'; // Green for accepted
            } else if (isActive) {
                markerColor = '#DC2626'; // Red for active
            }

            const marker = new google.maps.Marker({
                position: donor.location,
                map: this.map,
                title: donor.name,
                icon: {
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: isAccepted ? 14 : 11,
                    fillColor: markerColor,
                    fillOpacity: 1,
                    strokeColor: '#FFFFFF',
                    strokeWeight: isAccepted ? 4 : 3
                },
                animation: isAccepted ? google.maps.Animation.BOUNCE : null,
                zIndex: isAccepted ? 999 : 100 + index
            });

            // Enhanced click handler with detailed info
            marker.addListener('click', () => {
                const distance = this.calculateDistance(
                    this.hospitalMarker?.getPosition(),
                    donor.location
                ).toFixed(1);

                // Status styling
                let statusBg, statusText, statusLabel;
                if (isAccepted) {
                    statusBg = '#10B981';
                    statusText = '#ffffff';
                    statusLabel = '✓ Accepted Request';
                } else if (isActive) {
                    statusBg = '#dcfce7';
                    statusText = '#166534';
                    statusLabel = '● Available to Donate';
                } else {
                    statusBg = '#f3f4f6';
                    statusText = '#6b7280';
                    statusLabel = '○ Currently Unavailable';
                }

                // Calculate eligibility
                let eligibilityNote = '';
                if (donor.lastDonation) {
                    const lastDonation = new Date(donor.lastDonation);
                    const daysSince = Math.floor((new Date() - lastDonation) / (1000 * 60 * 60 * 24));
                    if (daysSince < 90) {
                        eligibilityNote = `<div style="background: #fef3c7; color: #92400e; padding: 8px 12px; border-radius: 8px; font-size: 12px; margin-top: 12px;">
                            ⚠️ Waiting period: ${90 - daysSince} days remaining
                        </div>`;
                    }
                }

                this.infoWindow.setContent(`
                    <div class="donor-info-card" style="width: 300px; overflow: hidden;">
                        <!-- Header with Blood Group -->
                        <div style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); padding: 20px; color: white; position: relative;">
                            <div style="display: flex; align-items: center; gap: 16px;">
                                <div style="width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid rgba(255,255,255,0.5);">
                                    <span style="font-size: 24px; font-weight: 800;">${donor.bloodGroup}</span>
                                </div>
                                <div style="flex: 1;">
                                    <h3 style="font-weight: 700; font-size: 18px; margin: 0 0 4px 0;">${donor.name}</h3>
                                    <div style="background: ${statusBg}; color: ${statusText}; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; display: inline-block;">
                                        ${statusLabel}
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Details -->
                        <div style="padding: 16px; background: white;">
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                                <div style="background: #f9fafb; padding: 12px; border-radius: 12px; text-align: center;">
                                    <div style="font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">Age</div>
                                    <div style="font-size: 20px; font-weight: 700; color: #111827;">${donor.age || '—'}</div>
                                    <div style="font-size: 11px; color: #9ca3af;">years</div>
                                </div>
                                <div style="background: #f9fafb; padding: 12px; border-radius: 12px; text-align: center;">
                                    <div style="font-size: 11px; color: #6b7280; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">Distance</div>
                                    <div style="font-size: 20px; font-weight: 700; color: #111827;">${distance}</div>
                                    <div style="font-size: 11px; color: #9ca3af;">km away</div>
                                </div>
                            </div>

                            ${donor.weight ? `
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; padding: 10px; background: #f9fafb; border-radius: 10px;">
                                <span style="color: #6b7280; font-size: 13px;">Weight</span>
                                <span style="font-weight: 600; color: #111827;">${donor.weight} kg</span>
                            </div>
                            ` : ''}

                            ${donor.lastDonation ? `
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding: 10px; background: #f9fafb; border-radius: 10px;">
                                <span style="color: #6b7280; font-size: 13px;">Last Donation</span>
                                <span style="font-weight: 600; color: #111827;">${new Date(donor.lastDonation).toLocaleDateString()}</span>
                            </div>
                            ` : `
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding: 10px; background: #ecfdf5; border-radius: 10px;">
                                <span style="color: #166534; font-size: 13px;">🎉 First-time donor</span>
                            </div>
                            `}

                            ${eligibilityNote}

                            ${isAccepted ? `
                            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 12px; border-radius: 12px; margin-top: 12px; text-align: center;">
                                <div style="font-weight: 700; font-size: 14px;">✓ On the way to hospital</div>
                                <div style="font-size: 12px; opacity: 0.9; margin-top: 4px;">ETA: ~${Math.ceil(parseFloat(distance) * 3)} minutes</div>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                `);
                this.infoWindow.open(this.map, marker);
            });

            // Store marker reference
            this.markers.push({ marker, donor });
        });
    }

    // Clear donor markers
    clearDonorMarkers() {
        this.markers.forEach(({ marker }) => marker.setMap(null));
        this.markers = [];
    }

    // Update single donor marker (for accepted state)
    updateDonorMarker(donorId, updates) {
        const markerData = this.markers.find(m => m.donor.id === donorId);
        if (markerData) {
            Object.assign(markerData.donor, updates);

            if (updates.hasAccepted) {
                markerData.marker.setIcon({
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 14,
                    fillColor: '#10B981',
                    fillOpacity: 1,
                    strokeColor: '#FFFFFF',
                    strokeWeight: 4
                });
                markerData.marker.setAnimation(google.maps.Animation.BOUNCE);

                // Stop bouncing after 3 seconds
                setTimeout(() => {
                    markerData.marker.setAnimation(null);
                }, 3000);
            }
        }
    }

    // Calculate distance between two points in km
    calculateDistance(from, to) {
        if (!from || !to) return 0;

        const fromLatLng = from instanceof google.maps.LatLng ? from : new google.maps.LatLng(from);
        const toLatLng = to instanceof google.maps.LatLng ? to : new google.maps.LatLng(to.lat, to.lng);

        return google.maps.geometry.spherical.computeDistanceBetween(fromLatLng, toLatLng) / 1000;
    }

    // Get donors within radius
    getDonorsInRadius(donors, center) {
        return donors.filter(donor => {
            if (!donor.location) return false;
            const distance = this.calculateDistance(center, donor.location);
            return distance <= this.options.radiusKm;
        });
    }

    // Enable manual pin drop for location selection
    enablePinDrop(callback) {
        // Add draggable marker
        const marker = new google.maps.Marker({
            position: this.map.getCenter(),
            map: this.map,
            draggable: true,
            title: 'Drag to set your location',
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 14,
                fillColor: '#3B82F6',
                fillOpacity: 1,
                strokeColor: '#FFFFFF',
                strokeWeight: 4
            }
        });

        // Update selected location on drag end
        marker.addListener('dragend', () => {
            this.selectedLocation = {
                lat: marker.getPosition().lat(),
                lng: marker.getPosition().lng()
            };
            if (callback) callback(this.selectedLocation);
        });

        // Also allow clicking on map
        this.map.addListener('click', (e) => {
            marker.setPosition(e.latLng);
            this.selectedLocation = {
                lat: e.latLng.lat(),
                lng: e.latLng.lng()
            };
            if (callback) callback(this.selectedLocation);
        });

        // Set initial position
        this.selectedLocation = {
            lat: marker.getPosition().lat(),
            lng: marker.getPosition().lng()
        };

        return marker;
    }

    // Simulate donor movement (for demo)
    simulateDonorMovement(donorId) {
        const markerData = this.markers.find(m => m.donor.id === donorId);
        if (!markerData) return;

        const hospitalPos = this.hospitalMarker.getPosition();
        const donorPos = markerData.marker.getPosition();

        // Calculate direction towards hospital
        const latDiff = hospitalPos.lat() - donorPos.lat();
        const lngDiff = hospitalPos.lng() - donorPos.lng();

        const steps = 20;
        let step = 0;

        const moveInterval = setInterval(() => {
            if (step >= steps) {
                clearInterval(moveInterval);
                return;
            }

            const newLat = donorPos.lat() + (latDiff / steps) * (step + 1);
            const newLng = donorPos.lng() + (lngDiff / steps) * (step + 1);

            markerData.marker.setPosition({ lat: newLat, lng: newLng });
            step++;
        }, 500);
    }

    // Get selected location
    getSelectedLocation() {
        return this.selectedLocation;
    }
}

// Export for global use
window.MapManager = MapManager;
