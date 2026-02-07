// BioLynx - Firebase Realtime Database Storage Utility
// This file provides data storage functions using Firebase Realtime Database

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.3.1/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  update,
  remove,
  child,
  onValue,
  query,
  orderByChild,
  equalTo,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.3.1/firebase-database.js";

// Firebase Configuration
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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

// Database path constants
const DB_PATHS = {
  DONORS: 'donors',
  HOSPITALS: 'hospitals',
  REQUESTS: 'requests',
  DONATIONS: 'donations',
  DONOR_REQUESTS: 'donor_requests',
  CURRENT_DONOR: 'current_session/donor',
  CURRENT_HOSPITAL: 'current_session/hospital'
};

// Local cache for current session (to avoid repeated reads)
let currentDonorCache = null;
let currentHospitalCache = null;

// ==================== UTILITY FUNCTIONS ====================

// Generate unique ID
function generateId() {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ==================== GENERIC DATA FUNCTIONS ====================

// Save data to Firebase
async function saveData(path, data) {
  try {
    const dbRef = ref(database, path);
    await set(dbRef, data);
    return true;
  } catch (e) {
    console.error('Error saving to Firebase:', e);
    return false;
  }
}

// Get data from Firebase
async function getData(path) {
  try {
    const dbRef = ref(database, path);
    const snapshot = await get(dbRef);
    return snapshot.exists() ? snapshot.val() : null;
  } catch (e) {
    console.error('Error reading from Firebase:', e);
    return null;
  }
}

// Remove data from Firebase
// async function removeData(path) {
//   try {
//     const dbRef = ref(database, path);
//     await remove(dbRef);
//     return true;
//   } catch (e) {
//     console.error('Error removing from Firebase:', e);
//     return false;
//   }
// }

// ==================== DONOR FUNCTIONS ====================

// Save donor to Firebase
async function saveDonor(donor) {
  try {
    // Save to donors collection
    const donorRef = ref(database, `${DB_PATHS.DONORS}/${donor.id}`);
    await set(donorRef, donor);

    // Cache locally for session
    currentDonorCache = donor;

    // Also save to localStorage for session persistence
    localStorage.setItem('biolynk_current_donor_id', donor.id);

    return true;
  } catch (e) {
    console.error('Error saving donor:', e);
    return false;
  }
}

// Get current logged-in donor
async function getDonor() {
  try {
    // Check cache first
    if (currentDonorCache) {
      return currentDonorCache;
    }

    // Check localStorage for session ID
    const donorId = localStorage.getItem('biolynk_current_donor_id');
    if (donorId) {
      const donor = await getDonorById(donorId);
      if (donor) {
        currentDonorCache = donor;
        return donor;
      }
    }

    return null;
  } catch (e) {
    console.error('Error getting donor:', e);
    return null;
  }
}

// Get donor by ID
async function getDonorById(donorId) {
  try {
    const donorRef = ref(database, `${DB_PATHS.DONORS}/${donorId}`);
    const snapshot = await get(donorRef);
    return snapshot.exists() ? snapshot.val() : null;
  } catch (e) {
    console.error('Error getting donor by ID:', e);
    return null;
  }
}

// Get all donors
async function getAllDonors() {
  try {
    const donorsRef = ref(database, DB_PATHS.DONORS);
    const snapshot = await get(donorsRef);

    if (snapshot.exists()) {
      const donorsObj = snapshot.val();
      return Object.values(donorsObj);
    }
    return [];
  } catch (e) {
    console.error('Error getting all donors:', e);
    return [];
  }
}

// Update donor status
async function updateDonorStatus(donorId, updates) {
  try {
    const donorRef = ref(database, `${DB_PATHS.DONORS}/${donorId}`);
    await update(donorRef, updates);

    // Update cache if it's the current donor
    if (currentDonorCache && currentDonorCache.id === donorId) {
      currentDonorCache = { ...currentDonorCache, ...updates };
    }

    return true;
  } catch (e) {
    console.error('Error updating donor status:', e);
    return false;
  }
}

// Find donor by name and password (for login)
async function findDonorByCredentials(name, password) {
  try {
    const donors = await getAllDonors();
    return donors.find(d => d.name === name && d.password === password) || null;
  } catch (e) {
    console.error('Error finding donor:', e);
    return null;
  }
}

// Logout donor
// function logoutDonor() {
//   currentDonorCache = null;
//   localStorage.removeItem('biolynk_current_donor_id');
// }

// ==================== HOSPITAL FUNCTIONS ====================

// Save hospital to Firebase
async function saveHospital(hospital) {
  try {
    // Save to hospitals collection
    const hospitalRef = ref(database, `${DB_PATHS.HOSPITALS}/${hospital.id}`);
    await set(hospitalRef, hospital);

    // Cache locally for session
    currentHospitalCache = hospital;

    // Also save to localStorage for session persistence
    localStorage.setItem('biolynk_current_hospital_id', hospital.id);

    return true;
  } catch (e) {
    console.error('Error saving hospital:', e);
    return false;
  }
}

// Get current logged-in hospital
async function getHospital() {
  try {
    // Check cache first
    if (currentHospitalCache) {
      return currentHospitalCache;
    }

    // Check localStorage for session ID
    const hospitalId = localStorage.getItem('biolynk_current_hospital_id');
    if (hospitalId) {
      const hospital = await getHospitalById(hospitalId);
      if (hospital) {
        currentHospitalCache = hospital;
        return hospital;
      }
    }

    return null;
  } catch (e) {
    console.error('Error getting hospital:', e);
    return null;
  }
}

// Get hospital by ID
async function getHospitalById(hospitalId) {
  try {
    const hospitalRef = ref(database, `${DB_PATHS.HOSPITALS}/${hospitalId}`);
    const snapshot = await get(hospitalRef);
    return snapshot.exists() ? snapshot.val() : null;
  } catch (e) {
    console.error('Error getting hospital by ID:', e);
    return null;
  }
}

// Get all hospitals
async function getAllHospitals() {
  try {
    const hospitalsRef = ref(database, DB_PATHS.HOSPITALS);
    const snapshot = await get(hospitalsRef);

    if (snapshot.exists()) {
      const hospitalsObj = snapshot.val();
      return Object.values(hospitalsObj);
    }
    return [];
  } catch (e) {
    console.error('Error getting all hospitals:', e);
    return [];
  }
}

// Find hospital by credentials (for login)
async function findHospitalByCredentials(id, password) {
  try {
    const hospitals = await getAllHospitals();
    return hospitals.find(h =>
      (h.email === id || h.license === id || h.id === id) &&
      h.password === password
    ) || null;
  } catch (e) {
    console.error('Error finding hospital:', e);
    return null;
  }
}

// Find hospital by email (for registration validation)
async function findHospitalByEmail(email) {
  try {
    const hospitals = await getAllHospitals();
    return hospitals.find(h => h.email === email) || null;
  } catch (e) {
    console.error('Error finding hospital by email:', e);
    return null;
  }
}

// Find hospital by license
async function findHospitalByLicense(license) {
  try {
    const hospitals = await getAllHospitals();
    return hospitals.find(h => h.license === license) || null;
  } catch (e) {
    console.error('Error finding hospital by license:', e);
    return null;
  }
}

// Logout hospital
// function logoutHospital() {
//   currentHospitalCache = null;
//   localStorage.removeItem('biolynk_current_hospital_id');
// }

// ==================== REQUEST FUNCTIONS ====================

// Save a new blood request
async function saveRequest(request) {
  try {
    const requestRef = ref(database, `${DB_PATHS.REQUESTS}/${request.id}`);
    await set(requestRef, {
      ...request,
      createdAt: request.createdAt || new Date().toISOString()
    });
    return true;
  } catch (e) {
    console.error('Error saving request:', e);
    return false;
  }
}

// Get all requests
async function getRequests() {
  try {
    const requestsRef = ref(database, DB_PATHS.REQUESTS);
    const snapshot = await get(requestsRef);

    if (snapshot.exists()) {
      const requestsObj = snapshot.val();
      // Convert to array and sort by createdAt (newest first)
      return Object.values(requestsObj).sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      );
    }
    return [];
  } catch (e) {
    console.error('Error getting requests:', e);
    return [];
  }
}

