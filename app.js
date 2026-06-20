import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, updateDoc, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

// TODO: Replace with your actual Firebase Project Configuration snippet
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const pgContainer = document.getElementById('pgContainer');
const ownerPgSelect = document.getElementById('ownerPgSelect');

// 1. REAL-TIME DATA SYNC: Fetch listings and render them
onSnapshot(collection(db, "pg_listings"), (snapshot) => {
    pgContainer.innerHTML = "";
    ownerPgSelect.innerHTML = "";

    if(snapshot.empty) {
        pgContainer.innerHTML = `<p class="text-gray-500 col-span-full text-center py-8">No PGs listed yet. Be the first to suggest one!</p>`;
        return;
    }

    snapshot.forEach((doc) => {
        const data = doc.data();
        const id = doc.id;

        // Populate the Owner selection drop-down list dynamically
        const option = document.createElement('option');
        option.value = id;
        option.textContent = `${data.title} (${data.address.substring(0, 20)}...)`;
        ownerPgSelect.appendChild(option);

        // Build Card View HTML components 
        const card = document.createElement('div');
        card.className = "bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 flex flex-col justify-between";
        
        const isVerified = data.isVerifiedByOwner;
        const displayPhoto = isVerified ? data.roomPhoto : data.coverPhoto;

        card.innerHTML = `
            <div>
                <div class="relative h-48 bg-gray-200">
                    <img src="${displayPhoto}" class="w-full h-full object-cover" alt="Property">
                    <span class="absolute top-3 left-3 ${isVerified ? 'bg-emerald-500' : 'bg-amber-500'} text-white text-xs font-semibold px-2 py-1 rounded">
                        <i class="fa-solid ${isVerified ? 'fa-circle-check' : 'fa-clock'} mr-1"></i> 
                        ${isVerified ? 'Owner Verified' : 'Awaiting Owner Photos'}
                    </span>
                </div>
                <div class="p-6">
                    <h3 class="font-bold text-xl mb-1">${data.title}</h3>
                    <p class="text-gray-500 text-sm flex items-center gap-1 mb-4">
                        <i class="fa-solid fa-location-dot text-gray-400"></i> ${data.address}
                    </p>
                    ${!isVerified ? `
                        <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800 text-xs flex items-start gap-2">
                            <i class="fa-solid fa-circle-info mt-0.5"></i>
                            <p>Added by community. Interior room photos will unlock when claimed by the owner.</p>
                        </div>
                    ` : `
                        <div class="flex gap-2 text-xs">
                            <span class="bg-gray-100 text-gray-600 px-2 py-1 rounded">Verified Interior Layout</span>
                        </div>
                    `}
                </div>
            </div>
            <div class="px-6 pb-6 pt-2 border-t border-gray-50 flex items-center justify-between">
                <div>
                    <span class="text-2xl font-bold text-gray-900">${isVerified ? '₹' + data.price : 'Rent Locked'}</span>
                    ${isVerified ? '<span class="text-gray-500 text-xs">/month</span>' : ''}
                </div>
                <button class="${isVerified ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'text-indigo-600 hover:text-indigo-800'} font-semibold text-sm px-4 py-2 rounded-lg transition cursor-pointer">
                    ${isVerified ? 'Contact Owner' : 'View Details &rarr;'}
                </button>
            </div>
        `;
        pgContainer.appendChild(card);
    });
});

// 2. SUBMIT LISTING HANDLER (Regular users only specify basic info)
document.getElementById('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPg = {
        title: document.getElementById('userPgName').value,
        address: document.getElementById('userPgAddress').value,
        coverPhoto: document.getElementById('userPgImage').value,
        roomPhoto: "", 
        price: null,
        isVerifiedByOwner: false,
        createdAt: new Date()
    };
    try {
        await addDoc(collection(db, "pg_listings"), newPg);
        alert("Listing submitted successfully!");
        document.getElementById('userForm').reset();
        document.getElementById('userModal').classList.add('hidden');
    } catch(err) {
        alert("Submission failed. Check your security rule conditions.");
    }
});

// 3. OWNER CLAIM HANDLER (Adds internal room photo layouts and opens pricing)
document.getElementById('ownerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const selectedId = ownerPgSelect.value;
    if(!selectedId) return;

    const docRef = doc(db, "pg_listings", selectedId);
    try {
        await updateDoc(docRef, {
            price: document.getElementById('ownerPrice').value,
            roomPhoto: document.getElementById('ownerRoomImage').value,
            isVerifiedByOwner: true
        });
        alert("Owner data verified and updated successfully!");
        document.getElementById('ownerForm').reset();
        document.getElementById('ownerModal').classList.add('hidden');
    } catch(err) {
        alert("Update failed. Make sure you are authorized.");
    }
});