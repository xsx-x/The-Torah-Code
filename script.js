let searchResults =[];
let currentResultIndex = 0;
let currentDisplayStart = 0;
let currentDisplayEnd = 0;
let currentFontSize = 20;
let wordElementsMap = {}; 

function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = "none";
    }
};

window.addEventListener('keydown', function(event) {
    if (event.key === "Escape") {
        document.querySelectorAll('.modal').forEach(m => m.style.display = "none");
    }
});

function zoomIn() { 
    if (currentFontSize < 50) { 
        currentFontSize += 2; 
        document.getElementById('grid-container').style.fontSize = currentFontSize + 'px'; 
    } 
}

function zoomOut() { 
    if (currentFontSize > 10) { 
        currentFontSize -= 2; 
        document.getElementById('grid-container').style.fontSize = currentFontSize + 'px'; 
    } 
}

function renderGrid(text, columns) {
    const container = document.getElementById('grid-container');
    container.innerHTML = ''; 
    container.style.display = 'grid';
    container.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    container.style.direction = 'rtl';
    container.style.gap = '2px';
    
    const textToShow = text.substring(0, 1500);

    for (let i = 0; i < textToShow.length; i++) {
        let letterBox = document.createElement('span');
        letterBox.innerText = textToShow[i];
        letterBox.id = `initial-letter-${i}`;
        letterBox.style.textAlign = 'center';
        letterBox.style.padding = '2px';
        letterBox.style.fontWeight = 'bold';
        letterBox.style.color = '#333';
        container.appendChild(letterBox);
    }
}

window.onload = function() {
    if (typeof torahText !== 'undefined') {
        torahText = torahText.replace(/\s+/g, '');
        renderGrid(torahText, 50);
    } else {
        alert("שגיאה: קובץ הטקסט torah.js לא נטען כראוי.");
    }
};

function startBasicSearch() {
    const word = document.getElementById('input-word').value.trim().replace(/[^א-ת]/g, '');
    const minSkip = parseInt(document.getElementById('min-skip').value);
    const maxSkip = parseInt(document.getElementById('max-skip').value);
    const direction = document.getElementById('search-direction').value;

    if (!word || word.length < 2) {
        alert("אנא הכנס מילה באורך של לפחות 2 אותיות עבריות.");
        return;
    }

    if (maxSkip > 10000) {
        alert("הגבלת מערכת: אנא בחר דילוג מקסימלי שאינו עולה על 10,000.");
        return;
    }

    const searchBtn = document.querySelector('#modal-search-1 .action-btn');
    const originalText = searchBtn.innerText;
    searchBtn.innerText = "סורק את כל התורה... ⏳ (נא להמתין)";
    searchBtn.disabled = true;

    setTimeout(() => {
        searchResults = findELS(torahText, word, minSkip, maxSkip, direction);
        searchBtn.innerText = originalText;
        searchBtn.disabled = false;
        closeModal('modal-search-1');

        if (searchResults.length > 0) {
            currentResultIndex = 0; 
            document.getElementById('btn-search-ai').style.display = 'inline-block';
document.getElementById('btn-search-manual').style.display = 'inline-block';
            document.getElementById('results-nav').style.display = 'block';
            displayResult(currentResultIndex); 
        } else {
            alert("המילה לא נמצאה בטווח הדילוגים והכיוון שצוינו.");
            document.getElementById('results-nav').style.display = 'none';
            document.getElementById('btn-search-ai').style.display = 'none';
            document.getElementById('words-legend').style.display = 'none';
document.getElementById('btn-search-manual').style.display = 'none';
        }
    }, 50); 
}

