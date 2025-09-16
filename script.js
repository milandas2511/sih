// script.js


// Show / hide password helper
function togglePassword(inputId, toggleBtnId) {
const input = document.getElementById(inputId);
const btn = document.getElementById(toggleBtnId);
if (!input || !btn) return;


if (input.type === 'password') {
input.type = 'text';
const icon = btn.querySelector('i');
if (icon) {
icon.classList.remove('fa-eye');
icon.classList.add('fa-eye-slash');
}
} else {
input.type = 'password';
const icon = btn.querySelector('i');
if (icon) {
icon.classList.remove('fa-eye-slash');
icon.classList.add('fa-eye');
}
}
}



// Animal Health Management System with Role-Based Access, Consumption, Schedule, Notifications

let currentUser = null;
let users = JSON.parse(localStorage.getItem('users')) || [];
let animals = JSON.parse(localStorage.getItem('animals')) || [];
let healthReports = JSON.parse(localStorage.getItem('healthReports')) || [];
let foodItems = JSON.parse(localStorage.getItem('foodItems')) || [];
let medicines = JSON.parse(localStorage.getItem('medicines')) || [];
let activities = JSON.parse(localStorage.getItem('activities')) || [];
let consumptionLogs = JSON.parse(localStorage.getItem('consumptionLogs')) || [];
let schedules = JSON.parse(localStorage.getItem('schedules')) || [];

// App init
document.addEventListener('DOMContentLoaded', () => {
	if (animals.length === 0) seedDemoData();
	if (users.length === 0) seedUsers();
	setupEventListeners();
	const saved = localStorage.getItem('currentUser');
	if (saved) { currentUser = JSON.parse(saved); showDashboard(); } else { showLogin(); }
});

function setupEventListeners() {
	// Login
	document.getElementById('loginForm').addEventListener('submit', handleLogin);
	document.getElementById('logoutBtn').addEventListener('click', handleLogout);

	// Tabs
	document.querySelectorAll('.nav-tab').forEach(tab => tab.addEventListener('click', function(){ switchTab(this.dataset.tab); }));

	// Add buttons
	document.getElementById('addAnimalBtn').addEventListener('click', () => openModal('addAnimalModal'));
	document.getElementById('addHealthReportBtn').addEventListener('click', () => openModal('addHealthReportModal'));
	document.getElementById('addFoodBtn').addEventListener('click', () => openModal('addFoodModal'));
	document.getElementById('addMedicineBtn').addEventListener('click', () => openModal('addMedicineModal'));
	const addUserBtn = document.getElementById('addUserBtn');
	if (addUserBtn) addUserBtn.addEventListener('click', () => openUserModal());
	const addConsumptionBtn = document.getElementById('addConsumptionBtn');
	if (addConsumptionBtn) addConsumptionBtn.addEventListener('click', () => openConsumptionModal());
	const addScheduleBtn = document.getElementById('addScheduleBtn');
	if (addScheduleBtn) addScheduleBtn.addEventListener('click', () => openScheduleModal());

	// Forms
	document.getElementById('addAnimalForm').addEventListener('submit', handleSaveAnimal);
	document.getElementById('addHealthReportForm').addEventListener('submit', handleAddHealthReport);
	document.getElementById('addFoodForm').addEventListener('submit', handleSaveFood);
	document.getElementById('addMedicineForm').addEventListener('submit', handleSaveMedicine);
	const userForm = document.getElementById('userForm');
	if (userForm) userForm.addEventListener('submit', handleSaveUser);
	document.getElementById('consumptionForm').addEventListener('submit', handleRecordConsumption);
	document.getElementById('scheduleForm').addEventListener('submit', handleAddSchedule);

	// Close modals
	document.querySelectorAll('.close').forEach(c => c.addEventListener('click', function(){ closeModal(this.closest('.modal').id); }));
	document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', function(e){ if (e.target === this) closeModal(this.id); }));

	// Show password toggles
	const toggleLogin = document.getElementById('toggleLoginPassword');
	if (toggleLogin) toggleLogin.addEventListener('click', () => togglePassword('password', 'toggleLoginPassword'));
	const toggleUser = document.getElementById('toggleUserPassword');
	if (toggleUser) toggleUser.addEventListener('click', () => togglePassword('userPassword', 'toggleUserPassword'));
}

// Auth
function handleLogin(e) {
	e.preventDefault();
	const username = document.getElementById('username').value.trim();
	const password = document.getElementById('password').value.trim();
	const found = users.find(u => u.username === username && u.password === password);
	if (!found) { alert('Invalid credentials.'); return; }
	currentUser = { username: found.username, name: found.name, role: found.role };
	localStorage.setItem('currentUser', JSON.stringify(currentUser));
	addActivity('User logged in', 'login');
	showDashboard();
}

function handleLogout() {
	localStorage.removeItem('currentUser');
	currentUser = null;
	showLogin();
	addActivity('User logged out', 'logout');
}

function showLogin() {
	document.getElementById('loginModal').classList.remove('hidden');
	document.getElementById('dashboard').classList.add('hidden');
}

