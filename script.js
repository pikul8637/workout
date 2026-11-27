let users = JSON.parse(localStorage.getItem('vitatrack_users')) || [];
let currentUser = JSON.parse(localStorage.getItem('vitatrack_current_user')) || null;

const authContainer = document.getElementById('auth-container');
const dashboardContainer = document.getElementById('dashboard-container');
const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');
const displayUserName = document.getElementById('display-user-name');

const exerciseForm = document.getElementById('exercise-form');
const exerciseList = document.getElementById('exercise-list');
const dietForm = document.getElementById('diet-form');
const dietList = document.getElementById('diet-list');
const totalCaloriesDisplay = document.getElementById('total-calories');
const sleepForm = document.getElementById('sleep-form');
const sleepSummary = document.getElementById('sleep-summary');

// Progressive Overload Modal Elements
const overloadModal = document.getElementById('overload-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelOverloadBtn = document.getElementById('cancel-overload-btn');
const overloadForm = document.getElementById('overload-form');
const overloadExerciseTitle = document.getElementById('overload-exercise-title');
const previousStatsText = document.getElementById('previous-stats-text');
const overloadExerciseIdInput = document.getElementById('overload-exercise-id');
const newWeightInput = document.getElementById('new-weight');
const newDurationInput = document.getElementById('new-duration');

document.addEventListener('DOMContentLoaded', () => {
  if (currentUser) {
    showDashboard();
  } else {
    showAuth();
  }
});

function showDashboard() {
  authContainer.classList.add('hidden');
  dashboardContainer.classList.remove('hidden');
  displayUserName.textContent = currentUser.name;
  loadUserData();
}

function showAuth() {
  authContainer.classList.remove('hidden');
  dashboardContainer.classList.add('hidden');
}

registerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;

  const userExists = users.some(user => user.email === email);
  if (userExists) {
    alert('An account with this email already exists! Please login.');
    return;
  }

  const newUser = {
    name,
    email,
    password,
    exercises: [],
    diet: [],
    sleep: null
  };

  users.push(newUser);
  localStorage.setItem('vitatrack_users', JSON.stringify(users));

  alert('Account created successfully! You can now log in.');
  registerForm.reset();
});

loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const foundUser = users.find(user => user.email === email && user.password === password);

  if (foundUser) {
    currentUser = foundUser;
    localStorage.setItem('vitatrack_current_user', JSON.stringify(currentUser));
    loginForm.reset();
    showDashboard();
  } else {
    alert('Invalid email or password.');
  }
});

logoutBtn.addEventListener('click', () => {
  currentUser = null;
  localStorage.removeItem('vitatrack_current_user');
  showAuth();
});

function saveCurrentUserData() {
  const userIndex = users.findIndex(u => u.email === currentUser.email);
  if (userIndex !== -1) {
    users[userIndex] = currentUser;
    localStorage.setItem('vitatrack_users', JSON.stringify(users));
    localStorage.setItem('vitatrack_current_user', JSON.stringify(currentUser));
  }
}

function loadUserData() {
  renderExercises();
  renderDiet();
  renderSleep();
}

// ==================== EXERCISES & PROGRESSIVE OVERLOAD ====================
exerciseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('exercise-name').value;
  const duration = parseFloat(document.getElementById('exercise-duration').value);
  const weight = parseFloat(document.getElementById('exercise-weight').value) || 0;

  const newExercise = { 
    id: Date.now(), 
    name, 
    duration, 
    weight,
    initialWeight: weight, // Track starting weight for overload comparison
    overloadCount: 0
  };
  
  currentUser.exercises.push(newExercise);
  saveCurrentUserData();
  renderExercises();
  exerciseForm.reset();
});

function renderExercises() {
  exerciseList.innerHTML = '';
  currentUser.exercises.forEach(ex => {
    const li = document.createElement('li');
    const weightText = ex.weight > 0 ? ` | Weight: ${ex.weight} kg/lbs` : '';
    
    // Show progression badge if user has overloaded this exercise
    let progressBadge = '';
    if (ex.overloadCount > 0) {
      const gain = (ex.weight - (ex.initialWeight || 0)).toFixed(1);
      const gainText = gain > 0 ? ` (+${gain} kg/lbs)` : '';
      progressBadge = `<br><span class="pr-tag">🔥 Level ${ex.overloadCount + 1}${gainText}</span>`;
    }

    li.innerHTML = `
      <div>
        <strong>${ex.name}</strong> - ${ex.duration} mins${weightText}
        ${progressBadge}
      </div>
      <div class="item-actions">
        <button onclick="openOverloadModal(${ex.id})" class="overload-btn" title="Progressive Overload">📈 Overload</button>
        <button onclick="deleteExercise(${ex.id})" class="delete-btn" title="Delete">❌</button>
      </div>
    `;
    exerciseList.appendChild(li);
  });
}

