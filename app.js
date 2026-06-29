// ─── API base URL ─────────────────────────────────────────────────────────────
// When served by our Express server, window.location.origin is http://localhost:3000
const API_BASE = window.location.origin;

// ─── State ────────────────────────────────────────────────────────────────────
let currentPhone   = "";
let currentVisitor = null;

// ─── Screen navigation ────────────────────────────────────────────────────────
function showScreen(toId, fromId) {
  const from = document.getElementById(fromId);
  const to   = document.getElementById(toId);

  if (from) {
    from.classList.remove('active');
    from.classList.add('slide-out');
    setTimeout(() => from.classList.remove('slide-out'), 350);
  }
  if (to) {
    to.classList.add('active');
  }
}

// ─── Screen 1 → Screen 2: lookup visitor ─────────────────────────────────────
async function goToScreen2() {
  const input   = document.getElementById('mobileInput');
  const err     = document.getElementById('inputError');
  const nextBtn = document.getElementById('nextBtn');
  const val     = input.value.trim();

  // Validate 10 digits
  if (!/^\d{10}$/.test(val)) {
    err.textContent = 'Please enter a valid 10-digit mobile number.';
    err.classList.remove('hidden');
    input.classList.add('input-error-border');
    return;
  }

  err.classList.add('hidden');
  input.classList.remove('input-error-border');

  // Show loading state
  nextBtn.textContent = 'Loading…';
  nextBtn.disabled    = true;

  try {
    const res  = await fetch(`${API_BASE}/api/visitor/${val}`);
    const json = await res.json();

    if (!json.success) throw new Error(json.message || 'Server error');

    currentPhone   = val;
    currentVisitor = json.data;

    // ── Populate Screen 2 ──
    document.getElementById('visitorNameText').textContent = currentVisitor.name;
    document.getElementById('visitorPhone').textContent    = `(${currentPhone})`;
    document.getElementById('infoApp').textContent         = currentVisitor.app;
    document.getElementById('infoPurpose').textContent     = currentVisitor.purpose;
    document.getElementById('infoLastVisit').textContent   = currentVisitor.lastVisit;
    document.getElementById('infoLastFlat').textContent    = currentVisitor.lastFlat;

    const avatar = document.getElementById('visitorAvatar');
    avatar.src = currentVisitor.avatar;
    avatar.onerror = () => {
      avatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentVisitor.name)}&background=2E3A8C&color=fff&size=200`;
    };

    document.getElementById('flatInput').value = '';
    document.getElementById('flatError').classList.add('hidden');

    showScreen('screen2', 'screen1');

  } catch (e) {
    err.textContent = 'Could not reach server. Make sure the backend is running.';
    err.classList.remove('hidden');
    console.error(e);
  } finally {
    nextBtn.textContent = 'Next';
    nextBtn.disabled    = false;
  }
}

// ─── Screen 2 → Screen 3: submit check-in ────────────────────────────────────
async function goToScreen3() {
  const flatInput  = document.getElementById('flatInput');
  const flatErr    = document.getElementById('flatError');
  const submitBtn  = document.getElementById('submitBtn');

  if (!flatInput.value.trim()) {
    flatErr.classList.remove('hidden');
    return;
  }
  flatErr.classList.add('hidden');

  submitBtn.textContent = 'Submitting…';
  submitBtn.disabled    = true;

  try {
    const res  = await fetch(`${API_BASE}/api/checkin`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ phone: currentPhone, flatNumber: flatInput.value.trim() })
    });
    const json = await res.json();

    if (!json.success) throw new Error(json.message || 'Server error');

    // Update screen 3 subtitle
    document.getElementById('s3DetailsText').textContent =
      `${currentVisitor.name} checked into Flat ${flatInput.value.trim()}`;

    showScreen('screen3', 'screen2');

  } catch (e) {
    flatErr.textContent = 'Submit failed. Please check your connection.';
    flatErr.classList.remove('hidden');
    console.error(e);
  } finally {
    submitBtn.textContent = 'Submit';
    submitBtn.disabled    = false;
  }
}

// ─── Done → back to Screen 1 ─────────────────────────────────────────────────
function resetApp() {
  document.getElementById('mobileInput').value = '';
  document.getElementById('inputError').classList.add('hidden');
  document.getElementById('mobileInput').classList.remove('input-error-border');
  showScreen('screen1', 'screen3');
}

// ─── Input event listeners ────────────────────────────────────────────────────
document.getElementById('mobileInput').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 10);
  document.getElementById('inputError').classList.add('hidden');
  this.classList.remove('input-error-border');
});

document.getElementById('mobileInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') goToScreen2();
});

document.getElementById('flatInput').addEventListener('input', function () {
  document.getElementById('flatError').classList.add('hidden');
});

document.getElementById('flatInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') goToScreen3();
});
