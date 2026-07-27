// State management
let appState = {
    progress: {}, // problemId: { status: 'not-started', notes: '', difficulty: '' }
    searchQuery: '',
    statusFilter: 'all',
    currentProblemId: null
};

// DOM Elements
const els = {
    sidebarNav: document.getElementById('sidebar-nav'),
    contentBody: document.getElementById('content-body'),
    overallPercentage: document.getElementById('overall-percentage'),
    overallProgressFill: document.getElementById('overall-progress-fill'),
    overallStats: document.getElementById('overall-stats'),
    searchInput: document.getElementById('search-input'),
    statusFilter: document.getElementById('status-filter'),
    
    // Notes Drawer
    notesOverlay: document.getElementById('notes-overlay'),
    notesDrawer: document.getElementById('notes-drawer'),
    closeNotes: document.getElementById('close-notes'),
    notesProblemTitle: document.getElementById('notes-problem-title'),
    notesStatusSelect: document.getElementById('notes-status-select'),
    notesTextarea: document.getElementById('notes-textarea'),
    saveNotesBtn: document.getElementById('save-notes-btn'),
    saveStatus: document.getElementById('save-status'),
    difficultyTags: document.querySelectorAll('.tag[data-diff]'),
    
    // Mobile
    mobileOpen: document.getElementById('mobile-open'),
    mobileClose: document.getElementById('mobile-close'),
    sidebar: document.getElementById('sidebar'),
    
    // Data export/import
    exportBtn: document.getElementById('export-btn'),
    importBtn: document.getElementById('import-btn'),
    importFile: document.getElementById('import-file'),
    resetBtn: document.getElementById('reset-btn')
};

// Initialize
function init() {
    loadState();
    renderSidebar();
    renderContent();
    updateOverallProgress();
    setupEventListeners();
}

// Load state from localStorage
function loadState() {
    const saved = localStorage.getItem('dsaTrackerState');
    if (saved) {
        appState.progress = JSON.parse(saved);
    }
}

// Save state to localStorage
function saveState() {
    localStorage.setItem('dsaTrackerState', JSON.stringify(appState.progress));
    updateOverallProgress();
}

// Render Sidebar Navigation
function renderSidebar() {
    els.sidebarNav.innerHTML = '';
    dsaData.forEach(topic => {
        const a = document.createElement('a');
        a.className = 'nav-item';
        a.href = `#${topic.id}`;
        a.textContent = topic.name;
        a.addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById(topic.id)?.scrollIntoView({ behavior: 'smooth' });
            
            // Mobile close
            if (window.innerWidth <= 768) {
                els.sidebar.classList.remove('active');
            }
        });
        els.sidebarNav.appendChild(a);
    });
}

// Check if problem matches search and filter
function matchesFilters(problem) {
    const matchesSearch = problem.name.toLowerCase().includes(appState.searchQuery.toLowerCase());
    
    const pState = appState.progress[problem.id] || { status: 'not-started' };
    const matchesStatus = appState.statusFilter === 'all' || pState.status === appState.statusFilter;
    
    return matchesSearch && matchesStatus;
}

// Recursive function to render nested folders and links
function renderNode(node, ctx) {
    if (node.type === 'link') {
        if (!matchesFilters(node)) return '';
        ctx.tTotal++;
        ctx.hasVisibleProblems = true;
        
        const pState = appState.progress[node.id] || { status: 'not-started', notes: '', difficulty: '' };
        if (pState.status === 'solved') ctx.tSolved++;
        
        const isChecked = pState.status === 'solved' ? 'checked' : '';
        const hasNotesCls = pState.notes ? 'has-notes' : '';
        const diffBadge = pState.difficulty ? `<span class="diff-badge diff-${pState.difficulty}">${pState.difficulty}</span>` : '';
        
        return `
            <li class="problem-item status-${pState.status}" data-id="${node.id}">
                <input type="checkbox" class="status-checkbox" data-id="${node.id}" ${isChecked}>
                <a href="${node.url}" target="_blank" class="problem-link">${node.name}</a>
                <div class="problem-actions">
                    ${diffBadge}
                    <button class="notes-btn ${hasNotesCls}" data-id="${node.id}" title="Notes">📝</button>
                </div>
            </li>
        `;
    } else if (node.type === 'folder') {
        const linksHtml = [];
        const foldersHtml = [];
        
        if (node.children) {
            node.children.forEach(child => {
                if (child.type === 'link') {
                    linksHtml.push(renderNode(child, ctx));
                } else if (child.type === 'folder') {
                    foldersHtml.push(renderNode(child, ctx));
                }
            });
        }
        
        const validLinksHtml = linksHtml.filter(h => h !== '').join('');
        const validFoldersHtml = foldersHtml.filter(h => h !== '').join('');
        
        if (validLinksHtml === '' && validFoldersHtml === '') return '';
        
        let html = `<div class="subtopic-container">`;
        html += `
            <div class="subtopic-header">
                <h3>${node.name}</h3>
                <span class="subtopic-icon">▼</span>
            </div>
        `;
        
        // Wrap everything inside a body container to allow proper toggling
        html += `<div class="subtopic-body">`;
        
        if (validLinksHtml !== '') {
            html += `<ul class="problem-list">${validLinksHtml}</ul>`;
        }
        if (validFoldersHtml !== '') {
            html += `<div class="nested-folders" style="padding: 10px 10px 10px 20px;">${validFoldersHtml}</div>`;
        }
        
        html += `</div></div>`;
        return html;
    }
    return '';
}

