import { db } from './firebase-config.js';
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

let allBooks = [];
let currentPage = 1;
const booksPerPage = 30;
let currentFilteredBooks = [];

// Fetch Books
async function fetchBooks() {
    if (allBooks.length > 0) return allBooks;
    try {
        const q = query(collection(db, "books"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        allBooks = [];
        snapshot.forEach(doc => allBooks.push({ id: doc.id, ...doc.data() }));
        return allBooks;
    } catch (error) {
        console.error("Error fetching books:", error);
        return [];
    }
}

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
    const books = await fetchBooks();
    currentFilteredBooks = books;
    
    // Display Bestsellers
    displayBooks(books.slice(0, 20), 'bestseller-books');
    
    // Setup Features
    displayBooksWithPagination();
    displayFeaturedBooksInSlider();
    setupCategoriesScroll(); 
    setupCategories();       
    setupSearch();
    setupMenuToggle();
    setupThemeToggle();
    setupScrollButtons();
    setupContactForm();

    // --- NEW: AUTO-SELECT CATEGORY FROM URL ---
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('category');
    
    if (categoryParam) {
        // Find the button with this ID and simulate click
        const catBtn = document.getElementById(categoryParam);
        if (catBtn) {
            // Scroll to it nicely
            catBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Simulate Click Logic manually to ensure it triggers
            // (We copy the click logic here because dispatchEvent can be tricky with delegation)
            document.querySelectorAll('.category').forEach(c => c.classList.remove('active'));
            catBtn.classList.add('active');
            
            currentFilteredBooks = allBooks.filter(b => b.categories && b.categories.includes(categoryParam));
            currentPage = 1;
            displayBooksWithPagination();
        }
    }
});

// Display Books Helper
function displayBooks(bookList, sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.innerHTML = '';
    bookList.forEach(book => section.appendChild(createBookCard(book)));
}

function createBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.innerHTML = `
        <div class="book-cover">
            <div class="download-cover-btn" title="Download Cover" onclick="window.downloadCover('${book.cover}', '${book.title}')">⬇️</div>
            <div class="book-cover-image" style="background-image: url('${book.cover}')"></div>
        </div>
        <div class="book-info">
            <h3 class="book-title">${book.title}</h3>
            <p class="book-author">by ${book.author}</p>
            <div class="button-container">
                <button class="download-btn" onclick="window.location.href='download.html?bookId=${book.id}'">Download</button>
                <button class="share-btn" onclick="window.shareBook('${book.id}')">➥</button>
                <button class="read-online-btn" onclick="window.location.href='read.html?bookId=${book.id}'">Read online</button>
            </div>
        </div>
    `;
    return card;
}

// Global Helpers
window.downloadCover = (url, title) => {
    fetch(url).then(res => res.blob()).then(blob => {
        const a = document.createElement('a');
        a.href = window.URL.createObjectURL(blob);
        a.download = `${title}.jpg`;
        a.click();
    }).catch(() => alert('Failed to download cover.'));
};

window.shareBook = (bookId) => {
    const link = `${window.location.origin}/download.html?bookId=${bookId}`;
    if (navigator.share) navigator.share({ title: 'Book Sphere', url: link });
    else navigator.clipboard.writeText(link).then(() => alert('Link copied!'));
};

// --- PAGINATION LOGIC (1 ... 8 9 ... 30) ---
function displayBooksWithPagination() {
    const totalPages = Math.ceil(currentFilteredBooks.length / booksPerPage);
    const start = (currentPage - 1) * booksPerPage;
    const end = start + booksPerPage;
    displayBooks(currentFilteredBooks.slice(start, end), 'featured-books');
    updatePaginationButtons(totalPages);
}

function updatePaginationButtons(totalPages) {
    const container = document.getElementById('page-numbers');
    if(!container) return;
    container.innerHTML = '';
    
    const addBtn = (i) => {
        const btn = document.createElement('button');
        btn.textContent = i;
        if (i === currentPage) btn.className = 'active';
        btn.onclick = () => { currentPage = i; displayBooksWithPagination(); };
        container.appendChild(btn);
    };

    const addEllipsis = () => {
        const span = document.createElement('span');
        span.textContent = '...';
        span.style.padding = '0 5px';
        container.appendChild(span);
    };

    if (totalPages === 0) return;

    addBtn(1);

    let startWindow = currentPage;
    let endWindow = currentPage + 1;

    if (endWindow > totalPages) {
        endWindow = totalPages;
        startWindow = totalPages - 1;
    }
    if (startWindow < 1) startWindow = 1;

    if (startWindow > 2) addEllipsis();

    for (let i = startWindow; i <= endWindow; i++) {
        if (i > 1 && i < totalPages) addBtn(i);
    }

    if (endWindow < totalPages - 1) addEllipsis();

    if (totalPages > 1) addBtn(totalPages);
    
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    
    if (prevBtn) {
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => { if(currentPage > 1) { currentPage--; displayBooksWithPagination(); }};
    }
    if (nextBtn) {
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.onclick = () => { if(currentPage < totalPages) { currentPage++; displayBooksWithPagination(); }};
    }
}