function findELS(text, word, minSkip, maxSkip, direction = 'both') {
    let results =[];
    let wordLen = word.length;
    for (let skip = minSkip; skip <= maxSkip; skip++) {
        if (direction === 'both' || direction === 'forward') {
            for (let i = 0; i <= text.length - (wordLen - 1) * skip; i++) {
                let match = true;
                for (let j = 0; j < wordLen; j++) { 
                    if (text[i + j * skip] !== word[j]) { match = false; break; } 
                }
                if (match) results.push({ start: i, skip: skip, word: word, direction: 'forward' });
            }
        }
        if (direction === 'both' || direction === 'backward') {
            let reversedWord = word.split('').reverse().join('');
            for (let i = 0; i <= text.length - (wordLen - 1) * skip; i++) {
                let match = true;
                for (let j = 0; j < wordLen; j++) { 
                    if (text[i + j * skip] !== reversedWord[j]) { match = false; break; } 
                }
                if (match) {
                    let realStart = i + (wordLen - 1) * skip;
                    results.push({ start: realStart, skip: -skip, word: word, direction: 'backward' });
                }
            }
        }
    }
    return results;
}

function displayResult(index) {
    const result = searchResults[index];
    const wordLen = result.word.length;
    
    document.getElementById('result-counter').innerText = `תוצאה ${index + 1} מתוך ${searchResults.length} (דילוג: ${result.skip})`;

    const cols = 50; 
    wordElementsMap = {};

    let wordIndices = new Set();
    for (let j = 0; j < wordLen; j++) {
        wordIndices.add(result.start + (j * result.skip));
    }

    let minIdx = Math.min(...Array.from(wordIndices));
    let maxIdx = Math.max(...Array.from(wordIndices));

    let paddingRows = 4;
    if (cols < 50) {
        paddingRows = Math.floor(400 / cols);
    }
    
    let padding = cols * paddingRows; 
    if (padding > 4000) { padding = 4000 - (4000 % cols); }

    currentDisplayStart = Math.max(0, minIdx - padding);
    currentDisplayEnd = Math.min(torahText.length - 1, maxIdx + padding);

    if ((currentDisplayEnd - currentDisplayStart) > 15000) {
        console.warn("המילה פרוסה על שטח טקסט עצום.");
    }

    const container = document.getElementById('grid-container');
    container.innerHTML = '';
    container.style.display = 'grid';
    container.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; 
    
    wordElementsMap[result.word] =[];

    for (let i = currentDisplayStart; i <= currentDisplayEnd; i++) {
        let letterBox = document.createElement('span');
        letterBox.innerText = torahText[i];
        letterBox.id = `letter-box-${i}`; 
        letterBox.style.textAlign = 'center';
        letterBox.style.padding = '2px';
        letterBox.style.transition = 'all 0.2s ease';
        
        if (wordIndices.has(i)) {
            letterBox.style.backgroundColor = '#ffeb3b'; 
            letterBox.style.color = '#d32f2f'; 
            letterBox.style.border = '2px solid #d32f2f'; 
            letterBox.style.borderRadius = '50%'; 
            letterBox.dataset.isAnchor = "true"; 
            wordElementsMap[result.word].push(letterBox);
        } else {
            letterBox.style.color = '#555';
        }
        container.appendChild(letterBox);
    }

    renderWordsLegend([{ word: result.word + " (עוגן)", color: '#ffeb3b', skip: result.skip, cleanWord: result.word }]);
}

function prevResult() { 
    if (currentResultIndex > 0) { 
        currentResultIndex--; 
        displayResult(currentResultIndex); 
    } 
}

function nextResult() { 
    if (currentResultIndex < searchResults.length - 1) { 
        currentResultIndex++; 
        displayResult(currentResultIndex); 
    } 
}

