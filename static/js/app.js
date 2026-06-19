// State Management
let state = {
    feedTitle: "BigQuery Release Notes",
    feedUpdated: "",
    allEntries: [],      // Raw entries from API
    parsedUpdates: [],   // Individual parsed updates split by category
    filteredUpdates: [], // Current updates matching search and category filters
    activeCategory: "all",
    searchQuery: "",
    theme: "dark"
};

// DOM Elements
const DOM = {
    feedTitle: document.getElementById("feedTitle"),
    feedUpdated: document.getElementById("feedUpdated"),
    notesList: document.getElementById("notesList"),
    skeletonLoader: document.getElementById("skeletonLoader"),
    noResultsCard: document.getElementById("noResultsCard"),
    searchInput: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    categoryFilters: document.getElementById("categoryFilters"),
    themeSwitch: document.getElementById("themeSwitch"),
    refreshBtn: document.getElementById("refreshBtn"),
    resetSearchBtn: document.getElementById("resetSearchBtn"),
    
    // Stats elements
    statFeatures: document.getElementById("stat-features"),
    statAnnouncements: document.getElementById("stat-announcements"),
    statChanges: document.getElementById("stat-changes"),
    statTotal: document.getElementById("stat-total"),
    
    // Category counts in filters
    countAll: document.getElementById("count-all"),
    countFeature: document.getElementById("count-feature"),
    countAnnouncement: document.getElementById("count-announcement"),
    countChanged: document.getElementById("count-changed"),
    countDeprecated: document.getElementById("count-deprecated"),
    
    // Active filters
    activeFiltersRow: document.getElementById("activeFiltersRow"),
    activeTagsContainer: document.getElementById("activeTagsContainer"),
    clearAllFiltersBtn: document.getElementById("clearAllFiltersBtn")
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Dark/Light Theme
function initTheme() {
    const savedTheme = localStorage.getItem("theme") || "dark";
    state.theme = savedTheme;
    
    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        DOM.themeSwitch.checked = false;
    } else {
        document.body.classList.remove("light-theme");
        DOM.themeSwitch.checked = true;
    }
}

function setupEventListeners() {
    // Theme Switch
    DOM.themeSwitch.addEventListener("change", (e) => {
        if (e.target.checked) {
            document.body.classList.remove("light-theme");
            state.theme = "dark";
            localStorage.setItem("theme", "dark");
        } else {
            document.body.classList.add("light-theme");
            state.theme = "light";
            localStorage.setItem("theme", "light");
        }
    });

    // Search Input
    DOM.searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        
        if (state.searchQuery.length > 0) {
            DOM.clearSearch.style.display = "block";
        } else {
            DOM.clearSearch.style.display = "none";
        }
        
        filterAndRender();
    });

    // Clear Search Button
    DOM.clearSearch.addEventListener("click", () => {
        DOM.searchInput.value = "";
        state.searchQuery = "";
        DOM.clearSearch.style.display = "none";
        filterAndRender();
        DOM.searchInput.focus();
    });

    // Category Filter Pills
    DOM.categoryFilters.querySelectorAll(".filter-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            // Update Active Class
            DOM.categoryFilters.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            
            state.activeCategory = pill.getAttribute("data-type");
            filterAndRender();
        });
    });

    // Refresh Button
    DOM.refreshBtn.addEventListener("click", () => {
        const icon = DOM.refreshBtn.querySelector("i");
        icon.classList.add("spin");
        DOM.refreshBtn.disabled = true;
        
        fetchReleaseNotes(true).finally(() => {
            icon.classList.remove("spin");
            DOM.refreshBtn.disabled = false;
        });
    });

    // Reset Search Button in Empty State
    DOM.resetSearchBtn.addEventListener("click", resetAllFilters);
    
    // Clear All Filters Button in Active Row
    DOM.clearAllFiltersBtn.addEventListener("click", resetAllFilters);
}

// Reset all filtering mechanisms
function resetAllFilters() {
    DOM.searchInput.value = "";
    state.searchQuery = "";
    DOM.clearSearch.style.display = "none";
    
    // Reset active category to all
    state.activeCategory = "all";
    DOM.categoryFilters.querySelectorAll(".filter-pill").forEach(p => {
        if (p.getAttribute("data-type") === "all") {
            p.classList.add("active");
        } else {
            p.classList.remove("active");
        }
    });
    
    filterAndRender();
}

// Fetch Release Notes from API
async function fetchReleaseNotes(force = false) {
    showLoading(true);
    
    try {
        const url = force ? `/api/release-notes?t=${Date.now()}` : '/api/release-notes';
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch release notes");
        
        const data = await response.json();
        
        if (data.success) {
            state.feedTitle = data.title;
            state.feedUpdated = formatDateString(data.updated);
            state.allEntries = data.entries;
            
            // Parse XML entries into granular updates
            parseAllUpdates();
            filterAndRender();
        } else {
            showErrorState(data.error || "Failed to load release notes");
        }
    } catch (err) {
        showErrorState(err.message);
    }
}

