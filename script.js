// TODO: Replace placeholders with the actual configurations from your Firebase Web Console app dashboard.
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const pgContainer = document.getElementById('pgContainer');
const ownerPgSelect = document.getElementById('ownerPgSelect');
const authBtn = document.getElementById('authBtn');

let isLoginMode = true;

// 1. TRACK AUTH STATE CHANGED
auth.onAuthStateChanged(user => {
    currentUser = user; // Sets the helper check variable in HTML
    if (user) {
        authBtn.innerHTML = `<i class="fa-solid fa-sign-out-alt mr-1"></i> Logout (${user.email.split('@')[0]})`;
        authBtn.onclick = () => {
            auth.signOut().then(() => alert("Logged out successfully!"));
        };
    } else {
        authBtn.innerHTML = `<i class="fa-solid fa-user-circle mr-1"></i> Login / Signup`;
        authBtn.onclick = () => toggleModal('authModal');
    }
});

// 2. LOGIN / SIGNUP FORM HANDLER
document.getElementById('toggleAuthMode').addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    document.getElementById('authModalTitle').textContent = isLoginMode ? "Account Login" : "Create Account";
    document.getElementById('authSubmitBtn').textContent = isLoginMode ? "Login" : "Sign Up";
    document.getElementById('toggleAuthMode').textContent = isLoginMode ? "Don't have an account? Sign Up" : "Already have an account? Login";
});

document.getElementById('authForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;

    if (isLoginMode) {
        auth.signInWithEmailAndPassword(email, password)
            .then(() => {
                alert("Welcome back!");
                toggleModal('authModal');
                document.getElementById('authForm').reset();
            }).catch(err => alert(err.message));
    } else {
        auth.createUserWithEmailAndPassword(email, password)
            .then(() => {
                alert("Account created successfully!");
                toggleModal('authModal');
                document.getElementById('authForm').reset();
            }).catch(err => alert(err.message));
    }
});

// 3. REAL-TIME EVENT LISTENER (Fetch and Display Data)
db.collection("pg_listings").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
    pgContainer.innerHTML = "";
    ownerPgSelect.innerHTML = "";

    if (snapshot.empty) {
        pgContainer.innerHTML = `<p class="text-gray-500 col-span-full text-center py-8">No PGs listed yet. Be the first to suggest one!</p>`;
        return;
    }

    snapshot.forEach((doc) => {
        const data = doc.data();
        const id = doc.id;

        // Populate owner selection form dropdown
        const option = document.createElement('option');
        option.value = id;
        option.textContent = `${data.title} (${data.address.substring(0, 20)}...)`;
        ownerPgSelect.appendChild(option);

        // Card Display Layout
        const card = document.createElement('div');
        card.className = "bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100 flex flex-col justify-between transition hover:shadow-md";
        
        const isVerified = data.isVerifiedByOwner;
        const activePhoto = isVerified ? data.roomPhoto : data.coverPhoto;
        const activeContact = isVerified ? data.ownerContact : data.userContact;

        card.innerHTML = `
            <div>
                <div class="relative h-48 bg-gray-100">
                    <img src="${activePhoto}" class="w-full h-full object-cover" alt="PG Image">
                    <span class="absolute top-3 left-3 ${isVerified ? 'bg-emerald-600' : 'bg-amber-600'} text-white text-[11px] font-bold px-2 py-1 rounded shadow-sm">
                        <i class="fa-solid ${isVerified ? 'fa-circle-check' : 'fa-hourglass-start'} mr-1"></i> 
                        ${isVerified ? 'Owner Room Verified' : 'Awaiting Room Photos'}
                    </span>
                </div>
                <div class="p-5">
                    <h3 class="font-bold text-lg text-gray-900 mb-1">${data.title}</h3>
                    <p class="text-gray-500 text-xs flex items-start gap-1 mb-3">
                        <i class="fa-solid fa-location-dot text-gray-400 mt-0.5"></i> ${data.address}
                    </p>
                    <p class="text-gray-700 text-xs font-medium flex items-center gap-1 bg-gray-50 p-2 rounded border border-gray-100 mb-3">
                        <i class="fa-solid fa-phone text-indigo-500 text-[10px]"></i> 
                        <span><strong>Contact:</strong> ${activeContact}</span>
                    </p>
                    ${!isVerified ? `
                        <div class="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-800 text-[11px] flex items-start gap-1.5">
                            <i class="fa-solid fa-circle-info mt-0.5"></i>
                            <p>Suggested by a scout user. Room photos hide until the property owner verifies ownership details.</p>
                        </div>
                    ` : `
                        <span class="inline-block bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded">
                            <i class="fa-solid fa-bed mr-1"></i> Interior Layout Added
                        </span>
                    `}
                </div>
            </div>
            <div class="px-5 pb-5 pt-3 border-t border-gray-50 flex items-center justify-between">
                <div>
                    <span class="text-xl font-extrabold text-gray-900">${isVerified ? '₹' + data.price : 'Rent Locked'}</span>
                    ${isVerified ? '<span class="text-gray-400 text-xs font-normal">/mo</span>' : ''}
                </div>
                <button onclick="alert('Reach out via: ${activeContact}')" class="text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer ${isVerified ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}">
                    ${isVerified ? 'Connect to Owner' : 'Ask Informant'}
                </button>
            </div>
        `;
        pgContainer.appendChild(card);
    });
});

// 4. SUBMIT LISTING HANDLER (Regular Users)
document.getElementById('userForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    db.collection("pg_listings").add({
        title: document.getElementById('userPgName').value,
        address: document.getElementById('userPgAddress').value,
        userContact: document.getElementById('userContact').value,
        coverPhoto: document.getElementById('userPgImage').value,
        roomPhoto: "", 
        price: null,   
        ownerContact: "",
        isVerifiedByOwner: false,
        createdAt: new Date(),
        uid: currentUser.uid // Links the post to the logged-in user
    })
    .then(() => {
        alert("Success! Entry added.");
        document.getElementById('userForm').reset();
        document.getElementById('userModal').classList.add('hidden');
    }).catch(err => alert(err.message));
});

// 5. UPDATE CLAIM LISTING HANDLER (Owners)
document.getElementById('ownerForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const selectedId = ownerPgSelect.value;
    if(!selectedId) return alert("Please select an active item.");

    db.collection("pg_listings").doc(selectedId).update({
        price: document.getElementById('ownerPrice').value,
        ownerContact: document.getElementById('ownerContact').value,
        roomPhoto: document.getElementById('ownerRoomImage').value, 
        isVerifiedByOwner: true,
        ownerUid: currentUser.uid // Links the verification claim to the logged-in owner
    })
    .then(() => {
        alert("Listing updated with official owner room snapshots and pricing!");
        document.getElementById('ownerForm').reset();
        document.getElementById('ownerModal').classList.add('hidden');
    }).catch(err => alert(err.message));
});