// Render Main Content
function renderContent() {
    els.contentBody.innerHTML = '';
    
    dsaData.forEach(topic => {
        let ctx = { tTotal: 0, tSolved: 0, hasVisibleProblems: false };
        
        const topicContainer = document.createElement('div');
        topicContainer.className = 'topic-container';
        topicContainer.id = topic.id;
        
        const topicHeader = document.createElement('h2');
        topicHeader.className = 'topic-title';
        
        let directLinksHtml = [];
        let foldersHtml = [];
        
        if (topic.children) {
            topic.children.forEach(child => {
                if (child.type === 'link') {
                    directLinksHtml.push(renderNode(child, ctx));
                } else if (child.type === 'folder') {
                    foldersHtml.push(renderNode(child, ctx));
                }
            });
        }
        
        const validDirectLinksHtml = directLinksHtml.filter(h => h !== '').join('');
        const validFoldersHtml = foldersHtml.filter(h => h !== '').join('');
        
        let contentHtml = '';
        if (validDirectLinksHtml !== '') {
            contentHtml += `
                <div class="subtopic-container">
                    <div class="subtopic-body">
                        <ul class="problem-list">
                            ${validDirectLinksHtml}
                        </ul>
                    </div>
                </div>
            `;
        }
        if (validFoldersHtml !== '') {
            contentHtml += validFoldersHtml;
        }
        
        if (ctx.hasVisibleProblems) {
            topicHeader.innerHTML = `
                ${topic.name}
                <span class="topic-stats">${ctx.tSolved} / ${ctx.tTotal}</span>
            `;
            topicContainer.appendChild(topicHeader);
            topicContainer.insertAdjacentHTML('beforeend', contentHtml);
            els.contentBody.appendChild(topicContainer);
        }
    });
    
    // Attach event listeners for dynamically created elements
    attachContentEventListeners();
    setupScrollSpy();
}

function setupScrollSpy() {
    let ticking = false;
    
    els.contentBody.onscroll = () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                let currentId = '';
                const containers = document.querySelectorAll('.topic-container');
                const parentRect = els.contentBody.getBoundingClientRect();
                
                for (const container of containers) {
                    const rect = container.getBoundingClientRect();
                    // Offset 150px from the top of the contentBody
                    if (rect.top <= parentRect.top + 150) { 
                        currentId = container.id;
                    } else {
                        // Since containers are in order, the first one below the offset means
                        // the previous container is the current one.
                        break;
                    }
                }
                
                if (!currentId && containers.length > 0) {
                    currentId = containers[0].id;
                }
                
                if (currentId) {
                    const activeLink = document.querySelector(`.nav-item.active`);
                    if (!activeLink || activeLink.getAttribute('href') !== `#${currentId}`) {
                        document.querySelectorAll('.nav-item').forEach(link => {
                            link.classList.remove('active');
                        });
                        const newActiveLink = document.querySelector(`.nav-item[href="#${currentId}"]`);
                        if (newActiveLink) {
                            newActiveLink.classList.add('active');
                            // Only scroll the sidebar if it's not mobile or if it's desktop
                            newActiveLink.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                    }
                }
                
                ticking = false;
            });
            ticking = true;
        }
    };
    
    // Trigger once to set initial state
    setTimeout(() => {
        els.contentBody.dispatchEvent(new Event('scroll'));
    }, 100);
}

function attachContentEventListeners() {
    // Subtopic collapse toggle
    document.querySelectorAll('.subtopic-header').forEach(header => {
        header.addEventListener('click', (e) => {
            const container = e.currentTarget.closest('.subtopic-container');
            container.classList.toggle('collapsed');
        });
    });

    // Checkbox toggle
    document.querySelectorAll('.status-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const id = e.target.dataset.id;
            const item = e.target.closest('.problem-item');
            
            if (!appState.progress[id]) {
                appState.progress[id] = { status: 'not-started', notes: '', difficulty: '' };
            }
            
            appState.progress[id].status = e.target.checked ? 'solved' : 'not-started';
            
            // Update UI classes
            item.className = `problem-item status-${appState.progress[id].status}`;
            
            saveState();
            updateTopicStats();
        });
    });
    
    // Notes button
    document.querySelectorAll('.notes-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            openNotes(id);
        });
    });
}