// Get requests by hospital ID
async function getRequestsByHospital(hospitalId) {
  try {
    const requests = await getRequests();
    return requests.filter(r => r.hospitalId === hospitalId);
  } catch (e) {
    console.error('Error getting hospital requests:', e);
    return [];
  }
}

// Update a request
async function updateRequest(requestId, updates) {
  try {
    const requestRef = ref(database, `${DB_PATHS.REQUESTS}/${requestId}`);
    await update(requestRef, updates);
    return true;
  } catch (e) {
    console.error('Error updating request:', e);
    return false;
  }
}

// ==================== DONOR REQUEST HISTORY FUNCTIONS ====================

// Save donor's response to a request
async function saveDonorRequest(donorId, request) {
  try {
    const requestId = generateId();
    const donorRequestRef = ref(database, `${DB_PATHS.DONOR_REQUESTS}/${donorId}/${requestId}`);
    await set(donorRequestRef, {
      ...request,
      id: requestId,
      respondedAt: request.respondedAt || new Date().toISOString()
    });
    return true;
  } catch (e) {
    console.error('Error saving donor request:', e);
    return false;
  }
}

// Get all requests for a specific donor
async function getDonorRequests(donorId) {
  try {
    const donorRequestsRef = ref(database, `${DB_PATHS.DONOR_REQUESTS}/${donorId}`);
    const snapshot = await get(donorRequestsRef);

    if (snapshot.exists()) {
      const requestsObj = snapshot.val();
      // Convert to array and sort by respondedAt (newest first)
      return Object.values(requestsObj).sort((a, b) =>
        new Date(b.respondedAt) - new Date(a.respondedAt)
      );
    }
    return [];
  } catch (e) {
    console.error('Error getting donor requests:', e);
    return [];
  }
}

