import { db, auth } from './firebase-config.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { collection, addDoc, getDocs, deleteDoc, updateDoc, getDoc, doc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const categoriesList = [
    "French", "Worksheets", "Mystery", "English", "German", "Fiction", 
    "Teachers", "Literature", "Vocabulary", "Kids", "Exams", "Spanish", 
    "Self Help", "Biography", "Course", "Education"
];

// STATE FOR EDITING
let isEditing = false;
let editingBookId = null;

// 1. Auth Listener
onAuthStateChanged(auth, user => {
    if (user) {
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('dashboard-section').style.display = 'block';
        initCategories(); 
        loadBooks();      
    } else {
        document.getElementById('login-section').style.display = 'block';
        document.getElementById('dashboard-section').style.display = 'none';
    }
});

// 2. Login
const loginForm = document.getElementById('login-form');
if(loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await signInWithEmailAndPassword(auth, document.getElementById('admin-email').value, document.getElementById('admin-password').value);
        } catch (error) {
            alert("Login Failed: " + error.message);
        }
    });
}

// 3. Logout
document.getElementById('logout-btn')?.addEventListener('click', () => signOut(auth));

// 4. Initialize Categories
function initCategories() {
    const checkboxContainer = document.getElementById('category-checkboxes-container');
    const filterSelect = document.getElementById('filter-category');

    checkboxContainer.innerHTML = ''; 
    filterSelect.innerHTML = '<option value="All">All Categories</option>';

    categoriesList.forEach(cat => {
        const label = document.createElement('label');
        label.style.display = 'flex';
        label.style.alignItems = 'center';
        label.style.marginBottom = '5px';
        label.style.cursor = 'pointer';
        label.innerHTML = `<input type="checkbox" value="${cat}" class="cat-checkbox" style="width:auto; margin-right:10px;"> ${cat}`;
        checkboxContainer.appendChild(label);

        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        filterSelect.appendChild(option);
    });

    filterSelect.addEventListener('change', () => loadBooks());

    const searchInput = document.getElementById('admin-search-input');
    searchInput.addEventListener('input', () => loadBooks());

    const toggleBtn = document.getElementById('toggle-books-btn');
    const listContainer = document.getElementById('admin-book-list-container');
    
    toggleBtn.addEventListener('click', () => {
        if (listContainer.style.display === 'none') {
            listContainer.style.display = 'block';
            toggleBtn.textContent = 'Hide List';
        } else {
            listContainer.style.display = 'none';
            toggleBtn.textContent = 'Show List';
        }
    });
}

// 5. Add / Update Book Logic
const addBookForm = document.getElementById('add-book-form');
if (addBookForm) {
    addBookForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const checkboxes = document.querySelectorAll('.cat-checkbox:checked');
        const selectedCats = Array.from(checkboxes).map(cb => cb.value);

        if (selectedCats.length === 0) {
            alert("Please select at least one category.");
            return;
        }

        const bookData = {
            title: document.getElementById('book-title').value,
            author: document.getElementById('book-author').value,
            cover: document.getElementById('book-cover').value,
            downloadLink: document.getElementById('book-download').value,
            embedLink: document.getElementById('book-embed').value,
            categories: selectedCats,
            featured: document.getElementById('book-featured').checked,
        };

        try {
            if (isEditing && editingBookId) {
                // UPDATE EXISTING BOOK
                await updateDoc(doc(db, "books", editingBookId), bookData);
                alert('Book Updated Successfully!');
                resetForm(); // Exit edit mode
            } else {
                // ADD NEW BOOK
                bookData.createdAt = new Date().toISOString();
                await addDoc(collection(db, "books"), bookData);
                alert('Book Added Successfully!');
                addBookForm.reset();
                document.querySelectorAll('.cat-checkbox').forEach(cb => cb.checked = false);
            }
            loadBooks(); 
        } catch (err) {
            alert('Error: ' + err.message);
        }
    });
}

// 6. Reset Form Helper
function resetForm() {
    isEditing = false;
    editingBookId = null;
    document.getElementById('add-book-form').reset();
    document.querySelectorAll('.cat-checkbox').forEach(cb => cb.checked = false);
    
    document.getElementById('form-title').textContent = "Add New Book";
    document.getElementById('submit-btn').textContent = "Add Book";
    document.getElementById('submit-btn').style.backgroundColor = "var(--primary)";
    document.getElementById('cancel-edit-btn').style.display = "none";
}

// Cancel Edit Button
document.getElementById('cancel-edit-btn').addEventListener('click', resetForm);