async function startAISearch() {
    const apiKey = document.getElementById('api-key').value.trim();
    const promptText = document.getElementById('ai-prompt').value;
    
    if (searchResults.length === 0) {
        alert("עליך לבצע חיפוש ראשוני קודם.");
        return;
    }
    
    const currentResult = searchResults[currentResultIndex];

    if (!apiKey) { 
        alert("אנא הכנס מפתח API חוקי של Google Gemini."); 
        return; 
    }

    const btn = document.getElementById('btn-fetch-ai');
    btn.innerText = "ג'מיני מנתח... 🧠 (המתן)";
    btn.disabled = true;

    try {
        const modelName = "gemini-2.5-pro"; 
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                system_instruction: { parts:[{ text: "אתה מומחה לצפונות התורה וקשרים סמנטיים. עליך להחזיר אך ורק רשימה של מילים בעברית (ללא רווחים בתוך כל מילה, וללא ניקוד), מופרדות בפסיקים." }] },
                contents: [{ role: "user", parts:[{ text: `מילת העוגן שמצאנו היא: "${currentResult.word}". בקשת המשתמש: ${promptText}` }] }]
            })
        });

        if (!response.ok) throw new Error("שגיאה בהתחברות לג'מיני.");

        const data = await response.json();
        let aiReply = data.candidates[0].content.parts[0].text;
        
        const aiWords = aiReply.split(',').map(w => w.trim().replace(/[^א-ת]/g, '')).filter(w => w.length >= 2); 
        if (aiWords.length === 0) { 
            alert("המודל לא החזיר מילים תקינות."); 
            return; 
        }

        const container = document.getElementById('checkboxes-container');
        container.innerHTML = ''; 
        
        aiWords.forEach(word => {
            let label = document.createElement('label');
            label.style.background = '#e0e0e0';
            label.style.padding = '5px 10px';
            label.style.borderRadius = '15px';
            label.style.cursor = 'pointer';
            label.style.display = 'flex';
            label.style.alignItems = 'center';
            label.style.gap = '5px';
            
            let cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = word;
            cb.checked = true; 
            
            label.appendChild(cb);
            label.appendChild(document.createTextNode(word));
            container.appendChild(label);
        });

        document.getElementById('ai-words-selection').style.display = 'block';
        document.getElementById('btn-run-ai').style.display = 'block';

    } catch (error) { 
        alert(error.message); 
    } finally { 
        btn.innerText = "1. נתח והצע מילים מ-Gemini 🧠"; 
        btn.disabled = false; 
    }
}

function addManualWord() {
    const input = document.getElementById('new-word-input');
    const word = input.value.trim().replace(/[^א-ת]/g, '');
    if (!word || word.length < 2) return;

    const container = document.getElementById('checkboxes-container');
    let label = document.createElement('label');
    label.style.background = '#e0e0e0';
    label.style.padding = '5px 10px';
    label.style.borderRadius = '15px';
    label.style.cursor = 'pointer';
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '5px';
    
    let cb = document.createElement('input'); 
    cb.type = 'checkbox'; 
    cb.value = word; 
    cb.checked = true;
    
    label.appendChild(cb); 
    label.appendChild(document.createTextNode(word));
    container.appendChild(label);
    
    input.value = ''; 
}

function executeSelectedAIWords() {
    const checkboxes = document.querySelectorAll('#checkboxes-container input[type="checkbox"]:checked');
    const selectedWords = Array.from(checkboxes).map(cb => cb.value);
    
    if (selectedWords.length === 0) { 
        alert("אנא השאר לפחות מילה אחת מסומנת."); 
        return; 
    }

    const aiMinSkip = parseInt(document.getElementById('ai-min-skip').value) || 1;
    const aiMaxSkip = parseInt(document.getElementById('ai-max-skip').value) || 50;

    closeModal('modal-search-ai');
    searchAndHighlightAIWords(selectedWords, aiMinSkip, aiMaxSkip);
}

function searchAndHighlightAIWords(words, minSkip, maxSkip) {
    const colors =['#8bc34a', '#03a9f4', '#e91e63', '#9c27b0', '#ff9800', '#00bcd4', '#4caf50', '#ff5722', '#795548', '#607d8b'];
    let colorIndex = 0;
    let legendData = [];
    
    wordElementsMap = {};

    if (searchResults && searchResults[currentResultIndex]) {
        const anchorWord = searchResults[currentResultIndex].word;
        legendData.push({ word: anchorWord + " (עוגן)", color: '#ffeb3b', skip: searchResults[currentResultIndex].skip, cleanWord: anchorWord });
        
        wordElementsMap[anchorWord] = [];
        document.querySelectorAll('[data-is-anchor="true"]').forEach(el => wordElementsMap[anchorWord].push(el));
    }

    const localText = torahText.substring(currentDisplayStart, currentDisplayEnd + 1);
    let cleanWords = words.map(w => w.replace(/[^א-ת]/g, '')).filter(w => w.length >= 2);

    cleanWords.forEach(word => {
        let localResults = findELS(localText, word, minSkip, maxSkip, 'both');

        if (localResults.length > 0) {
            const color = colors[colorIndex % colors.length];
            legendData.push({ word: word, color: color, skip: localResults[0].skip, cleanWord: word });
            colorIndex++;
            
            if (!wordElementsMap[word]) wordElementsMap[word] =[];

            localResults.forEach(res => {
                for (let j = 0; j < word.length; j++) {
                    let globalPos = currentDisplayStart + res.start + (j * res.skip);
                    let box = document.getElementById(`letter-box-${globalPos}`);
                    
                    if (box) {
                        wordElementsMap[word].push(box);
                        
                        if (!box.dataset.isAnchor) {
                            box.style.backgroundColor = color;
                            box.style.color = '#fff';
                            box.style.borderRadius = '20%';
                            box.style.border = `1px solid ${color}`;
                        }
                    }
                }
            });
        }
    });
    
    renderWordsLegend(legendData);
}