// Categories Logic
function setupCategoriesScroll() {
    const categories = document.getElementById('categories');
    if(categories) {
        const clone = categories.innerHTML;
        categories.innerHTML += clone; 
    }
}

function setupCategories() {
    const wrapper = document.querySelector('.categories-wrapper');
    if (wrapper) {
        wrapper.addEventListener('click', (e) => {
            const catBtn = e.target.closest('.category');
            if (catBtn) {
                document.querySelectorAll('.category').forEach(c => c.classList.remove('active'));
                catBtn.classList.add('active');
                
                const categoryId = catBtn.id;
                if (categoryId === 'All-Books') {
                    currentFilteredBooks = allBooks;
                } else {
                    currentFilteredBooks = allBooks.filter(b => b.categories && b.categories.includes(categoryId));
                }
                currentPage = 1;
                displayBooksWithPagination();
            }
        });
    }
}

// Search Logic
function setupSearch() {
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-button');
    const msg = document.getElementById('search-message');
    
    const performSearch = () => {
        const term = input.value.toLowerCase();
        currentFilteredBooks = allBooks.filter(b => 
            b.title.toLowerCase().includes(term) || b.author.toLowerCase().includes(term)
        );
        currentPage = 1;
        displayBooksWithPagination();
        msg.textContent = currentFilteredBooks.length === 0 ? 'No books found.' : `Found ${currentFilteredBooks.length} books.`;
    };
    
    btn?.addEventListener('click', performSearch);
    input?.addEventListener('keydown', e => { if(e.key === 'Enter') performSearch(); });
}

// Slider Logic
function displayFeaturedBooksInSlider() {
    const featured = allBooks.filter(b => b.featured);
    const slider = document.getElementById('book-slider');
    if (!slider || featured.length === 0) return;
    
    slider.innerHTML = '';
    featured.forEach(book => {
        const slide = document.createElement('div');
        slide.className = 'slide';
        slide.innerHTML = `<img src="${book.cover}" onclick="window.location.href='download.html?bookId=${book.id}'">`;
        slider.appendChild(slide);
    });
    
    slider.appendChild(slider.firstElementChild.cloneNode(true));
    slider.insertBefore(slider.lastElementChild.cloneNode(true), slider.firstElementChild);
    
    autoScrollSlider();
}

function autoScrollSlider() {
    const slider = document.querySelector('.slider');
    const slides = document.querySelectorAll('.slide');
    if(!slider || slides.length === 0) return;
    
    let index = 1;
    const width = slides[0].offsetWidth + 20; 
    slider.style.transform = `translateX(${-width}px)`;
    
    setInterval(() => {
        index++;
        slider.style.transition = 'transform 0.5s ease-in-out';
        slider.style.transform = `translateX(${-index * width}px)`;
        
        if (index === slides.length - 1) {
            setTimeout(() => {
                slider.style.transition = 'none';
                index = 1;
                slider.style.transform = `translateX(${-width}px)`;
            }, 500);
        }
    }, 3000);
}

// Helpers
function setupMenuToggle() {
    const toggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('nav-links');
    toggle?.addEventListener('click', () => nav.classList.toggle('active'));
}

function setupThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    const body = document.body;
    if (localStorage.getItem('theme') === 'dark-theme') {
        body.classList.add('dark-theme');
        if(btn) btn.textContent = '☀️';
    }
    btn?.addEventListener('click', () => {
        body.classList.toggle('dark-theme');
        const isDark = body.classList.contains('dark-theme');
        localStorage.setItem('theme', isDark ? 'dark-theme' : 'light-theme');
        btn.textContent = isDark ? '☀️' : '🌙';
    });
}

function setupScrollButtons() {
    const topBtn = document.getElementById('back-to-top');
    const botBtn = document.getElementById('back-to-bottom');
    window.addEventListener('scroll', () => {
        if(topBtn) topBtn.style.display = window.scrollY > 300 ? 'block' : 'none';
        if(botBtn) botBtn.style.display = (window.innerHeight + window.scrollY) >= document.body.offsetHeight - 100 ? 'none' : 'block';
    });
    topBtn?.addEventListener('click', () => window.scrollTo({top: 0, behavior: 'smooth'}));
    botBtn?.addEventListener('click', () => window.scrollTo({top: document.body.scrollHeight, behavior: 'smooth'}));
}

function setupContactForm() {
    document.getElementById('contact-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const msg = document.getElementById('message').value;
        window.location.href = `mailto:books.era786@gmail.com?subject=Contact&body=${encodeURIComponent(msg)}%0AFrom:%20${name}`;
    });
}