// 7. Load Books Logic
async function loadBooks() {
    const list = document.getElementById('admin-book-list');
    if (!list) return;
    
    const filterCategory = document.getElementById('filter-category').value;
    const searchTerm = document.getElementById('admin-search-input').value.toLowerCase();

    list.innerHTML = '<p style="text-align:center; color:gray;">Loading...</p>';
    
    try {
        const q = query(collection(db, "books"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        
        list.innerHTML = ''; 
        let count = 0;

        snap.forEach(d => {
            const b = d.data();
            const matchesCategory = (filterCategory === "All") || (b.categories && b.categories.includes(filterCategory));
            const matchesSearch = b.title.toLowerCase().includes(searchTerm) || b.author.toLowerCase().includes(searchTerm);

            if (matchesCategory && matchesSearch) {
                const div = document.createElement('div');
                div.className = 'book-list-item';
                div.innerHTML = `
                    <div style="display:flex; align-items:center;">
                        <img src="${b.cover}" alt="cover" style="width:40px; height:60px; object-fit:cover; margin-right:15px; border-radius:4px;">
                        <div>
                            <div style="font-weight:bold;">${b.title}</div>
                            <div style="font-size:0.85rem; color:#666;">${b.author}</div>
                            <div style="font-size:0.75rem; color:var(--primary); margin-top:2px;">
                                ${b.categories ? b.categories.join(', ') : 'No Category'}
                            </div>
                        </div>
                    </div>
                    <div>
                        <button class="admin-btn" onclick="editBook('${d.id}')" style="padding: 5px 10px; font-size: 0.8rem; background-color:#f59e0b; margin-right:5px;">Edit</button>
                        <button class="admin-btn delete" onclick="deleteBook('${d.id}')" style="padding: 5px 10px; font-size: 0.8rem;">Delete</button>
                    </div>
                `;
                list.appendChild(div);
                count++;
            }
        });

        if (count === 0) list.innerHTML = '<p style="text-align:center; padding:20px;">No books found.</p>';

    } catch (e) {
        list.innerHTML = 'Error: ' + e.message;
    }
}

// 8. Edit Book Function (Attached to Window)
window.editBook = async (id) => {
    try {
        // Fetch fresh data
        const snap = await getDoc(doc(db, "books", id));
        if (!snap.exists()) { alert("Book not found!"); return; }
        
        const b = snap.data();
        
        // Enter Edit Mode
        isEditing = true;
        editingBookId = id;
        
        // Populate Inputs
        document.getElementById('book-title').value = b.title;
        document.getElementById('book-author').value = b.author;
        document.getElementById('book-cover').value = b.cover;
        document.getElementById('book-download').value = b.downloadLink;
        document.getElementById('book-embed').value = b.embedLink || "";
        document.getElementById('book-featured').checked = b.featured || false;

        // Check Categories
        document.querySelectorAll('.cat-checkbox').forEach(cb => {
            cb.checked = b.categories && b.categories.includes(cb.value);
        });

        // Update UI
        document.getElementById('form-title').textContent = "Edit Book";
        document.getElementById('submit-btn').textContent = "Update Book";
        document.getElementById('submit-btn').style.backgroundColor = "#f59e0b"; // Orange for edit
        document.getElementById('cancel-edit-btn').style.display = "block";

        // Scroll to form
        document.getElementById('dashboard-section').scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
        console.error(e);
        alert("Error loading book for edit.");
    }
};

// 9. Delete Logic
window.deleteBook = async (id) => {
    if(confirm('Are you sure you want to delete this book?')) {
        await deleteDoc(doc(db, "books", id));
        loadBooks();
    }
};

// 10. Bulk Upload
const bulkBtn = document.getElementById('bulk-upload-btn');
if (bulkBtn) {
    bulkBtn.addEventListener('click', async () => {
        const jsonText = document.getElementById('bulk-json').value;
        try {
            const booksArray = JSON.parse(jsonText);
            if (!Array.isArray(booksArray)) { alert("Input must be an array"); return; }
            if (!confirm(`Upload ${booksArray.length} books?`)) return;
            bulkBtn.textContent = "Uploading...";
            for (const book of booksArray) {
                await addDoc(collection(db, "books"), { ...book, createdAt: new Date().toISOString() });
            }
            alert(`Success!`);
            document.getElementById('bulk-json').value = '';
            loadBooks();
        } catch (error) { alert("Invalid JSON"); } 
        finally { bulkBtn.textContent = "Upload All"; }
    });
}