// Parse Raw HTML Entries into separate updates by Type
function parseAllUpdates() {
    const parsed = [];
    
    state.allEntries.forEach(entry => {
        const dateStr = entry.title;
        const rawHtml = entry.content;
        const link = entry.link;
        
        // Create an offline parser to navigate the HTML content
        const div = document.createElement("div");
        div.innerHTML = rawHtml;
        
        let currentType = "general";
        let currentNodes = [];
        
        // Helper to push gathered elements
        const pushUpdate = (type, nodes) => {
            if (nodes.length === 0) return;
            
            // Build inner HTML string
            const tempDiv = document.createElement("div");
            nodes.forEach(node => tempDiv.appendChild(node.cloneNode(true)));
            const contentHtml = tempDiv.innerHTML;
            
            // Make plain text representation for searching
            const textContent = tempDiv.textContent.trim().toLowerCase();
            
            parsed.push({
                date: dateStr,
                isoDate: entry.updated,
                type: type.toLowerCase().replace(/[^a-z]/g, ''), // clean type string
                originalType: type, // keep capitalization
                contentHtml: contentHtml,
                textContent: textContent,
                link: link,
                id: entry.id
            });
        };
        
        // Walk children nodes of parsed HTML
        const children = Array.from(div.childNodes);
        children.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "H3") {
                // If we found a new H3, push the accumulated nodes to the previous type
                pushUpdate(currentType, currentNodes);
                currentNodes = [];
                currentType = node.textContent.trim();
            } else {
                currentNodes.push(node);
            }
        });
        
        // Push trailing nodes
        pushUpdate(currentType, currentNodes);
    });
    
    state.parsedUpdates = parsed;
    updateSidebarCounts();
}

// Update Counts for Sidebar Categories
function updateSidebarCounts() {
    const counts = {
        all: state.parsedUpdates.length,
        feature: 0,
        announcement: 0,
        changed: 0,
        deprecated: 0,
        general: 0
    };
    
    state.parsedUpdates.forEach(update => {
        const type = update.type;
        if (counts.hasOwnProperty(type)) {
            counts[type]++;
        } else {
            counts.general++;
        }
    });
    
    // Render Stats
    DOM.statFeatures.textContent = counts.feature;
    DOM.statAnnouncements.textContent = counts.announcement;
    DOM.statChanges.textContent = counts.changed;
    DOM.statTotal.textContent = counts.all;
    
    // Render Sidebar badges
    DOM.countAll.textContent = counts.all;
    DOM.countFeature.textContent = counts.feature;
    DOM.countAnnouncement.textContent = counts.announcement;
    DOM.countChanged.textContent = counts.changed;
    DOM.countDeprecated.textContent = counts.deprecated;
}

// Perform Filtering and Render results
function filterAndRender() {
    showLoading(false);
    
    let filtered = state.parsedUpdates;
    
    // 1. Filter by Category
    if (state.activeCategory !== "all") {
        filtered = filtered.filter(update => update.type === state.activeCategory);
    }
    
    // 2. Filter by Search Query
    if (state.searchQuery.length > 0) {
        filtered = filtered.filter(update => {
            return (
                update.date.toLowerCase().includes(state.searchQuery) ||
                update.textContent.includes(state.searchQuery) ||
                update.originalType.toLowerCase().includes(state.searchQuery)
            );
        });
    }
    
    state.filteredUpdates = filtered;
    
    // Update active filter badge indicators
    renderFilterIndicatorBadges();
    
    // Render Results list
    renderList();
}

// Render active filter badges row
function renderFilterIndicatorBadges() {
    DOM.activeTagsContainer.innerHTML = "";
    
    const hasSearch = state.searchQuery.length > 0;
    const hasCategory = state.activeCategory !== "all";
    
    if (hasSearch || hasCategory) {
        DOM.activeFiltersRow.style.display = "flex";
        
        if (hasCategory) {
            const badge = document.createElement("div");
            badge.className = "filter-badge";
            badge.innerHTML = `
                <span>Category: ${capitalizeFirstLetter(state.activeCategory)}</span>
                <button onclick="removeCategoryFilter()"><i class="fa-solid fa-xmark"></i></button>
            `;
            DOM.activeTagsContainer.appendChild(badge);
        }
        
        if (hasSearch) {
            const badge = document.createElement("div");
            badge.className = "filter-badge";
            badge.innerHTML = `
                <span>Search: "${state.searchQuery}"</span>
                <button onclick="removeSearchFilter()"><i class="fa-solid fa-xmark"></i></button>
            `;
            DOM.activeTagsContainer.appendChild(badge);
        }
    } else {
        DOM.activeFiltersRow.style.display = "none";
    }
}

