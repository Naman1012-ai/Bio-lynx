// BioLynx - Hospital Verification Logic
// Uses Firebase Phone Auth + Realtime Database (NOT Firestore)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Firebase Config - Matching your existing configuration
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
const auth = getAuth(app);
const db = getDatabase(app);

// Global variables
let confirmationResult = null;
let formData = null;

// Show status message
function showStatus(message, type = 'info') {
  const statusEl = document.getElementById('status-message');
  statusEl.textContent = message;
  statusEl.className = `status-message status-${type}`;
  statusEl.classList.remove('hidden');
}

// Initialize on DOM load
window.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("hospitalVerificationForm");
  const formSection = document.getElementById("form-section");
  const otpSection = document.getElementById("otp-section");
  const verifyOtpBtn = document.getElementById("verify-otp-btn");
  const resendOtpBtn = document.getElementById("resend-otp-btn");

  // Initialize invisible reCAPTCHA
  try {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'sitekey': '6LdJimIsAAAAAInGdNsf_Q48MfSxI846DEbYEAiA',
      'callback': (response) => {
        console.log('reCAPTCHA verified');
      },
      'expired-callback': () => {
        showStatus('reCAPTCHA expired. Please try again.', 'error');
      }
    });
  } catch (error) {
    console.error('reCAPTCHA init error:', error);
  }

  // Form submission - Send OTP
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = document.getElementById("submit-btn");
    const btnText = document.getElementById("btn-text");

    submitBtn.disabled = true;
    btnText.textContent = "Sending OTP...";

    // Collect form data
    formData = {
      hospitalName: form.querySelector("[name='hospitalName']").value.trim(),
      email: form.querySelector("[name='email']").value.trim(),
      phone: "+91" + form.querySelector("[name='phone']").value.trim(),
      license: form.querySelector("[name='license']").value.trim(),
      address: form.querySelector("[name='address']").value.trim() || ''
    };

    try {
      // Send OTP
      confirmationResult = await signInWithPhoneNumber(auth, formData.phone, window.recaptchaVerifier);

      // Show OTP input section
      formSection.classList.add('hidden');
      otpSection.classList.remove('hidden');
      showStatus(`OTP sent to ${formData.phone}. Please check your messages.`, 'success');

    } catch (error) {
      console.error("OTP Send Error:", error);

      let errorMsg = "Failed to send OTP. ";
      if (error.code === 'auth/invalid-phone-number') {
        errorMsg += "Invalid phone number format.";
      } else if (error.code === 'auth/too-many-requests') {
        errorMsg += "Too many attempts. Please wait and try again.";
      } else if (error.code === 'auth/quota-exceeded') {
        errorMsg += "SMS quota exceeded. Please try again later.";
      } else {
        errorMsg += error.message;
      }

      showStatus(errorMsg, 'error');
      submitBtn.disabled = false;
      btnText.textContent = "Send OTP for Verification";

      // Reset reCAPTCHA
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'sitekey': '6LdJimIsAAAAAInGdNsf_Q48MfSxI846DEbYEAiA'
        });
      }
    }
  });

  // Verify OTP
  verifyOtpBtn.addEventListener("click", async () => {
    const otpInput = document.getElementById("otp-input");
    const otp = otpInput.value.trim();

    if (otp.length !== 6) {
      showStatus('Please enter a valid 6-digit OTP.', 'error');
      return;
    }

    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = "Verifying...";

    try {
      // Confirm OTP
      const result = await confirmationResult.confirm(otp);
      const user = result.user;

      showStatus('Phone verified! Saving hospital details...', 'info');

      // Save to Realtime Database (NOT Firestore!)
      const hospitalRef = ref(db, 'hospitals/' + user.uid);
      await set(hospitalRef, {
        hospitalName: formData.hospitalName,
        email: formData.email,
        phone: formData.phone,
        licenseNumber: formData.license,
        address: formData.address,
        isVerified: true,
        verifiedPhone: true,
        licenseSelfDeclared: true,
        verifiedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        category: 'Hospital'
      });

      // Try to send email verification (optional)
      try {
        await sendEmailVerification(user);
        showStatus('✓ Hospital verified! Verification email sent. Redirecting...', 'success');
      } catch (emailError) {
        console.log('Email verification skipped:', emailError);
        showStatus('✓ Hospital verified successfully! Redirecting...', 'success');
      }

      // Redirect after success
      setTimeout(() => {
        window.location.href = "hospital.html";
      }, 2000);

    } catch (error) {
      console.error("OTP Verification Error:", error);

      let errorMsg = "Verification failed. ";
      if (error.code === 'auth/invalid-verification-code') {
        errorMsg += "Invalid OTP. Please check and try again.";
      } else if (error.code === 'auth/code-expired') {
        errorMsg += "OTP expired. Please request a new one.";
      } else {
        errorMsg += error.message;
      }

      showStatus(errorMsg, 'error');
      verifyOtpBtn.disabled = false;
      verifyOtpBtn.textContent = "Verify OTP & Complete";
    }
  });

  // Resend OTP
  resendOtpBtn.addEventListener("click", async () => {
    if (!formData) return;

    resendOtpBtn.disabled = true;
    resendOtpBtn.textContent = "Sending...";

    try {
      // Reset reCAPTCHA
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
      }
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'sitekey': '6LdJimIsAAAAAInGdNsf_Q48MfSxI846DEbYEAiA'
      });

      confirmationResult = await signInWithPhoneNumber(auth, formData.phone, window.recaptchaVerifier);
      showStatus(`New OTP sent to ${formData.phone}`, 'success');

    } catch (error) {
      showStatus('Failed to resend OTP: ' + error.message, 'error');
    }

    resendOtpBtn.disabled = false;
    resendOtpBtn.textContent = "Resend OTP";
  });
});