function renderWordsLegend(data) {
  const legendContainer = document.getElementById("legend-badges");
  const legendPanel = document.getElementById("words-legend");
if (!legendContainer || !legendPanel) return;


  // ריקון המקרא
  legendContainer.innerHTML = "";

  // הצגת הפאנל
  legendPanel.style.display = "block";

  data.forEach(item => {
    const badge = document.createElement("div");
    let isHighlighted = false;

    // עיצוב בסיסי
    badge.style.background = item.color;
    badge.style.padding = "8px 15px";
    badge.style.margin = "5px";
    badge.style.borderRadius = "10px";
    badge.style.display = "inline-block";
    badge.style.cursor = "pointer";

    // צבע טקסט
    if (item.color && item.color.toLowerCase() === "#ffeb3b") {
      badge.style.color = "#d32f2f";
    } else {
      badge.style.color = "#fff";
    }

    // תוכן טקסט
    let text = item.word;
    if (item.skip && item.skip !== 0) {
      text += ` (דילוג: ${item.skip})`;
    }
    badge.textContent = text;

    // פונקציה לקבלת האותיות מהמפה
    function getElements() {
      const elements = wordElementsMap[item.cleanWord];
      if (!elements) return [];
      return elements;
    }

    // Hover - כניסה
    badge.onmouseover = () => {
      const elements = getElements();
      elements.forEach(el => el.classList.add("highlight-hover"));
    };

    // Hover - יציאה
    badge.onmouseout = () => {
      if (isHighlighted) return;
      const elements = getElements();
      elements.forEach(el => el.classList.remove("highlight-hover"));
    };

    // Click - נעילה / שחרור
    badge.onclick = () => {
      isHighlighted = !isHighlighted;

      const elements = getElements();

      if (isHighlighted) {
        elements.forEach(el => el.classList.add("highlight-hover"));
      } else {
        elements.forEach(el => el.classList.remove("highlight-hover"));
      }
    };

    // הוספה למקרא
    legendContainer.appendChild(badge);
  });
}

// ==========================================
// חיפוש משני ידני (ללא AI)
// ==========================================
function executeManualSearch() {
    const input = document.getElementById('manual-words-input').value;
    
    if (!input.trim()) {
        alert("אנא הכנס לפחות מילה אחת לחיפוש.");
        return;
    }

    // ניקוי הקלט: חיתוך לפי פסיקים, מחיקת כל מה שאינו אותיות עבריות, וסינון מילים קצרות מ-2 אותיות
    const words = input.split(',')
        .map(w => w.trim().replace(/[^א-ת]/g, ''))
        .filter(w => w.length >= 2);

    if (words.length === 0) {
        alert("לא נמצאו מילים תקינות לחיפוש. אנא השתמש באותיות עבריות בלבד.");
        return;
    }

    // לקיחת הדילוגים מהחלון הידני
    const minSkip = parseInt(document.getElementById('manual-min-skip').value) || 1;
    const maxSkip = parseInt(document.getElementById('manual-max-skip').value) || 50;

    // סגירת החלון הקופץ
    closeModal('modal-search-manual');
    
    // קריאה לפונקציית הצביעה הקיימת שעושה את כל הקסם!
    searchAndHighlightAIWords(words, minSkip, maxSkip); 
}