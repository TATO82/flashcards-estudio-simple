(function() {
    // ---------- Almacenamiento ----------
    const STORAGE_KEY = 'flashcards_data';

    function loadCards() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        try {
            return JSON.parse(raw);
        } catch (e) {
            return [];
        }
    }

    function saveCards(cards) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    }

    // ---------- Estado de la app ----------
    let cards = loadCards();
    let currentCard = null;
    let isFlipped = false;
    let prohibitedId = null;

    // ---------- Elementos DOM ----------
    const studyArea = document.getElementById('studyArea');
    const flashcard = document.getElementById('flashcard');
    const cardTitle = document.getElementById('cardTitle');
    const cardImage = document.getElementById('cardImage');
    const cardQuestion = document.getElementById('cardQuestion');
    const cardAnswer = document.getElementById('cardAnswer');
    const btnVoltear = document.getElementById('btnVoltear');
    const btnBien = document.getElementById('btnBien');
    const btnMal = document.getElementById('btnMal');
    const btnSaltear = document.getElementById('btnSaltear');
    const noCardsMessage = document.getElementById('noCardsMessage');
    const actionButtons = document.getElementById('actionButtons');

    const toggleAdminBtn = document.getElementById('toggleAdmin');
    const adminPanel = document.getElementById('adminPanel');
    const cardList = document.getElementById('cardList');
    const editTitle = document.getElementById('editTitle');
    const editQuestion = document.getElementById('editQuestion');
    const editImage = document.getElementById('editImage');
    const editAnswer = document.getElementById('editAnswer');
    const editId = document.getElementById('editId');
    const btnSaveCard = document.getElementById('btnSaveCard');
    const btnNewCard = document.getElementById('btnNewCard');
    const btnExport = document.getElementById('btnExport');
    const btnImport = document.getElementById('btnImport');
    const importFile = document.getElementById('importFile');

    // ---------- Utilidades ----------
    function resetFlipState() {
        isFlipped = false;
        cardAnswer.classList.add('hidden');
        btnBien.classList.add('hidden');
        btnMal.classList.add('hidden');
        btnVoltear.classList.remove('hidden');
        btnSaltear.classList.remove('hidden');
    }

    function mostrarTarjeta(card) {
        if (!card) {
            cardTitle.textContent = '';
            cardQuestion.textContent = '';
            cardImage.classList.add('hidden');
            cardImage.src = '';
            cardAnswer.classList.add('hidden');
            noCardsMessage.classList.remove('hidden');
            actionButtons.classList.add('hidden');
            currentCard = null;
            return;
        }

        noCardsMessage.classList.add('hidden');
        actionButtons.classList.remove('hidden');
        currentCard = card;
        cardTitle.textContent = card.title || 'Sin título';
        cardQuestion.textContent = card.question || '';

        if (card.image && card.image.trim() !== '') {
            cardImage.src = card.image;
            cardImage.classList.remove('hidden');
        } else {
            cardImage.classList.add('hidden');
            cardImage.src = '';
        }

        resetFlipState();
    }

    function selectNextCard() {
        if (cards.length === 0) {
            mostrarTarjeta(null);
            return;
        }

        let elegibles = cards.filter(c => c.id !== prohibitedId);
        if (elegibles.length === 0) {
            elegibles = [...cards];
            prohibitedId = null;
        }

        const weights = elegibles.map(c => (c.frecuencia || 0) + 1);
        const totalWeight = weights.reduce((sum, w) => sum + w, 0);

        let random = Math.random() * totalWeight;
        let selected = null;
        for (let i = 0; i < elegibles.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                selected = elegibles[i];
                break;
            }
        }

        if (!selected) selected = elegibles[elegibles.length - 1];

        prohibitedId = null;
        mostrarTarjeta(selected);
    }

    function updateFrequency(delta) {
        if (!currentCard) return;
        const card = cards.find(c => c.id === currentCard.id);
        if (card) {
            let newFreq = (card.frecuencia || 0) + delta;
            if (newFreq < 0) newFreq = 0;
            card.frecuencia = newFreq;
            saveCards(cards);
        }
    }

    // ---------- Acciones de botones ----------
    btnVoltear.addEventListener('click', () => {
        if (!currentCard) return;
        isFlipped = true;
        cardAnswer.textContent = currentCard.answer || 'Sin respuesta';
        cardAnswer.classList.remove('hidden');
        btnVoltear.classList.add('hidden');
        btnBien.classList.remove('hidden');
        btnMal.classList.remove('hidden');
        btnSaltear.classList.remove('hidden');
    });

    btnBien.addEventListener('click', () => {
        if (!currentCard || !isFlipped) return;
        updateFrequency(-1);
        selectNextCard();
    });

    btnMal.addEventListener('click', () => {
        if (!currentCard || !isFlipped) return;
        updateFrequency(+1);
        prohibitedId = currentCard.id;
        selectNextCard();
    });

    btnSaltear.addEventListener('click', () => {
        if (!currentCard) return;
        selectNextCard();
    });

    // ---------- Administración ----------
    function renderCardList() {
        cardList.innerHTML = '';
        cards.forEach(card => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span style="flex:1; cursor:pointer;" title="Clic para editar">${card.title || 'Sin título'} - ${card.question?.substring(0, 30) || ''}</span>
                <div class="admin-actions">
                    <button class="small-btn edit-btn" data-id="${card.id}">✏️</button>
                    <button class="small-btn delete-btn" data-id="${card.id}">🗑️</button>
                </div>
            `;
            cardList.appendChild(li);
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                const card = cards.find(c => c.id == id);
                if (card) loadCardToForm(card);
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                if (confirm('¿Eliminar esta tarjeta?')) {
                    cards = cards.filter(c => c.id != id);
                    saveCards(cards);
                    renderCardList();
                    if (currentCard && currentCard.id == id) {
                        selectNextCard();
                    }
                }
            });
        });

        document.querySelectorAll('.admin-list li span').forEach(span => {
            span.addEventListener('click', (e) => {
                const li = e.target.closest('li');
                const editBtn = li.querySelector('.edit-btn');
                if (editBtn) editBtn.click();
            });
        });
    }

    function loadCardToForm(card) {
        editId.value = card.id;
        editTitle.value = card.title || '';
        editQuestion.value = card.question || '';
        editImage.value = card.image || '';
        editAnswer.value = card.answer || '';
    }

    function clearForm() {
        editId.value = '';
        editTitle.value = '';
        editQuestion.value = '';
        editImage.value = '';
        editAnswer.value = '';
    }

    btnNewCard.addEventListener('click', () => {
        clearForm();
    });

    btnSaveCard.addEventListener('click', () => {
        const title = editTitle.value.trim();
        const question = editQuestion.value.trim();
        if (!question) {
            alert('La pregunta es obligatoria.');
            return;
        }
        const image = editImage.value.trim();
        const answer = editAnswer.value.trim();

        const id = editId.value;
        if (id) {
            const card = cards.find(c => c.id == id);
            if (card) {
                card.title = title;
                card.question = question;
                card.image = image;
                card.answer = answer;
            }
        } else {
            const newCard = {
                id: Date.now(),
                title,
                question,
                image,
                answer,
                frecuencia: 0
            };
            cards.push(newCard);
        }
        saveCards(cards);
        renderCardList();
        clearForm();
        if (!currentCard) selectNextCard();
    });

    btnExport.addEventListener('click', () => {
        const dataStr = JSON.stringify(cards, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'flashcards.json';
        a.click();
        URL.revokeObjectURL(url);
    });

    btnImport.addEventListener('click', () => {
        importFile.click();
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (!Array.isArray(imported)) throw new Error('No es un arreglo');
                imported.forEach(c => {
                    if (!c.id || !c.question) throw new Error('Formato inválido');
                });
                if (confirm('¿Deseas reemplazar todas las tarjetas actuales? (Cancelar = fusionar)')) {
                    cards = imported;
                } else {
                    const idsExistentes = new Set(cards.map(c => c.id));
                    imported.forEach(c => {
                        if (!idsExistentes.has(c.id)) {
                            cards.push(c);
                        }
                    });
                }
                saveCards(cards);
                renderCardList();
                selectNextCard();
            } catch (error) {
                alert('Error al importar: ' + error.message);
            }
        };
        reader.readAsText(file);
        importFile.value = '';
    });

    toggleAdminBtn.addEventListener('click', () => {
        adminPanel.classList.toggle('hidden');
        if (!adminPanel.classList.contains('hidden')) {
            renderCardList();
        }
    });

    // ---------- Inicialización ----------
    function init() {
        if (cards.length > 0) {
            selectNextCard();
        } else {
            mostrarTarjeta(null);
        }
        renderCardList();
    }

    init();
})();