function updateTopicStats() {
    dsaData.forEach(topic => {
        let tTotal = 0;
        let tSolved = 0;
        
        function countTopicProgress(node) {
            if (node.type === 'link') {
                tTotal++;
                if (appState.progress[node.id]?.status === 'solved') tSolved++;
            }
            if (node.children) {
                node.children.forEach(countTopicProgress);
            }
        }
        
        if (topic.children) {
            topic.children.forEach(countTopicProgress);
        }
        
        const topicContainer = document.getElementById(topic.id);
        if (topicContainer) {
            const statsEl = topicContainer.querySelector('.topic-stats');
            if (statsEl) {
                statsEl.textContent = `${tSolved} / ${tTotal}`;
            }
        }
    });
}

function updateOverallProgress() {
    let total = 0;
    let solved = 0;
    
    function countProgress(node) {
        if (node.type === 'link') {
            total++;
            if (appState.progress[node.id]?.status === 'solved') solved++;
        }
        if (node.children) {
            node.children.forEach(countProgress);
        }
    }
    
    dsaData.forEach(topic => {
        if (topic.children) {
            topic.children.forEach(countProgress);
        }
    });
    
    const percentage = total === 0 ? 0 : Math.round((solved / total) * 100);
    
    els.overallPercentage.textContent = `${percentage}%`;
    els.overallProgressFill.style.width = `${percentage}%`;
    els.overallStats.textContent = `${solved} / ${total} Solved`;
}

// Notes Logic
function findProblemData(id) {
    let result = null;
    function search(node) {
        if (result) return;
        if (node.type === 'link' && node.id === id) {
            result = node;
            return;
        }
        if (node.children) {
            node.children.forEach(search);
        }
    }
    dsaData.forEach(search);
    return result;
}

function openNotes(id) {
    appState.currentProblemId = id;
    const problem = findProblemData(id);
    const pState = appState.progress[id] || { status: 'not-started', notes: '', difficulty: '' };
    
    els.notesProblemTitle.textContent = problem.name;
    els.notesStatusSelect.value = pState.status;
    els.notesTextarea.value = pState.notes || '';
    
    els.difficultyTags.forEach(tag => {
        if (tag.dataset.diff === pState.difficulty) {
            tag.classList.add('active');
        } else {
            tag.classList.remove('active');
        }
    });
    
    els.notesOverlay.classList.add('active');
    els.notesDrawer.classList.add('active');
}

function closeNotesDrawer() {
    els.notesOverlay.classList.remove('active');
    els.notesDrawer.classList.remove('active');
    appState.currentProblemId = null;
    
    // Re-render to update notes icon state
    renderContent();
}

function saveNotes() {
    if (!appState.currentProblemId) return;
    const id = appState.currentProblemId;
    
    if (!appState.progress[id]) {
        appState.progress[id] = { status: 'not-started', notes: '', difficulty: '' };
    }
    
    appState.progress[id].status = els.notesStatusSelect.value;
    appState.progress[id].notes = els.notesTextarea.value.trim();
    
    // find active diff
    const activeDiff = Array.from(els.difficultyTags).find(t => t.classList.contains('active'));
    appState.progress[id].difficulty = activeDiff ? activeDiff.dataset.diff : '';
    
    saveState();
    
    // Show saved status
    els.saveStatus.classList.add('visible');
    setTimeout(() => {
        els.saveStatus.classList.remove('visible');
    }, 2000);
}

// Event Listeners
function setupEventListeners() {
    // Search & Filter
    els.searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value;
        renderContent();
    });
    
    els.statusFilter.addEventListener('change', (e) => {
        appState.statusFilter = e.target.value;
        renderContent();
    });
    
    // Notes
    els.closeNotes.addEventListener('click', closeNotesDrawer);
    els.notesOverlay.addEventListener('click', closeNotesDrawer);
    els.saveNotesBtn.addEventListener('click', () => {
        saveNotes();
        closeNotesDrawer();
    });
    
    // Auto-save notes on input
    let saveTimeout;
    els.notesTextarea.addEventListener('input', () => {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(saveNotes, 1000);
    });
    els.notesStatusSelect.addEventListener('change', saveNotes);
    
    els.difficultyTags.forEach(tag => {
        tag.addEventListener('click', (e) => {
            els.difficultyTags.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            saveNotes();
        });
    });
    
    // Mobile Sidebar
    els.mobileOpen.addEventListener('click', () => els.sidebar.classList.add('active'));
    els.mobileClose.addEventListener('click', () => els.sidebar.classList.remove('active'));
    
    // Data Management
    els.exportBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState.progress, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "dsa_tracker_progress.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    });
    
    els.importBtn.addEventListener('click', () => els.importFile.click());
    
    els.importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const importedState = JSON.parse(event.target.result);
                if (confirm('Are you sure you want to import this progress? It will overwrite your current progress.')) {
                    appState.progress = importedState;
                    saveState();
                    renderContent();
                    updateOverallProgress();
                    alert('Progress imported successfully!');
                }
            } catch (err) {
                alert('Invalid JSON file.');
            }
        };
        reader.readAsText(file);
    });
    
    els.resetBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to RESET ALL progress? This cannot be undone unless you have a backup.')) {
            appState.progress = {};
            saveState();
            renderContent();
            updateOverallProgress();
        }
    });
}

// Start
init();