function showDashboard() {
	document.getElementById('loginModal').classList.add('hidden');
	document.getElementById('dashboard').classList.remove('hidden');
	document.getElementById('welcomeUser').textContent = `Welcome, ${currentUser.name} (${currentUser.role})`;
	applyRoleGating();
	updateOverviewStats();
	const activeTab = document.querySelector('.nav-tab.active');
	loadTabData(activeTab ? activeTab.dataset.tab : 'overview');
}

// Roles and permissions
function seedUsers() {
	users = [
		{ id: 1, username: 'admin', password: 'password123', name: 'Admin', role: 'admin' },
		{ id: 2, username: 'vet', password: 'password123', name: 'Veterinarian', role: 'vet' },
		{ id: 3, username: 'staff', password: 'password123', name: 'Staff Member', role: 'staff' },
		{ id: 4, username: 'viewer', password: 'password123', name: 'Read Only', role: 'viewer' }
	];
	saveData();
}

function getPermissions(role) {
	const base = { manageUsers:false, createAnimal:false, editAnimal:false, deleteAnimal:false, createHealth:false, deleteHealth:false, createFood:false, editFood:false, deleteFood:false, createMedicine:false, editMedicine:false, deleteMedicine:false, recordConsumption:false, manageSchedule:false };
	const matrix = {
		admin: { ...base, manageUsers:true, createAnimal:true, editAnimal:true, deleteAnimal:true, createHealth:true, deleteHealth:true, createFood:true, editFood:true, deleteFood:true, createMedicine:true, editMedicine:true, deleteMedicine:true, recordConsumption:true, manageSchedule:true },
		vet: { ...base, createHealth:true, createMedicine:true, editMedicine:false, recordConsumption:false, manageSchedule:false },
		staff: { ...base, createAnimal:true, editAnimal:true, createHealth:true, createFood:true, editFood:true, deleteFood:false, createMedicine:true, editMedicine:true, deleteMedicine:true, recordConsumption:true, manageSchedule:true },
		viewer: { ...base }
	};
	return matrix[role] || base;
}

function applyRoleGating() {
	const perm = getPermissions(currentUser.role);
	const usersTab = document.getElementById('usersTab');
	if (usersTab) usersTab.classList.toggle('hidden', !perm.manageUsers);
	gateButton('addAnimalBtn', !perm.createAnimal);
	gateButton('addHealthReportBtn', !perm.createHealth);
	gateButton('addFoodBtn', !perm.createFood);
	gateButton('addMedicineBtn', !perm.createMedicine);
	gateButton('addConsumptionBtn', !perm.recordConsumption);
	gateButton('addScheduleBtn', !perm.manageSchedule);
}

function gateButton(id, disable) {
	const el = document.getElementById(id);
	if (!el) return;
	el.disabled = disable;
	el.style.opacity = disable ? '0.6' : '1';
	el.style.pointerEvents = disable ? 'none' : 'auto';
}

// Tabs
function switchTab(tab) {
	document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
	document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
	document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
	document.getElementById(tab).classList.add('active');
	loadTabData(tab);
}

function loadTabData(tab) {
	if (tab === 'overview') { updateOverviewStats(); updateNotifications(); updateOverviewInventory(); }
	if (tab === 'animals') displayAnimals();
	if (tab === 'health') { displayHealthReports(); updateAnimalSelect(); }
	if (tab === 'food') displayFoodItems();
	if (tab === 'medicine') displayMedicines();
	if (tab === 'users') displayUsers();
	if (tab === 'consumption') displayConsumption();
	if (tab === 'schedule') displaySchedules();
}

// Overview + Notifications
function updateOverviewStats() {
	document.getElementById('totalAnimals').textContent = animals.length;
	document.getElementById('healthReports').textContent = healthReports.length;
	document.getElementById('foodStock').textContent = foodItems.length;
	document.getElementById('medicineStock').textContent = medicines.length;
}

function updateNotifications(){
	const list = document.getElementById('recentActivity');
	const now = new Date();
	const due = schedules.filter(s => !s.done && new Date(`${s.date}T${s.time||'00:00'}`) <= now);
	const items = [
		...due.map(s=>({ message:`${s.type==='food'?'Feed':'Dose'} ${getItemNameByType(s.type, s.itemId)} to ${getAnimalName(s.animalId)} is due`, type:'info', timestamp:s.date+'T'+(s.time||'00:00') })),
		...activities.slice(-5).map(a=>({ message:a.message, type:a.type, timestamp:a.timestamp }))
	];
	if (items.length === 0){ list.innerHTML = '<div class="empty-state"><i class="fas fa-bell-slash"></i><h3>No Notifications</h3><p>All caught up.</p></div>'; return; }
	items.sort((a,b)=> new Date(b.timestamp)-new Date(a.timestamp));
	list.innerHTML = items.slice(0,6).map(a => `
		<div class="activity-item">
			<div class="activity-icon"><i class="fas fa-${getActivityIcon(a.type)}"></i></div>
			<div class="activity-content"><h4>${a.message}</h4><p>${formatDate(a.timestamp)}</p></div>
		</div>
	`).join('');
}

