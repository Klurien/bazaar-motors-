(function() {

    function initBlogSearch(selector, autocompleteUrl) {

        const input = document.querySelector(selector);
        if (!input) return;

        // dropdown appended to body
        const dropdown = document.createElement("div");
        dropdown.id = "blogSearchDropdown";
        dropdown.className = "search-dropdown";
        dropdown.style.display = "none";
        document.body.appendChild(dropdown);

        let typingTimer = null;
        let items = [];
        let activeIndex = -1;
        let lastQuery = "";
        let loading = false;

        function escapeHtml(str) {
            return (str || "").replace(/[&<>"']/g, function(m) {
                return ({
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#039;'
                })[m];
            });
        }

        function escapeRegex(str) {
            return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }

        function highlight(text, q) {
            if (!q) return escapeHtml(text);
            const safeText = escapeHtml(text);
            const re = new RegExp("(" + escapeRegex(q) + ")", "ig");
            return safeText.replace(re, '<span class="search-highlight">$1</span>');
        }

        function positionDropdown() {
            const rect = input.getBoundingClientRect();
            dropdown.style.position = "absolute";
            dropdown.style.top = (rect.top + window.scrollY + rect.height) + "px";
            dropdown.style.left = (rect.left + window.scrollX) + "px";
            dropdown.style.width = rect.width + "px";
            dropdown.style.zIndex = "999999999";
        }

        function closeDropdown() {
            dropdown.style.display = "none";
            dropdown.innerHTML = "";
            activeIndex = -1;
            items = [];
            loading = false;
        }

        function hardRedirect(url) {
            closeDropdown();
            setTimeout(function() {
                window.location.replace(url);
            }, 30);
        }

        function renderLoading() {
            dropdown.innerHTML = `
                <div class="search-loading">
                    <span class="search-spinner"></span>
                    <span>Searching...</span>
                </div>
            `;
            positionDropdown();
            dropdown.style.display = "block";
        }

        function renderDropdown(q) {

            if (loading) {
                renderLoading();
                return;
            }

            if (items.length === 0) {
                dropdown.innerHTML = `<div style="padding:10px;">No results found.</div>`;
                positionDropdown();
                dropdown.style.display = "block";
                return;
            }

            let html = "";
            items.forEach((it, i) => {
                html += `
                    <div class="search-item ${i === activeIndex ? 'active' : ''}"
                         data-url="${escapeHtml(it.url)}"
                         data-index="${i}"
                         role="option"
                         tabindex="-1">
                        <img src="${escapeHtml(it.image)}" alt="">
                        <div style="flex:1;">
                            <div class="title">${highlight(it.title, q)}</div>
                            <div class="category">${highlight(it.category, q)}</div>
                            <div class="snippet">${highlight(it.snippet, q)}</div>
                        </div>
                    </div>
                `;
            });

            dropdown.innerHTML = html;
            positionDropdown();
            dropdown.style.display = "block";
        }

        function fetchSearch(q) {
            lastQuery = q;
            loading = true;
            renderDropdown(q);

            const url = autocompleteUrl + "?q=" + encodeURIComponent(q);

            fetch(url, {
                    method: "GET"
                })
                .then(res => res.json())
                .then(data => {
                    if (q !== lastQuery) return; // ignore old response
                    items = (data && data.items) ? data.items : [];
                    activeIndex = -1;
                    loading = false;
                    renderDropdown(q);
                })
                .catch(() => {
                    if (q !== lastQuery) return;
                    items = [];
                    activeIndex = -1;
                    loading = false;
                    renderDropdown(q);
                });
        }

        // typing debounce
        input.addEventListener("input", function() {
            const q = input.value.trim();
            clearTimeout(typingTimer);

            if (q.length < 2) {
                closeDropdown();
                return;
            }

            typingTimer = setTimeout(function() {
                fetchSearch(q);
            }, 250);
        });

        // keyboard navigation
        input.addEventListener("keydown", function(e) {
            if (dropdown.style.display !== "block") return;

            if (e.key === "ArrowDown") {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
                renderDropdown(input.value.trim());
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
                renderDropdown(input.value.trim());
            } else if (e.key === "Enter") {
                e.preventDefault();
                if (activeIndex >= 0 && items[activeIndex]) {
                    hardRedirect(items[activeIndex].url);
                }
            } else if (e.key === "Escape") {
                closeDropdown();
            }
        });

        // hover highlight
        dropdown.addEventListener("mousemove", function(e) {
            const item = e.target.closest(".search-item");
            if (!item) return;
            const idx = parseInt(item.getAttribute("data-index"));
            if (!isNaN(idx)) {
                activeIndex = idx;
                dropdown.querySelectorAll(".search-item").forEach(el => el.classList.remove("active"));
                item.classList.add("active");
            }
        });

        // ✅ pointerdown capture redirect
        dropdown.addEventListener("pointerdown", function(e) {
            const item = e.target.closest(".search-item");
            if (!item) return;

            e.preventDefault();
            e.stopPropagation();

            const url = item.getAttribute("data-url");
            if (url) hardRedirect(url);
        }, true);

        // close dropdown clicking outside
        document.addEventListener("pointerdown", function(e) {
            if (e.target.closest("#blogSearchDropdown")) return;
            if (e.target.closest(selector)) return;
            closeDropdown();
        }, true);

        // reposition on scroll/resize
        window.addEventListener("scroll", function() {
            if (dropdown.style.display === "block") positionDropdown();
        });

        window.addEventListener("resize", function() {
            if (dropdown.style.display === "block") positionDropdown();
        });
    }

    // expose globally
    window.initBlogSearch = initBlogSearch;

})();