// Get today's accepted requests count for a donor
async function getTodayAcceptedCount(donorId) {
  try {
    const requests = await getDonorRequests(donorId);
    const today = new Date().toDateString();

    return requests.filter(r =>
      r.status === 'accepted' &&
      new Date(r.respondedAt).toDateString() === today
    ).length;
  } catch (e) {
    console.error('Error getting today accepted count:', e);
    return 0;
  }
}

// ==================== DONATION FUNCTIONS ====================

// Generate unique donation number
// Format: DN-YYYYMMDD-BloodGroup-6CharAlphanumeric
function generateDonationNumber(bloodGroup, date = new Date()) {
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
  const bgCode = bloodGroup.replace('+', 'P').replace('-', 'N'); // A+→AP, O-→ON
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `DN-${dateStr}-${bgCode}-${random}`;
}

// Save a new donation record
async function saveDonation(donation) {
  try {
    const donationRef = ref(database, `${DB_PATHS.DONATIONS}/${donation.id}`);
    await set(donationRef, {
      ...donation,
      createdAt: donation.createdAt || new Date().toISOString()
    });
    return true;
  } catch (e) {
    console.error('Error saving donation:', e);
    return false;
  }
}

// Get donations by hospital ID
async function getDonationsByHospital(hospitalId) {
  try {
    const donationsRef = ref(database, DB_PATHS.DONATIONS);
    const snapshot = await get(donationsRef);

    if (snapshot.exists()) {
      const donationsObj = snapshot.val();
      return Object.values(donationsObj)
        .filter(d => d.hospitalId === hospitalId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return [];
  } catch (e) {
    console.error('Error getting hospital donations:', e);
    return [];
  }
}

// Get donations by donor ID
async function getDonationsByDonor(donorId) {
  try {
    const donationsRef = ref(database, DB_PATHS.DONATIONS);
    const snapshot = await get(donationsRef);

    if (snapshot.exists()) {
      const donationsObj = snapshot.val();
      return Object.values(donationsObj)
        .filter(d => d.donorId === donorId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return [];
  } catch (e) {
    console.error('Error getting donor donations:', e);
    return [];
  }
}

// Approve a donation (hospital confirms donation received)
async function approveDonation(donationId, donorId) {
  try {
    const donationRef = ref(database, `${DB_PATHS.DONATIONS}/${donationId}`);
    const snapshot = await get(donationRef);

    if (!snapshot.exists()) {
      return { success: false, error: 'Donation not found' };
    }

    const donation = snapshot.val();
    const donationNumber = generateDonationNumber(donation.bloodGroup);

    // Update donation with approval
    await update(donationRef, {
      status: 'approved',
      donationNumber: donationNumber,
      approvedAt: new Date().toISOString()
    });

    // Set donor inactive for 60 days (2 months)
    const inactiveUntil = new Date();
    inactiveUntil.setDate(inactiveUntil.getDate() + 60);

    await updateDonorStatus(donorId, {
      isActive: false,
      inactiveUntil: inactiveUntil.toISOString(),
      lastDonation: new Date().toISOString()
    });

    return {
      success: true,
      donationNumber,
      inactiveUntil: inactiveUntil.toISOString()
    };
  } catch (e) {
    console.error('Error approving donation:', e);
    return { success: false, error: e.message };
  }
}

// Get all donations
async function getAllDonations() {
  try {
    const donationsRef = ref(database, DB_PATHS.DONATIONS);
    const snapshot = await get(donationsRef);

    if (snapshot.exists()) {
      return Object.values(snapshot.val());
    }
    return [];
  } catch (e) {
    console.error('Error getting all donations:', e);
    return [];
  }
}

// Listen to donations in real-time
function listenToDonations(callback) {
  const donationsRef = ref(database, DB_PATHS.DONATIONS);
  return onValue(donationsRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(Object.values(snapshot.val()).sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      ));
    } else {
      callback([]);
    }
  });
}

// Transaction-based request acceptance to prevent duplicates
async function acceptRequestWithTransaction(requestId, donorId, donorName) {
  try {
    const requestRef = ref(database, `${DB_PATHS.REQUESTS}/${requestId}`);

    const result = await runTransaction(requestRef, (currentData) => {
      if (currentData === null) {
        return; // Request doesn't exist, abort
      }

      // Check if already fulfilled
      if (currentData.status === 'fulfilled' || currentData.acceptedBy) {
        return; // Already accepted, abort
      }

      // Mark as accepted
      currentData.status = 'fulfilled';
      currentData.acceptedBy = donorId;
      currentData.acceptedByName = donorName;
      currentData.acceptedAt = new Date().toISOString();

      return currentData;
    });

    if (result.committed) {
      return { success: true, request: result.snapshot.val() };
    } else {
      return { success: false, error: 'Request already accepted by another donor' };
    }
  } catch (e) {
    console.error('Error in accept transaction:', e);
    return { success: false, error: e.message };
  }
}

// ==================== UTILITY FUNCTIONS ====================

// Clear all data (for testing - use with caution!)
// async function clearAllData() {
//   try {
//     await removeData(DB_PATHS.DONORS);
//     await removeData(DB_PATHS.HOSPITALS);
//     await removeData(DB_PATHS.REQUESTS);
//     await removeData(DB_PATHS.DONOR_REQUESTS);

//     // Clear local cache
//     currentDonorCache = null;
//     currentHospitalCache = null;
//     localStorage.removeItem('biolynk_current_donor_id');
//     localStorage.removeItem('biolynk_current_hospital_id');

//     return true;
//   } catch (e) {
//     console.error('Error clearing data:', e);
//     return false;
//   }
// }

// Initialize simulated donors for demo
async function initSimulatedDonors() {
  try {
    const existingDonors = await getAllDonors();

    if (existingDonors.length === 0) {
      const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
      const names = ['Rahul Sharma', 'Priya Patel', 'Amit Kumar', 'Sneha Gupta', 'Vikram Singh',
        'Anjali Reddy', 'Karthik Nair', 'Meera Joshi', 'Arjun Mehta', 'Divya Iyer',
        'Rohan Das', 'Kavita Rao', 'Suresh Pillai', 'Pooja Menon', 'Ravi Krishnan'];

      // Simulated donors around a central point (Delhi coordinates as example)
      const centerLat = 28.6139;
      const centerLng = 77.2090;

      for (let i = 0; i < names.length; i++) {
        const name = names[i];
        // Random position within ~10km radius
        const latOffset = (Math.random() - 0.5) * 0.18;
        const lngOffset = (Math.random() - 0.5) * 0.18;

        const donor = {
          id: generateId(),
          name: name,
          bloodGroup: bloodGroups[i % bloodGroups.length],
          age: 20 + Math.floor(Math.random() * 30),
          weight: 55 + Math.floor(Math.random() * 30),
          lastDonation: new Date(Date.now() - (90 + Math.floor(Math.random() * 180)) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          location: {
            lat: centerLat + latOffset,
            lng: centerLng + lngOffset
          },
          isActive: Math.random() > 0.2, // 80% active
          isEligible: true,
          isSimulated: true,
          password: 'demo123' // Default password for simulated donors
        };

        await saveDonor(donor);
      }

      console.log('Simulated donors initialized in Firebase');
    }
  } catch (e) {
    console.error('Error initializing simulated donors:', e);
  }
}

// Listen to real-time changes for donors (useful for hospital dashboard)
function listenToDonors(callback) {
  const donorsRef = ref(database, DB_PATHS.DONORS);
  return onValue(donorsRef, (snapshot) => {
    if (snapshot.exists()) {
      const donorsObj = snapshot.val();
      callback(Object.values(donorsObj));
    } else {
      callback([]);
    }
  });
}

// Listen to real-time changes for requests
function listenToRequests(callback) {
  const requestsRef = ref(database, DB_PATHS.REQUESTS);
  return onValue(requestsRef, (snapshot) => {
    if (snapshot.exists()) {
      const requestsObj = snapshot.val();
      callback(Object.values(requestsObj).sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      ));
    } else {
      callback([]);
    }
  });
}

// Listen to donor's requests in real-time
function listenToDonorRequests(donorId, callback) {
  const donorRequestsRef = ref(database, `${DB_PATHS.DONOR_REQUESTS}/${donorId}`);
  return onValue(donorRequestsRef, (snapshot) => {
    if (snapshot.exists()) {
      const requestsObj = snapshot.val();
      callback(Object.values(requestsObj).sort((a, b) =>
        new Date(b.respondedAt) - new Date(a.respondedAt)
      ));
    } else {
      callback([]);
    }
  });
}

// Export for global access (non-module usage)
window.firebaseStorage = {
  // Constants
  DB_PATHS,

  // Utility
  generateId,

  // Generic
  saveData,
  getData,
  removeData,

  // Donor functions
  saveDonor,
  getDonor,
  getDonorById,
  getAllDonors,
  updateDonorStatus,
  findDonorByCredentials,
  logoutDonor,

  // Hospital functions
  saveHospital,
  getHospital,
  getHospitalById,
  getAllHospitals,
  findHospitalByCredentials,
  findHospitalByEmail,
  findHospitalByLicense,
  logoutHospital,

  // Request functions
  saveRequest,
  getRequests,
  getRequestsByHospital,
  updateRequest,
  acceptRequestWithTransaction,

  // Donation functions
  generateDonationNumber,
  saveDonation,
  getDonationsByHospital,
  getDonationsByDonor,
  approveDonation,
  getAllDonations,

  // Donor request history
  saveDonorRequest,
  getDonorRequests,
  getTodayAcceptedCount,

  // Utility
  clearAllData,
  initSimulatedDonors,

  // Real-time listeners
  listenToDonors,
  listenToRequests,
  listenToDonorRequests,
  listenToDonations
};

// Also make functions available globally for backward compatibility
window.STORAGE_KEYS = DB_PATHS;
window.saveData = saveData;
window.getData = getData;
window.removeData = removeData;
window.saveDonor = saveDonor;
window.getDonor = getDonor;
window.getAllDonors = getAllDonors;
window.updateDonorStatus = updateDonorStatus;
window.saveHospital = saveHospital;
window.getHospital = getHospital;
window.getAllHospitals = getAllHospitals;
window.findHospitalByCredentials = findHospitalByCredentials;
window.findHospitalByEmail = findHospitalByEmail;
window.findHospitalByLicense = findHospitalByLicense;
window.saveRequest = saveRequest;
window.getRequests = getRequests;
window.updateRequest = updateRequest;
window.acceptRequestWithTransaction = acceptRequestWithTransaction;
window.saveDonorRequest = saveDonorRequest;
window.getDonorRequests = getDonorRequests;
window.getTodayAcceptedCount = getTodayAcceptedCount;
window.clearAllData = clearAllData;
window.generateId = generateId;
window.initSimulatedDonors = initSimulatedDonors;

// Donation functions
window.generateDonationNumber = generateDonationNumber;
window.saveDonation = saveDonation;
window.getDonationsByHospital = getDonationsByHospital;
window.getDonationsByDonor = getDonationsByDonor;
window.approveDonation = approveDonation;
window.getAllDonations = getAllDonations;

// Real-time listeners
window.listenToDonors = listenToDonors;
window.listenToRequests = listenToRequests;
window.listenToDonorRequests = listenToDonorRequests;
window.listenToDonations = listenToDonations;

console.log('BioLynx Firebase Storage initialized');