// Overview Inventory
function updateOverviewInventory(){
	const foodList = document.getElementById('overviewFood');
	const medList = document.getElementById('overviewMedicine');
	if (foodList) {
		if (foodItems.length === 0) {
			foodList.innerHTML = '<div class="empty-state"><i class="fas fa-seedling"></i><h3>No Food</h3><p>Add food items to see inventory.</p></div>';
		} else {
			const items = foodItems.slice().sort((a,b)=>a.name.localeCompare(b.name)).slice(0,6);
			foodList.innerHTML = items.map(f=>`
				<div class="activity-item">
					<div class="activity-icon"><i class="fas fa-seedling"></i></div>
					<div class="activity-content"><h4>${f.name}</h4><p>${f.quantity} kg • ${f.type}${f.expiry? ' • Exp: '+formatDate(f.expiry):''}</p></div>
				</div>
			`).join('');
		}
	}
	if (medList) {
		if (medicines.length === 0) {
			medList.innerHTML = '<div class="empty-state"><i class="fas fa-pills"></i><h3>No Medicines</h3><p>Add medicines to see inventory.</p></div>';
		} else {
			const items = medicines.slice().sort((a,b)=>a.name.localeCompare(b.name)).slice(0,6);
			medList.innerHTML = items.map(m=>`
				<div class="activity-item">
					<div class="activity-icon"><i class="fas fa-pills"></i></div>
					<div class="activity-content"><h4>${m.name}</h4><p>${m.quantity} ${m.unit} • ${m.type} • Exp: ${formatDate(m.expiry)}</p></div>
				</div>
			`).join('');
		}
	}
}