// Global functions for inline close buttons on filter badges
window.removeCategoryFilter = () => {
    DOM.categoryFilters.querySelector('[data-type="all"]').click();
};

window.removeSearchFilter = () => {
    DOM.clearSearch.click();
};

// Render final list of update items
function renderList() {
    DOM.notesList.innerHTML = "";
    DOM.feedTitle.textContent = state.feedTitle;
    DOM.feedUpdated.textContent = state.feedUpdated;
    
    if (state.filteredUpdates.length === 0) {
        DOM.noResultsCard.style.display = "block";
        return;
    }
    
    DOM.noResultsCard.style.display = "none";
    
    state.filteredUpdates.forEach((update, index) => {
        const card = document.createElement("article");
        card.className = "note-card";
        
        // Toggle card selection on click (visual selector)
        card.addEventListener("click", (e) => {
            // Only select if user is not clicking an interactive link or action button
            if (e.target.closest('.card-action-btn') || e.target.closest('a')) {
                return;
            }
            const isSelected = card.classList.contains("selected");
            document.querySelectorAll(".note-card").forEach(c => c.classList.remove("selected"));
            if (!isSelected) {
                card.classList.add("selected");
            }
        });
        
        // Format category tag and classes
        const tagClass = update.type === "feature" || update.type === "announcement" || 
                         update.type === "changed" || update.type === "deprecated" 
                         ? update.type : "general";
        
        // Format anchor/permalink link
        const permalink = update.link || "#";
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-title-group">
                    <div class="card-date">${update.date}</div>
                    <span class="category-tag ${tagClass}">${update.originalType}</span>
                </div>
                <div class="card-actions">
                    <button class="card-action-btn tweet-btn" onclick="tweetUpdate(${index})" title="Tweet/Share this update on X">
                        <i class="fa-brands fa-x-twitter"></i>
                    </button>
                    <a href="${permalink}" target="_blank" rel="noopener noreferrer" class="card-action-btn permalink-btn" title="View official release documentation">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
            </div>
            <div class="card-body">
                ${update.contentHtml}
            </div>
        `;
        
        DOM.notesList.appendChild(card);
    });
}

// Global Tweet Helper Function
window.tweetUpdate = (index) => {
    const update = state.filteredUpdates[index];
    if (!update) return;
    
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = update.contentHtml;
    let text = tempDiv.textContent.trim().replace(/\s+/g, ' ');
    
    // Structure tweet content:
    // BigQuery [Type] ([Date]): [Cleaned Text] #BigQuery #GoogleCloud [URL]
    const typePrefix = `BigQuery ${update.originalType} (${update.date}): `;
    const hashtags = " #BigQuery #GoogleCloud";
    const link = update.link || "https://cloud.google.com/bigquery/docs/release-notes";
    
    // Twitter reserves 23 characters for any URL
    const urlLength = 23;
    const overhead = typePrefix.length + urlLength + hashtags.length + 5;
    const maxSnippetLength = 280 - overhead;
    
    if (text.length > maxSnippetLength) {
        text = text.substring(0, maxSnippetLength - 3) + "...";
    }
    
    const tweetText = `${typePrefix}${text}${hashtags}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(link)}`;
    
    window.open(twitterUrl, '_blank', 'width=550,height=420,noopener,noreferrer');
};


// Helper: Format ISO Date string to human readable format
function formatDateString(isoString) {
    if (!isoString) return "Unknown";
    try {
        const date = new Date(isoString);
        return date.toLocaleDateString(undefined, { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return isoString;
    }
}

// Helper: Capitalize String
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Handle loader states
function showLoading(isLoading) {
    if (isLoading) {
        DOM.skeletonLoader.style.display = "block";
        DOM.notesList.style.display = "none";
        DOM.noResultsCard.style.display = "none";
    } else {
        DOM.skeletonLoader.style.display = "none";
        DOM.notesList.style.display = "block";
    }
}

// Show Error status
function showErrorState(message) {
    showLoading(false);
    DOM.notesList.innerHTML = `
        <div class="no-results-card" style="display: block; border-color: var(--color-deprecated);">
            <div class="no-results-icon-wrapper" style="color: var(--color-deprecated); background-color: var(--color-deprecated-bg);">
                <i class="fa-solid fa-circle-exclamation"></i>
            </div>
            <h3>Unable to fetch release notes</h3>
            <p>${message}</p>
            <button class="reset-search-btn" onclick="fetchReleaseNotes(true)">Try Again</button>
        </div>
    `;
}
