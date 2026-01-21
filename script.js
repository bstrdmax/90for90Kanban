// --- State Management ---
const DEFAULT_DATA = [
    {
        id: "col-todo",
        title: "To Do",
        cards: [
            { id: "c1", title: "Project Planning", desc: "Define scope and timeline." },
            { id: "c2", title: "Gather Assets", desc: "Logos, fonts, and images." }
        ]
    },
    {
        id: "col-progress",
        title: "In Progress",
        cards: [
            { id: "c3", title: "Develop Frontend", desc: "Build the main user interface." }
        ]
    },
    {
        id: "col-done",
        title: "Done",
        cards: []
    }
];

// Load data from LocalStorage or use default
let boardData = JSON.parse(localStorage.getItem('kanbanData')) || DEFAULT_DATA;

// --- DOM Elements ---
const boardEl = document.getElementById('board');

// --- Initialization ---
function init() {
    renderBoard();
}

function saveData() {
    localStorage.setItem('kanbanData', JSON.stringify(boardData));
}

// --- Rendering ---
function renderBoard() {
    // Keep the "Add List" button, remove columns before it
    const addBtn = boardEl.querySelector('.btn-add-column');
    boardEl.innerHTML = '';
    
    // Create columns
    boardData.forEach(column => {
        const colDiv = document.createElement('div');
        colDiv.className = 'column';
        colDiv.setAttribute('data-id', column.id);
        
        colDiv.innerHTML = `
            <div class="column-header">
                <span>${column.title}</span>
                <span class="column-count">${column.cards.length}</span>
            </div>
            <div class="card-list" id="${column.id}">
                <!-- Cards go here -->
            </div>
            <button class="btn-add-card" onclick="openAddCardModal('${column.id}')">
                + Add a card
            </button>
        `;

        // Inject cards
        const listEl = colDiv.querySelector('.card-list');
        column.cards.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'card';
            cardEl.setAttribute('data-id', card.id);
            cardEl.onclick = () => openEditCardModal(card.id, column.id);
            
            cardEl.innerHTML = `
                <div class="card-title">${card.title}</div>
                ${card.desc ? `<div class="card-desc">${card.desc}</div>` : ''}
            `;
            listEl.appendChild(cardEl);
        });

        // Initialize Sortable for cards (vertical drag)
        new Sortable(listEl, {
            group: 'shared-kanban', // Allows dragging between lists
            animation: 150,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',
            delay: 100, // Debounce for touch
            delayOnTouchOnly: true,
            onEnd: handleCardDrop
        });

        boardEl.appendChild(colDiv);
    });

    // Re-add the "Add List" button at the end
    if (addBtn) boardEl.appendChild(addBtn);
    else {
        // Fallback if button didn't exist initially
        const btn = document.createElement('button');
        btn.className = 'btn-add-column';
        btn.innerText = '+ Add Another List';
        btn.onclick = openColumnModal;
        boardEl.appendChild(btn);
    }

    // Initialize Sortable for columns (horizontal drag)
    new Sortable(boardEl, {
        animation: 150,
        handle: '.column-header', // Only drag by header
        draggable: '.column', // Don't drag the "Add List" button
        onEnd: handleColumnDrop
    });
}

// --- Drag & Drop Handlers ---

function handleCardDrop(evt) {
    const fromListId = evt.from.id;
    const toListId = evt.to.id;
    const oldIndex = evt.oldIndex;
    const newIndex = evt.newIndex;
    
    // Find columns
    const fromCol = boardData.find(c => c.id === fromListId);
    const toCol = boardData.find(c => c.id === toListId);
    
    // Move card in data
    const [movedCard] = fromCol.cards.splice(oldIndex, 1);
    toCol.cards.splice(newIndex, 0, movedCard);
    
    saveData();
    renderBoard(); // Re-render to update counts
}

function handleColumnDrop(evt) {
    const oldIndex = evt.oldIndex;
    const newIndex = evt.newIndex;
    
    // Move column in data
    const [movedCol] = boardData.splice(oldIndex, 1);
    boardData.splice(newIndex, 0, movedCol);
    
    saveData();
    // No need to render, DOM is already updated by Sortable
}

// --- Modals & CRUD ---

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// CARD LOGIC

function openAddCardModal(columnId) {
    document.getElementById('card-id').value = ''; // Empty ID = New
    document.getElementById('column-id').value = columnId;
    document.getElementById('card-title').value = '';
    document.getElementById('card-desc').value = '';
    document.getElementById('card-modal-title').innerText = 'Add Card';
    document.getElementById('btn-delete-card').style.display = 'none'; // Hide delete
    
    document.getElementById('card-modal').classList.add('active');
    setTimeout(() => document.getElementById('card-title').focus(), 50);
}

function openEditCardModal(cardId, columnId) {
    const col = boardData.find(c => c.id === columnId);
    const card = col.cards.find(c => c.id === cardId);
    
    document.getElementById('card-id').value = cardId;
    document.getElementById('column-id').value = columnId;
    document.getElementById('card-title').value = card.title;
    document.getElementById('card-desc').value = card.desc;
    document.getElementById('card-modal-title').innerText = 'Edit Card';
    document.getElementById('btn-delete-card').style.display = 'block'; // Show delete
    
    document.getElementById('card-modal').classList.add('active');
}

function saveCard() {
    const id = document.getElementById('card-id').value;
    const colId = document.getElementById('column-id').value;
    const title = document.getElementById('card-title').value;
    const desc = document.getElementById('card-desc').value;
    
    if (!title.trim()) return alert("Title is required!");
    
    const col = boardData.find(c => c.id === colId);
    
    if (id) {
        // Edit existing
        const card = col.cards.find(c => c.id === id);
        card.title = title;
        card.desc = desc;
    } else {
        // Create new
        const newCard = {
            id: 'card-' + Date.now(),
            title: title,
            desc: desc
        };
        col.cards.push(newCard);
    }
    
    saveData();
    renderBoard();
    closeModal('card-modal');
}

function deleteCard() {
    if (!confirm("Are you sure you want to delete this card?")) return;
    
    const id = document.getElementById('card-id').value;
    const colId = document.getElementById('column-id').value;
    
    const col = boardData.find(c => c.id === colId);
    col.cards = col.cards.filter(c => c.id !== id);
    
    saveData();
    renderBoard();
    closeModal('card-modal');
}

// COLUMN LOGIC

function openColumnModal() {
    document.getElementById('column-title-input').value = '';
    document.getElementById('column-modal').classList.add('active');
    setTimeout(() => document.getElementById('column-title-input').focus(), 50);
}

function createColumn() {
    const title = document.getElementById('column-title-input').value;
    if (!title.trim()) return alert("Column title is required!");
    
    const newCol = {
        id: 'col-' + Date.now(),
        title: title,
        cards: []
    };
    
    boardData.push(newCol);
    saveData();
    renderBoard();
    closeModal('column-modal');
}

// Start App
init();