// Animals
function displayAnimals() {
	const grid = document.getElementById('animalsGrid');
	const perm = getPermissions(currentUser.role);
	if (animals.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-cow"></i><h3>No Animals</h3><p>Click "Add Animal" to add one.</p></div>'; return; }
	grid.innerHTML = animals.map((a,i)=>`
		<div class="card">
			<div class="card-header">
				<h3 class="card-title">${a.name}</h3>
				<div class="card-actions">
					<button class="edit-btn" ${!perm.editAnimal?'disabled style="opacity:.6;pointer-events:none"':''} onclick="openAnimalEdit(${i})"><i class="fas fa-edit"></i></button>
					<button class="delete-btn" ${!perm.deleteAnimal?'disabled style="opacity:.6;pointer-events:none"':''} onclick="deleteAnimal(${i})"><i class="fas fa-trash"></i></button>
				</div>
			</div>
			<div class="card-info">
				<div class="info-row"><span class="info-label">Type:</span><span class="info-value">${a.type}</span></div>
				<div class="info-row"><span class="info-label">Age:</span><span class="info-value">${a.age} months</span></div>
				<div class="info-row"><span class="info-label">Weight:</span><span class="info-value">${a.weight} kg</span></div>
				<div class="info-row"><span class="info-label">Breed:</span><span class="info-value">${a.breed||'N/A'}</span></div>
				<div class="info-row"><span class="info-label">Status:</span><span class="status-badge status-${a.healthStatus}">${a.healthStatus}</span></div>
			</div>
		</div>`).join('');
}

function handleSaveAnimal(e) {
	e.preventDefault();
	const perm = getPermissions(currentUser.role);
	const id = document.getElementById('animalId').value;
	const data = {
		id: id ? Number(id) : Date.now(),
		name: document.getElementById('animalName').value.trim(),
		type: document.getElementById('animalType').value,
		age: parseInt(document.getElementById('animalAge').value),
		weight: parseFloat(document.getElementById('animalWeight').value),
		breed: document.getElementById('animalBreed').value.trim(),
		healthStatus: document.getElementById('animalHealthStatus').value,
		dateAdded: new Date().toISOString()
	};
	if (id) {
		if (!perm.editAnimal) { alert('No permission to edit animals'); return; }
		const idx = animals.findIndex(x=> String(x.id) === String(id));
		if (idx>=0) animals[idx] = { ...animals[idx], ...data };
		addActivity(`Updated animal: ${data.name}`, 'animal');
	} else {
		if (!perm.createAnimal) { alert('No permission to create animals'); return; }
		animals.push(data);
		addActivity(`Added new animal: ${data.name}`, 'animal');
	}
	saveData();
	closeModal('addAnimalModal');
	displayAnimals();
	updateOverviewStats();
	document.getElementById('addAnimalForm').reset();
	document.getElementById('animalModalTitle').textContent = 'Add New Animal';
}

function openAnimalEdit(index){
	const a = animals[index];
	document.getElementById('animalModalTitle').textContent = 'Edit Animal';
	document.getElementById('animalId').value = a.id;
	document.getElementById('animalName').value = a.name;
	document.getElementById('animalType').value = a.type;
	document.getElementById('animalAge').value = a.age;
	document.getElementById('animalWeight').value = a.weight;
	document.getElementById('animalBreed').value = a.breed||'';
	document.getElementById('animalHealthStatus').value = a.healthStatus;
	openModal('addAnimalModal');
}

function deleteAnimal(index){
	const perm = getPermissions(currentUser.role);
	if (!perm.deleteAnimal) { alert('No permission to delete animals'); return; }
	if (!confirm('Delete this animal?')) return;
	const a = animals[index];
	animals.splice(index,1);
	saveData();
	displayAnimals();
	updateOverviewStats();
	addActivity(`Deleted animal: ${a.name}`, 'animal');
}

// Health Reports
function displayHealthReports(){
	const list = document.getElementById('healthReportsList');
	if (healthReports.length === 0) { list.innerHTML = '<div class="empty-state"><i class="fas fa-heartbeat"></i><h3>No Health Reports</h3><p>Click "Add Health Report" to add one.</p></div>'; return; }
	list.innerHTML = healthReports.map((r,i)=>`
		<div class="health-report-item">
			<div class="health-report-header"><span class="health-report-animal">${getAnimalName(r.animalId)}</span><span class="health-report-date">${formatDate(r.date)}</span></div>
			<div class="health-report-details">
				<div class="info-row"><span class="info-label">Condition:</span><span class="info-value">${r.condition}</span></div>
				<div class="info-row"><span class="info-label">Temperature:</span><span class="info-value">${r.temperature? r.temperature+'°C':'N/A'}</span></div>
				<div class="info-row"><span class="info-label">Veterinarian:</span><span class="info-value">${r.vet||'N/A'}</span></div>
			</div>
			${r.notes?`<div class="health-report-notes">${r.notes}</div>`:''}
			<div class="card-actions" style="margin-top:15px;">
				<button class="delete-btn" onclick="deleteHealthReport(${i})"><i class="fas fa-trash"></i> Delete</button>
			</div>
		</div>`).join('');
}

function handleAddHealthReport(e){
	e.preventDefault();
	const perm = getPermissions(currentUser.role);
	if (!perm.createHealth) { alert('No permission to create health reports'); return; }
	const report = {
		id: Date.now(),
		animalId: parseInt(document.getElementById('healthAnimalId').value),
		date: document.getElementById('healthDate').value,
		condition: document.getElementById('healthCondition').value,
		temperature: document.getElementById('healthTemperature').value ? parseFloat(document.getElementById('healthTemperature').value) : null,
		notes: document.getElementById('healthNotes').value,
		vet: document.getElementById('healthVet').value,
		timestamp: new Date().toISOString()
	};
	healthReports.push(report);
	saveData();
	closeModal('addHealthReportModal');
	displayHealthReports();
	updateOverviewStats();
	addActivity(`Added health report for ${getAnimalName(report.animalId)}`, 'health');
	document.getElementById('addHealthReportForm').reset();
}

function updateAnimalSelect(){
	const sel1 = document.getElementById('healthAnimalId');
	const sel2 = document.getElementById('consumptionAnimal');
	const sel3 = document.getElementById('scheduleAnimal');
	[sel1, sel2, sel3].forEach(sel=>{ if (!sel) return; sel.innerHTML = '<option value="">Select Animal</option>'; animals.forEach(a=>{ const o=document.createElement('option'); o.value=a.id; o.textContent=`${a.name} (${a.type})`; sel.appendChild(o); }); });
}

function getAnimalName(id){ const a=animals.find(x=>x.id===id); return a? a.name : 'Unknown Animal'; }

function deleteHealthReport(index){
	const perm = getPermissions(currentUser.role);
	if (!perm.deleteHealth && currentUser.role!=='admin') { alert('No permission to delete health reports'); return; }
	if (!confirm('Delete this health report?')) return;
	const r = healthReports[index];
	healthReports.splice(index,1);
	saveData();
	displayHealthReports();
	updateOverviewStats();
	addActivity(`Deleted health report for ${getAnimalName(r.animalId)}`, 'health');
}

// Food
function displayFoodItems(){
	const grid = document.getElementById('foodGrid');
	const perm = getPermissions(currentUser.role);
	if (foodItems.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-seedling"></i><h3>No Food Items</h3><p>Click "Add Food Item" to add one.</p></div>'; return; }
	grid.innerHTML = foodItems.map((f,i)=>`
		<div class="card">
			<div class="card-header">
				<h3 class="card-title">${f.name}</h3>
				<div class="card-actions">
					<button class="edit-btn" ${!perm.editFood?'disabled style=\"opacity:.6;pointer-events:none\"':''} onclick="openFoodEdit(${i})"><i class="fas fa-edit"></i></button>
					<button class="delete-btn" ${!perm.deleteFood?'disabled style=\"opacity:.6;pointer-events:none\"':''} onclick="deleteFood(${i})"><i class="fas fa-trash"></i></button>
				</div>
			</div>
			<div class="card-info">
				<div class="info-row"><span class="info-label">Type:</span><span class="info-value">${f.type}</span></div>
				<div class="info-row"><span class="info-label">Quantity:</span><span class="info-value">${f.quantity} kg</span></div>
				<div class="info-row"><span class="info-label">Expiry:</span><span class="info-value">${f.expiry?formatDate(f.expiry):'N/A'}</span></div>
				<div class="info-row"><span class="info-label">Supplier:</span><span class="info-value">${f.supplier||'N/A'}</span></div>
			</div>
		</div>`).join('');
}

function handleSaveFood(e){
	e.preventDefault();
	const id = document.getElementById('foodId').value;
	const perm = getPermissions(currentUser.role);
	const f = {
		id: id ? Number(id) : Date.now(),
		name: document.getElementById('foodName').value.trim(),
		type: document.getElementById('foodType').value,
		quantity: parseFloat(document.getElementById('foodQuantity').value),
		expiry: document.getElementById('foodExpiry').value,
		supplier: document.getElementById('foodSupplier').value,
		dateAdded: new Date().toISOString()
	};
	if (id) {
		if (!perm.editFood) { alert('No permission to edit food'); return; }
		const idx = foodItems.findIndex(x=> String(x.id) === String(id));
		if (idx>=0) foodItems[idx] = { ...foodItems[idx], ...f };
		addActivity(`Updated food item: ${f.name}`,'food');
	} else {
		if (!perm.createFood) { alert('No permission to create food'); return; }
		foodItems.push(f);
		addActivity(`Added food item: ${f.name}`,'food');
	}
	saveData();
	closeModal('addFoodModal');
	displayFoodItems();
	updateOverviewStats();
	document.getElementById('addFoodForm').reset();
	document.getElementById('foodModalTitle').textContent = 'Add Food Item';
}

function openFoodEdit(index){
	const f = foodItems[index];
	document.getElementById('foodModalTitle').textContent = 'Edit Food Item';
	document.getElementById('foodId').value = f.id;
	document.getElementById('foodName').value = f.name;
	document.getElementById('foodType').value = f.type;
	document.getElementById('foodQuantity').value = f.quantity;
	document.getElementById('foodExpiry').value = f.expiry||'';
	document.getElementById('foodSupplier').value = f.supplier||'';
	openModal('addFoodModal');
}

function deleteFood(index){
	const perm = getPermissions(currentUser.role);
	if (!perm.deleteFood && currentUser.role!=='admin') { alert('No permission to delete food'); return; }
	if (!confirm('Delete this food item?')) return;
	const f = foodItems[index];
	foodItems.splice(index,1);
	saveData();
	displayFoodItems();
	updateOverviewStats();
	addActivity(`Deleted food item: ${f.name}`,'food');
}

// Medicine
function displayMedicines(){
	const grid = document.getElementById('medicineGrid');
	const perm = getPermissions(currentUser.role);
	if (medicines.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-pills"></i><h3>No Medicines</h3><p>Click "Add Medicine" to add one.</p></div>'; return; }
	grid.innerHTML = medicines.map((m,i)=>`
		<div class="card">
			<div class="card-header">
				<h3 class="card-title">${m.name}</h3>
				<div class="card-actions">
					<button class="edit-btn" ${!perm.editMedicine?'disabled style=\"opacity:.6;pointer-events:none\"':''} onclick="openMedicineEdit(${i})"><i class="fas fa-edit"></i></button>
					<button class="delete-btn" ${!perm.deleteMedicine?'disabled style=\"opacity:.6;pointer-events:none\"':''} onclick="deleteMedicine(${i})"><i class="fas fa-trash"></i></button>
				</div>
			</div>
			<div class="card-info">
				<div class="info-row"><span class="info-label">Type:</span><span class="info-value">${m.type}</span></div>
				<div class="info-row"><span class="info-label">Quantity:</span><span class="info-value">${m.quantity} ${m.unit}</span></div>
				<div class="info-row"><span class="info-label">Expiry:</span><span class="info-value">${formatDate(m.expiry)}</span></div>
				<div class="info-row"><span class="info-label">Dosage:</span><span class="info-value">${m.dosage||'N/A'}</span></div>
			</div>
		</div>`).join('');
}

function handleSaveMedicine(e){
	e.preventDefault();
	const id = document.getElementById('medicineId').value;
	const perm = getPermissions(currentUser.role);
	const m = {
		id: id ? Number(id) : Date.now(),
		name: document.getElementById('medicineName').value.trim(),
		type: document.getElementById('medicineType').value,
		quantity: parseInt(document.getElementById('medicineQuantity').value),
		unit: document.getElementById('medicineUnit').value,
		expiry: document.getElementById('medicineExpiry').value,
		dosage: document.getElementById('medicineDosage').value,
		dateAdded: new Date().toISOString()
	};
	if (id) {
		if (!perm.editMedicine) { alert('No permission to edit medicine'); return; }
		const idx = medicines.findIndex(x=> String(x.id) === String(id));
		if (idx>=0) medicines[idx] = { ...medicines[idx], ...m };
		addActivity(`Updated medicine: ${m.name}`,'medicine');
	} else {
		if (!perm.createMedicine) { alert('No permission to create medicine'); return; }
		medicines.push(m);
		addActivity(`Added medicine: ${m.name}`,'medicine');
	}
	saveData();
	closeModal('addMedicineModal');
	displayMedicines();
	updateOverviewStats();
	document.getElementById('addMedicineForm').reset();
	document.getElementById('medicineModalTitle').textContent = 'Add Medicine';
}

function openMedicineEdit(index){
	const m = medicines[index];
	document.getElementById('medicineModalTitle').textContent = 'Edit Medicine';
	document.getElementById('medicineId').value = m.id;
	document.getElementById('medicineName').value = m.name;
	document.getElementById('medicineType').value = m.type;
	document.getElementById('medicineQuantity').value = m.quantity;
	document.getElementById('medicineUnit').value = m.unit;
	document.getElementById('medicineExpiry').value = m.expiry;
	document.getElementById('medicineDosage').value = m.dosage||'';
	openModal('addMedicineModal');
}

function deleteMedicine(index){
	const perm = getPermissions(currentUser.role);
	if (!perm.deleteMedicine) { alert('No permission to delete medicine'); return; }
	if (!confirm('Delete this medicine?')) return;
	const m = medicines[index];
	medicines.splice(index,1);
	saveData();
	displayMedicines();
	updateOverviewStats();
	addActivity(`Deleted medicine: ${m.name}`,'medicine');
}

// Consumption
function displayConsumption(){
	const list = document.getElementById('consumptionList');
	if (consumptionLogs.length===0){ list.innerHTML = '<div class="empty-state"><i class="fas fa-utensils"></i><h3>No Consumption Records</h3><p>Use "Record Consumption" to add one.</p></div>'; return; }
	list.innerHTML = consumptionLogs.slice().reverse().map(c=>`
		<div class="health-report-item">
			<div class="health-report-header"><span class="health-report-animal">${getAnimalName(c.animalId)}</span><span class="health-report-date">${formatDate(c.date)}</span></div>
			<div class="health-report-details">
				<div class="info-row"><span class="info-label">Type:</span><span class="info-value">${c.type}</span></div>
				<div class="info-row"><span class="info-label">Item:</span><span class="info-value">${getItemNameByType(c.type, c.itemId)}</span></div>
				<div class="info-row"><span class="info-label">Quantity:</span><span class="info-value">${c.quantity}</span></div>
			</div>
			${c.notes?`<div class="health-report-notes">${c.notes}</div>`:''}
		</div>
	`).join('');
}

function openConsumptionModal(){
	populateConsumptionSelectors();
	openModal('consumptionModal');
}

function populateConsumptionSelectors(){
	const animalSel = document.getElementById('consumptionAnimal');
	const typeSel = document.getElementById('consumptionType');
	const itemSel = document.getElementById('consumptionItem');
	animalSel.innerHTML = '<option value="">Select Animal</option>';
	animals.forEach(a=>{ const o=document.createElement('option'); o.value=a.id; o.textContent=`${a.name} (${a.type})`; animalSel.appendChild(o); });
	function fillItems(){
		itemSel.innerHTML = '<option value="">Select Item</option>';
		if (typeSel.value==='food') foodItems.forEach(fi=>{ const o=document.createElement('option'); o.value=fi.id; o.textContent=fi.name; itemSel.appendChild(o); });
		if (typeSel.value==='medicine') medicines.forEach(mi=>{ const o=document.createElement('option'); o.value=mi.id; o.textContent=mi.name; itemSel.appendChild(o); });
	}
	typeSel.onchange = fillItems; fillItems();
}

function handleRecordConsumption(e){
	e.preventDefault();
	const perm = getPermissions(currentUser.role);
	if (!perm.recordConsumption) { alert('No permission to record consumption'); return; }
	const type = document.getElementById('consumptionType').value;
	const itemId = parseInt(document.getElementById('consumptionItem').value);
	const qty = parseFloat(document.getElementById('consumptionQty').value);
	const log = {
		id: Date.now(),
		animalId: parseInt(document.getElementById('consumptionAnimal').value),
		type,
		itemId,
		quantity: qty,
		date: document.getElementById('consumptionDate').value,
		notes: document.getElementById('consumptionNotes').value
	};
	// decrement inventory
	if (type==='food') {
		const idx = foodItems.findIndex(f=>f.id===itemId);
		if (idx>=0) foodItems[idx].quantity = Math.max(0, (parseFloat(foodItems[idx].quantity)||0) - qty);
	}
	if (type==='medicine') {
		const idx = medicines.findIndex(m=>m.id===itemId);
		if (idx>=0) medicines[idx].quantity = Math.max(0, (parseFloat(medicines[idx].quantity)||0) - qty);
	}
	consumptionLogs.push(log);
	saveData();
	closeModal('consumptionModal');
	displayConsumption();
	updateOverviewStats();
	addActivity(`Consumed ${qty} from ${type} for ${getAnimalName(log.animalId)}`,'info');
}

function getItemNameByType(type, id){
	if (type==='food'){ const f=foodItems.find(x=>x.id===id); return f?f.name:'Unknown'; }
	if (type==='medicine'){ const m=medicines.find(x=>x.id===id); return m?m.name:'Unknown'; }
	return 'Unknown';
}

// Schedule
function displaySchedules(){
	const list = document.getElementById('scheduleList');
	if (schedules.length===0){ list.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-check"></i><h3>No Schedules</h3><p>Use "Add Schedule" to create one.</p></div>'; return; }
	list.innerHTML = schedules.slice().reverse().map((s,i)=>{
		const dt = new Date(`${s.date}T${s.time||'00:00'}`);
		const overdue = !s.done && dt < new Date();
		return `
		<div class="health-report-item" style="border-left-color:${overdue?'#dc3545':'#667eea'}">
			<div class="health-report-header">
				<span class="health-report-animal">${getAnimalName(s.animalId)} • ${s.type==='food'?'Food':'Medicine'}</span>
				<span class="health-report-date">${s.date} ${s.time||''}</span>
			</div>
			<div class="health-report-details">
				<div class="info-row"><span class="info-label">Item:</span><span class="info-value">${getItemNameByType(s.type, s.itemId)}</span></div>
				<div class="info-row"><span class="info-label">Qty:</span><span class="info-value">${s.quantity}</span></div>
				<div class="info-row"><label><input type="checkbox" ${s.done?'checked':''} onchange="toggleScheduleDone(${i}, this.checked)"> Done</label></div>
			</div>
			${s.notes?`<div class="health-report-notes">${s.notes}</div>`:''}
		</div>`;
	}).join('');
}

function openScheduleModal(){
	populateScheduleSelectors();
	openModal('scheduleModal');
}

function populateScheduleSelectors(){
	const animalSel = document.getElementById('scheduleAnimal');
	const typeSel = document.getElementById('scheduleType');
	const itemSel = document.getElementById('scheduleItem');
	animalSel.innerHTML = '<option value="">Select Animal</option>';
	animals.forEach(a=>{ const o=document.createElement('option'); o.value=a.id; o.textContent=`${a.name} (${a.type})`; animalSel.appendChild(o); });
	function fillItems(){
		itemSel.innerHTML = '<option value="">Select Item</option>';
		if (typeSel.value==='food') foodItems.forEach(fi=>{ const o=document.createElement('option'); o.value=fi.id; o.textContent=fi.name; itemSel.appendChild(o); });
		if (typeSel.value==='medicine') medicines.forEach(mi=>{ const o=document.createElement('option'); o.value=mi.id; o.textContent=mi.name; itemSel.appendChild(o); });
	}
	typeSel.onchange = fillItems; fillItems();
}

function handleAddSchedule(e){
	e.preventDefault();
	const perm = getPermissions(currentUser.role);
	if (!perm.manageSchedule) { alert('No permission to manage schedule'); return; }
	const s = {
		id: Date.now(),
		animalId: parseInt(document.getElementById('scheduleAnimal').value),
		type: document.getElementById('scheduleType').value,
		itemId: parseInt(document.getElementById('scheduleItem').value),
		quantity: parseFloat(document.getElementById('scheduleQty').value),
		date: document.getElementById('scheduleDate').value,
		time: document.getElementById('scheduleTime').value,
		notes: document.getElementById('scheduleNotes').value,
		done: false
	};
	schedules.push(s);
	saveData();
	closeModal('scheduleModal');
	displaySchedules();
	updateNotifications();
	addActivity(`Scheduled ${s.type} for ${getAnimalName(s.animalId)}`,'info');
}

function toggleScheduleDone(index, checked){
	schedules[index].done = checked;
	saveData();
	updateNotifications();
}

// Users (Admin)
function displayUsers(){
	const grid = document.getElementById('usersGrid');
	const perm = getPermissions(currentUser.role);
	if (!perm.manageUsers) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-ban"></i><h3>No Permission</h3><p>Only admins can manage users.</p></div>'; return; }
	if (users.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><h3>No Users</h3><p>Click "Create User" to add one.</p></div>'; return; }
	grid.innerHTML = users.map((u,i)=>`
		<div class="card">
			<div class="card-header">
				<h3 class="card-title">${u.name}</h3>
				<div class="card-actions">
					<button class="edit-btn" onclick="openUserModal(${i})"><i class="fas fa-edit"></i></button>
					<button class="delete-btn" onclick="deleteUser(${i})"><i class="fas fa-trash"></i></button>
				</div>
			</div>
			<div class="card-info">
				<div class="info-row"><span class="info-label">Username:</span><span class="info-value">${u.username}</span></div>
				<div class="info-row"><span class="info-label">Role:</span><span class="info-value">${u.role}</span></div>
			</div>
		</div>`).join('');
}

function openUserModal(index=null){
	const perm = getPermissions(currentUser.role);
	if (!perm.manageUsers) { alert('No permission'); return; }
	const title = document.getElementById('userModalTitle');
	const id = document.getElementById('userId');
	const username = document.getElementById('userUsername');
	const password = document.getElementById('userPassword');
	const name = document.getElementById('userName');
	const role = document.getElementById('userRole');
	if (index===null){ title.textContent='Create User'; id.value=''; username.value=''; password.value=''; name.value=''; role.value='viewer'; }
	else { const u=users[index]; title.textContent='Edit User'; id.value=u.id; username.value=u.username; password.value=u.password; name.value=u.name; role.value=u.role; }
	openModal('userModal');
}

function handleSaveUser(e){
	e.preventDefault();
	const perm = getPermissions(currentUser.role);
	if (!perm.manageUsers) { alert('No permission'); return; }
	const id = document.getElementById('userId').value;
	const username = document.getElementById('userUsername').value.trim();
	const password = document.getElementById('userPassword').value.trim();
	const name = document.getElementById('userName').value.trim();
	const role = document.getElementById('userRole').value;
	if (!username||!password||!name){ alert('All fields are required'); return; }
	if (id){
		const idx = users.findIndex(u=> String(u.id)===String(id));
		if (idx>=0) users[idx] = { ...users[idx], username, password, name, role };
		addActivity(`Updated user ${name}`,'info');
	} else {
		if (users.some(u=>u.username===username)) { alert('Username already exists'); return; }
		users.push({ id: Date.now(), username, password, name, role });
		addActivity(`Created user ${name}`,'info');
	}
	saveData();
	closeModal('userModal');
	displayUsers();
}

function deleteUser(index){
	const perm = getPermissions(currentUser.role);
	if (!perm.manageUsers) { alert('No permission'); return; }
	const u = users[index];
	if (u.username === currentUser.username){ alert('You cannot delete the currently logged in user'); return; }
	if (!confirm('Delete this user?')) return;
	users.splice(index,1);
	saveData();
	displayUsers();
	addActivity(`Deleted user ${u.name}`,'info');
}

// Utils
function openModal(id){
	document.getElementById(id).classList.remove('hidden');
	const today = new Date().toISOString().split('T')[0];
	document.querySelectorAll('input[type="date"]').forEach(inp=>{ if(!inp.value) inp.value=today; });
}
function closeModal(id){ document.getElementById(id).classList.add('hidden'); }
function saveData(){ localStorage.setItem('users', JSON.stringify(users)); localStorage.setItem('animals', JSON.stringify(animals)); localStorage.setItem('healthReports', JSON.stringify(healthReports)); localStorage.setItem('foodItems', JSON.stringify(foodItems)); localStorage.setItem('medicines', JSON.stringify(medicines)); localStorage.setItem('activities', JSON.stringify(activities)); localStorage.setItem('consumptionLogs', JSON.stringify(consumptionLogs)); localStorage.setItem('schedules', JSON.stringify(schedules)); }
function addActivity(message, type='info'){ activities.push({ id: Date.now(), message, type, timestamp: new Date().toISOString() }); if (activities.length>50) activities = activities.slice(-50); saveData(); }
function formatDate(s){ const d=new Date(s); return d.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}) + (String(s).includes('T')? ' ' + d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : ''); }

// Demo data
function seedDemoData(){
	animals = [
		{ id: 1, name: 'Bella', type: 'cow', age: 24, weight: 450, breed: 'Holstein', healthStatus: 'healthy', dateAdded: new Date().toISOString() },
		{ id: 2, name: 'Max', type: 'sheep', age: 18, weight: 65, breed: 'Merino', healthStatus: 'healthy', dateAdded: new Date().toISOString() },
		{ id: 3, name: 'Luna', type: 'goat', age: 12, weight: 35, breed: 'Nubian', healthStatus: 'recovering', dateAdded: new Date().toISOString() }
	];
	foodItems = [
		{ id: 1, name: 'Alfalfa Hay', type: 'hay', quantity: 500, expiry: new Date(Date.now()+365*24*60*60*1000).toISOString().split('T')[0], supplier: 'Green Pastures Farm', dateAdded: new Date().toISOString() },
		{ id: 2, name: 'Corn Feed', type: 'grain', quantity: 200, expiry: new Date(Date.now()+180*24*60*60*1000).toISOString().split('T')[0], supplier: 'Grain Co-op', dateAdded: new Date().toISOString() }
	];
	medicines = [
		{ id: 1, name: 'Penicillin', type: 'antibiotic', quantity: 50, unit: 'ml', expiry: new Date(Date.now()+365*24*60*60*1000).toISOString().split('T')[0], dosage: '2ml per 100kg body weight', dateAdded: new Date().toISOString() },
		{ id: 2, name: 'Vitamin B Complex', type: 'vitamin', quantity: 100, unit: 'tablets', expiry: new Date(Date.now()+730*24*60*60*1000).toISOString().split('T')[0], dosage: '1 tablet daily', dateAdded: new Date().toISOString() }
	];
	healthReports = [
		{ id: 1, animalId: 3, date: new Date(Date.now()-7*24*60*60*1000).toISOString().split('T')[0], condition: 'digestive', temperature: 38.5, notes: 'Mild digestive upset, prescribed probiotics', vet: 'Dr. Smith', timestamp: new Date(Date.now()-7*24*60*60*1000).toISOString() }
	];
	activities = [{ id: 1, message: 'System initialized with demo data', type: 'info', timestamp: new Date().toISOString() }];
	saveData();
}