// Open Progressive Overload Dialogue
window.openOverloadModal = function(id) {
  const exercise = currentUser.exercises.find(ex => ex.id === id);
  if (!exercise) return;

  overloadExerciseIdInput.value = exercise.id;
  overloadExerciseTitle.textContent = exercise.name;
  previousStatsText.textContent = `Duration: ${exercise.duration} mins | Weight: ${exercise.weight} kg/lbs`;

  // Suggest +2.5 weight increase automatically (or +5 mins if bodyweight)
  newWeightInput.value = exercise.weight > 0 ? exercise.weight + 2.5 : 0;
  newDurationInput.value = exercise.weight === 0 ? exercise.duration + 5 : exercise.duration;

  overloadModal.classList.remove('hidden');
};

// Close Modal Helpers
function closeOverloadModal() {
  overloadModal.classList.add('hidden');
}

closeModalBtn.addEventListener('click', closeOverloadModal);
cancelOverloadBtn.addEventListener('click', closeOverloadModal);

// Close modal if user clicks outside the box
overloadModal.addEventListener('click', (e) => {
  if (e.target === overloadModal) {
    closeOverloadModal();
  }
});

// Save Progressive Overload Update
overloadForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = parseInt(overloadExerciseIdInput.value);
  const updatedWeight = parseFloat(newWeightInput.value) || 0;
  const updatedDuration = parseFloat(newDurationInput.value);

  const exerciseIndex = currentUser.exercises.findIndex(ex => ex.id === id);
  if (exerciseIndex !== -1) {
    const ex = currentUser.exercises[exerciseIndex];
    if (ex.initialWeight === undefined) ex.initialWeight = ex.weight;
    
    ex.weight = updatedWeight;
    ex.duration = updatedDuration;
    ex.overloadCount = (ex.overloadCount || 0) + 1;

    saveCurrentUserData();
    renderExercises();
    closeOverloadModal();
  }
});

window.deleteExercise = function(id) {
  currentUser.exercises = currentUser.exercises.filter(ex => ex.id !== id);
  saveCurrentUserData();
  renderExercises();
};

// ==================== DIET ====================
dietForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const food = document.getElementById('food-item').value;
  const calories = parseInt(document.getElementById('food-calories').value);

  const newMeal = { id: Date.now(), food, calories };
  currentUser.diet.push(newMeal);
  saveCurrentUserData();
  renderDiet();
  dietForm.reset();
});

function renderDiet() {
  dietList.innerHTML = '';
  let totalCalories = 0;

  currentUser.diet.forEach(meal => {
    totalCalories += meal.calories;
    const li = document.createElement('li');
    li.innerHTML = `<span><strong>${meal.food}</strong> - ${meal.calories} kcal</span>
                    <button onclick="deleteMeal(${meal.id})" class="delete-btn">❌</button>`;
    dietList.appendChild(li);
  });

  totalCaloriesDisplay.textContent = totalCalories;
}

window.deleteMeal = function(id) {
  currentUser.diet = currentUser.diet.filter(meal => meal.id !== id);
  saveCurrentUserData();
  renderDiet();
};

// ==================== SLEEP ====================
sleepForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const bedtime = document.getElementById('bedtime').value;
  const wakeTime = document.getElementById('wake-time').value;

  currentUser.sleep = { bedtime, wakeTime };
  saveCurrentUserData();
  renderSleep();
  alert('Sleep schedule saved successfully!');
});

function renderSleep() {
  if (currentUser.sleep) {
    document.getElementById('bedtime').value = currentUser.sleep.bedtime;
    document.getElementById('wake-time').value = currentUser.sleep.wakeTime;
    sleepSummary.innerHTML = `🛌 Bedtime: <strong>${currentUser.sleep.bedtime}</strong> | Wake-up: <strong>${currentUser.sleep.wakeTime}</strong>`;
  } else {
    sleepSummary.textContent = 'No schedule set yet.';
  }
}