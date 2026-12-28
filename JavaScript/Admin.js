   // Configuration
   const ADMIN_PASSCODE = '2024STI';
   const MAX_ATTEMPTS = 3;
   const LOCK_DURATION = 180; // 5 minutes in seconds

   // DOM Elements
   const passcodeInput = document.getElementById('passcode');
   const submitBtn = document.getElementById('submitBtn');
   const togglePasswordBtn = document.getElementById('togglePassword');
   const errorAlert = document.getElementById('errorAlert');
   const lockAlert = document.getElementById('lockAlert');
   const loginForm = document.getElementById('loginForm');
   const successContainer = document.getElementById('successContainer');

   // State
   let attempts = parseInt(localStorage.getItem('adminAttempts') || '0');
   let isLocked = false;
   let lockTimer = null;

   // Check if already verified
   if (sessionStorage.getItem('adminPasscodeVerified') === 'true') {
       showSuccess();
   }

   // Check if locked
   checkLockStatus();

   // Event Listeners
   submitBtn.addEventListener('click', handleSubmit);
   passcodeInput.addEventListener('keypress', (e) => {
       if (e.key === 'Enter') handleSubmit();
   });

   togglePasswordBtn.addEventListener('click', () => {
       const type = passcodeInput.type === 'password' ? 'text' : 'password';
       passcodeInput.type = type;
   });

   function checkLockStatus() {
       const lockUntil = localStorage.getItem('adminLockUntil');
       if (lockUntil) {
           const remaining = Math.floor((parseInt(lockUntil) - Date.now()) / 1000);
           if (remaining > 0) {
               lockAccount(remaining);
           } else {
               unlockAccount();
           }
       }
   }

   function handleSubmit() {
       if (isLocked) {
           showError(`Too many attempts. Try again later.`);
           return;
       }

       const enteredPasscode = passcodeInput.value.trim();

       if (!enteredPasscode) {
           showError('Please enter a passcode');
           return;
       }

       if (enteredPasscode === ADMIN_PASSCODE) {
           // Success
           sessionStorage.setItem('adminPasscodeVerified', 'true');
           unlockAccount();
           showSuccess();
       } else {
           // Failed attempts
           attempts++;
           localStorage.setItem('adminAttempts', attempts.toString());

           if (attempts >= MAX_ATTEMPTS) {
               const lockUntil = Date.now() + (LOCK_DURATION * 1000);
               localStorage.setItem('adminLockUntil', lockUntil.toString());
               lockAccount(LOCK_DURATION);
               showError(`Too many failed attempts. Locked for ${LOCK_DURATION / 60} minutes.`);
           } else {
               showError(`Incorrect passcode. ${MAX_ATTEMPTS - attempts} attempts remaining.`);
           }
           passcodeInput.value = '';
       }
   }

   function lockAccount(duration) {
       isLocked = true;
       submitBtn.disabled = true;
       passcodeInput.disabled = true;
       submitBtn.textContent = 'Locked';

       let timeLeft = duration;
       lockAlert.textContent = `Locked: ${formatTime(timeLeft)}`;
       lockAlert.classList.add('show');

       lockTimer = setInterval(() => {
           timeLeft--;
           lockAlert.textContent = `Locked: ${formatTime(timeLeft)}`;

           if (timeLeft <= 0) {
               unlockAccount();
           }
       }, 1000);
   }

   function unlockAccount() {
       isLocked = false;
       attempts = 0;
       submitBtn.disabled = false;
       passcodeInput.disabled = false;
       submitBtn.textContent = 'Verify Passcode';
       lockAlert.classList.remove('show');
       
       if (lockTimer) {
           clearInterval(lockTimer);
           lockTimer = null;
       }

       localStorage.removeItem('adminLockUntil');
       localStorage.removeItem('adminAttempts');
   }

   function showSuccess() {
       loginForm.style.display = 'none';
       successContainer.classList.add('show');
   }

   function showError(message) {
       errorAlert.textContent = message;
       errorAlert.classList.add('show');
       
       setTimeout(() => {
           errorAlert.classList.remove('show');
       }, 5000);
   }

   function formatTime(seconds) {
       const mins = Math.floor(seconds / 60);
       const secs = seconds % 60;
       return `${mins}:${secs.toString().padStart(2, '0')}`;
   }