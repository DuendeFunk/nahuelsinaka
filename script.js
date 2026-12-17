// --- YOUTUBE PLAYER & UNMUTE LOGIC ---
let ytPlayer = null;
let isVideoMuted = true;

window.onYouTubeIframeAPIReady = function() {
    ytPlayer = new YT.Player('crt-iframe', {
        events: {
            'onReady': onPlayerReady
        }
    });
};

function onPlayerReady(event) {
    try {
        event.target.mute();
        event.target.playVideo();
    } catch (e) {
        console.warn("YouTube autoplay error:", e);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    // --- PROCESAR EMBED DE INSTAGRAM ---
    if (window.instgrm && window.instgrm.Embeds) {
        window.instgrm.Embeds.process();
    }

    const tipBtn = document.getElementById("tip-btn");
    const toast = document.getElementById("cyber-toast");

    // --- FUNCIÓN COPIAR AL PORTAPAPELES (GORRA VIRTUAL) ---
    const copyAlias = "volandosiempre";

    if (tipBtn) {
        tipBtn.addEventListener("click", () => {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(copyAlias)
                    .then(() => showToast())
                    .catch(err => fallbackCopy(copyAlias));
            } else {
                fallbackCopy(copyAlias);
            }
        });
    }

    function fallbackCopy(text) {
        const tempInput = document.createElement("input");
        tempInput.value = text;
        tempInput.style.position = "fixed";
        tempInput.style.top = "0";
        tempInput.style.left = "0";

        document.body.appendChild(tempInput);
        tempInput.focus();
        tempInput.select();

        try {
            document.execCommand("copy");
            showToast();
        } catch (err) {
            console.error("Fallback: El navegador no soporta copiado.", err);
        }
        document.body.removeChild(tempInput);
    }

    // --- MANEJO DEL TOAST ---
    let toastTimer;
    function showToast() {
        if (!toast) return;
        toast.classList.remove("toast-hidden");
        
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { 
            toast.classList.add("toast-hidden"); 
        }, 3500);
    }

    // --- CONTROL DE AUDIO Y BOTÓN DESMUTEAR ---
    const unmuteBtn = document.getElementById("unmute-btn");
    const unmuteIcon = document.getElementById("unmute-icon");
    const unmuteText = document.getElementById("unmute-text");
    const iframe = document.getElementById("crt-iframe");

    function sendIframeCommand(command, args = []) {
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage(JSON.stringify({
                event: 'command',
                func: command,
                args: args
            }), '*');
        }
    }

    // Intento inicial para asegurar autoplay
    setTimeout(() => {
        sendIframeCommand('mute');
        sendIframeCommand('playVideo');
    }, 600);

    if (unmuteBtn) {
        unmuteBtn.addEventListener("click", () => {
            if (isVideoMuted) {
                // DESMUTEAR
                if (ytPlayer && typeof ytPlayer.unMute === 'function') {
                    ytPlayer.unMute();
                    ytPlayer.setVolume(100);
                    ytPlayer.playVideo();
                }
                sendIframeCommand('unMute');
                sendIframeCommand('setVolume', [100]);
                sendIframeCommand('playVideo');

                isVideoMuted = false;
                unmuteBtn.classList.add("is-unmuted");
                if (unmuteIcon) unmuteIcon.className = "fa-solid fa-volume-high";
                if (unmuteText) unmuteText.innerText = "MUTEAR";
            } else {
                // MUTEAR
                if (ytPlayer && typeof ytPlayer.mute === 'function') {
                    ytPlayer.mute();
                }
                sendIframeCommand('mute');

                isVideoMuted = true;
                unmuteBtn.classList.remove("is-unmuted");
                if (unmuteIcon) unmuteIcon.className = "fa-solid fa-volume-xmark";
                if (unmuteText) unmuteText.innerText = "DESMUTEAR";
            }
        });
    }

    // =========================================================
    // ARCHIVO FOTOGRÁFICO 35MM: FILTROS, REVELADO Y MESA DE LUZ
    // =========================================================
    const contactSheet = document.getElementById("contact-sheet");
    const contactGrid = document.getElementById("contact-grid");
    const filterButtons = Array.from(document.querySelectorAll(".archive-filter-btn"));
    const proofCards = Array.from(document.querySelectorAll(".proof-card"));
    const visibleStatus = document.getElementById("sheet-visible-status");

    const filmModeBtn = document.getElementById("film-mode-toggle");
    const filmModeLabel = document.getElementById("film-mode-label");

    const lightbox = document.getElementById("photo-lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxTitle = document.getElementById("lightbox-title");
    const lightboxDesc = document.getElementById("lightbox-desc");
    const lightboxFrame = document.getElementById("lightbox-frame");
    const lightboxCounter = document.getElementById("lightbox-counter");
    const lightboxRoll = document.getElementById("lightbox-roll");
    const lightboxStrip = document.getElementById("lightbox-strip");
    const lightboxCloseBtn = document.getElementById("lightbox-close");
    const lightboxPrevBtn = document.getElementById("lightbox-prev");
    const lightboxNextBtn = document.getElementById("lightbox-next");
    const lightboxFilmBtn = document.getElementById("lightbox-film-toggle");
    const lightboxFilmLabel = document.getElementById("lightbox-film-label");
    const lightboxStage = lightbox ? lightbox.querySelector(".lightbox-stage") : null;

    if (contactSheet && contactGrid && proofCards.length > 0) {
        let isBwMode = false;
        let currentVisibleCards = proofCards.slice();
        let currentIndex = 0;
        let lastFocusedElement = null;

        // --- ENTRADA ESCALONADA DE TOMAS (VISIBLE POR DEFECTO, SIN CAJAS VACÍAS) ---
        const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!prefersReducedMotion && "IntersectionObserver" in window) {
            const revealObserver = new IntersectionObserver((entries, observer) => {
                let batchIndex = 0;
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const card = entry.target;
                        if (entry.boundingClientRect.top > 40) {
                            card.style.animationDelay = `${Math.min(batchIndex * 50, 200)}ms`;
                            card.classList.add("is-entering");
                            card.addEventListener("animationend", () => {
                                card.classList.remove("is-entering");
                                card.style.animationDelay = "";
                            }, { once: true });
                            batchIndex += 1;
                        }
                        observer.unobserve(card);
                    }
                });
            }, { threshold: 0.05 });

            proofCards.forEach((card) => revealObserver.observe(card));
        }

        // --- SINCRONIZACIÓN DE MODO REVELADO (COLOR / B&N 400) ---
        function setFilmMode(bwActive) {
            isBwMode = bwActive;
            contactSheet.classList.toggle("is-bw", isBwMode);
            if (lightbox) {
                lightbox.classList.toggle("is-bw", isBwMode);
            }

            if (filmModeBtn) {
                filmModeBtn.classList.toggle("is-bw", isBwMode);
                filmModeBtn.setAttribute("aria-pressed", String(isBwMode));
            }
            if (filmModeLabel) {
                filmModeLabel.textContent = isBwMode ? "REVELADO: B&N 400" : "REVELADO: COLOR";
            }

            if (lightboxFilmBtn) {
                lightboxFilmBtn.classList.toggle("is-bw", isBwMode);
                lightboxFilmBtn.setAttribute("aria-pressed", String(isBwMode));
            }
            if (lightboxFilmLabel) {
                lightboxFilmLabel.textContent = isBwMode ? "B&N 400" : "COLOR";
            }
        }

        if (filmModeBtn) {
            filmModeBtn.addEventListener("click", () => setFilmMode(!isBwMode));
        }
        if (lightboxFilmBtn) {
            lightboxFilmBtn.addEventListener("click", () => setFilmMode(!isBwMode));
        }

        // --- FILTRADO POR SESIÓN / ROLLO ---
        function applyFilter(filterKey) {
            contactGrid.dataset.activeFilter = filterKey;

            filterButtons.forEach((btn) => {
                const active = btn.dataset.filter === filterKey;
                btn.classList.toggle("is-active", active);
                btn.setAttribute("aria-pressed", String(active));
            });

            currentVisibleCards = [];
            proofCards.forEach((card) => {
                const matches = filterKey === "all" || card.dataset.category === filterKey;
                card.classList.toggle("is-hidden", !matches);
                if (matches) {
                    card.classList.remove("is-entering");
                    card.style.animationDelay = "";
                    currentVisibleCards.push(card);
                }
            });

            if (visibleStatus) {
                visibleStatus.textContent = `${currentVisibleCards.length} / ${proofCards.length} TOMAS EN ROLLO`;
            }
        }

        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                applyFilter(btn.dataset.filter || "all");
            });
        });

        // --- MESA DE LUZ (LIGHTBOX) ---
        function buildThumbnailStrip() {
            if (!lightboxStrip) return;
            lightboxStrip.innerHTML = "";

            currentVisibleCards.forEach((card, idx) => {
                const cardImg = card.querySelector("img");
                const thumbBtn = document.createElement("button");
                thumbBtn.type = "button";
                thumbBtn.className = "lightbox-thumb";
                thumbBtn.setAttribute("role", "option");
                thumbBtn.setAttribute("aria-selected", idx === currentIndex ? "true" : "false");
                thumbBtn.setAttribute("aria-label", `Ver toma ${card.dataset.frame || idx + 1}: ${card.dataset.title || ""}`);

                const thumbImg = document.createElement("img");
                thumbImg.src = card.getAttribute("href") || (cardImg ? cardImg.src : "");
                thumbImg.alt = "";
                thumbImg.loading = "lazy";
                thumbImg.decoding = "async";
                if (cardImg && cardImg.style.objectPosition) {
                    thumbImg.style.objectPosition = cardImg.style.objectPosition;
                }

                thumbBtn.appendChild(thumbImg);
                thumbBtn.addEventListener("click", () => renderSlide(idx));
                lightboxStrip.appendChild(thumbBtn);
            });
        }

        function preloadNeighbor(index) {
            if (currentVisibleCards.length < 2) return;
            const target = currentVisibleCards[(index + currentVisibleCards.length) % currentVisibleCards.length];
            if (!target) return;
            const href = target.getAttribute("href");
            if (href) {
                const pre = new Image();
                pre.src = href;
            }
        }

        function renderSlide(index) {
            if (!lightbox || !lightboxImg || currentVisibleCards.length === 0) return;

            const total = currentVisibleCards.length;
            currentIndex = ((index % total) + total) % total;
            const card = currentVisibleCards[currentIndex];
            const cardImg = card.querySelector("img");
            const src = card.getAttribute("href") || (cardImg ? cardImg.src : "");
            const alt = cardImg ? cardImg.alt : "";

            lightboxImg.classList.add("is-switching");
            lightboxImg.onload = () => {
                lightboxImg.classList.remove("is-switching");
            };
            lightboxImg.src = src;
            lightboxImg.alt = alt;
            if (lightboxImg.complete) {
                lightboxImg.classList.remove("is-switching");
            }

            if (lightboxFrame) lightboxFrame.textContent = card.dataset.frame || `${currentIndex + 1}A`;
            if (lightboxCounter) lightboxCounter.textContent = `${currentIndex + 1} / ${total}`;
            if (lightboxRoll) lightboxRoll.textContent = card.dataset.roll || "Archivo 35mm";
            if (lightboxTitle) lightboxTitle.textContent = card.dataset.title || "";
            if (lightboxDesc) lightboxDesc.textContent = alt;

            if (lightboxStrip) {
                const thumbs = Array.from(lightboxStrip.querySelectorAll(".lightbox-thumb"));
                thumbs.forEach((thumb, idx) => {
                    const isCurrent = idx === currentIndex;
                    thumb.classList.toggle("is-current", isCurrent);
                    thumb.setAttribute("aria-selected", String(isCurrent));
                    if (isCurrent) {
                        thumb.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", inline: "center", block: "nearest" });
                    }
                });
            }

            preloadNeighbor(currentIndex + 1);
            preloadNeighbor(currentIndex - 1);
        }

        function openLightbox(card) {
            if (!lightbox) return;
            const idx = currentVisibleCards.indexOf(card);
            if (idx === -1) return;

            lastFocusedElement = card;
            currentIndex = idx;
            buildThumbnailStrip();
            renderSlide(currentIndex);

            lightbox.classList.add("is-open");
            lightbox.setAttribute("aria-hidden", "false");
            document.body.classList.add("lightbox-open");

            if (lightboxCloseBtn) {
                lightboxCloseBtn.focus();
            }
        }

        function closeLightbox() {
            if (!lightbox || !lightbox.classList.contains("is-open")) return;

            lightbox.classList.remove("is-open");
            lightbox.setAttribute("aria-hidden", "true");
            document.body.classList.remove("lightbox-open");

            const focusTarget = currentVisibleCards[currentIndex] || lastFocusedElement;
            if (focusTarget && typeof focusTarget.focus === "function") {
                focusTarget.focus();
            }
        }

        proofCards.forEach((card) => {
            card.addEventListener("click", (event) => {
                event.preventDefault();
                openLightbox(card);
            });
        });

        if (lightbox) {
            lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
                el.addEventListener("click", closeLightbox);
            });
        }
        if (lightboxCloseBtn) {
            lightboxCloseBtn.addEventListener("click", closeLightbox);
        }
        if (lightboxPrevBtn) {
            lightboxPrevBtn.addEventListener("click", () => renderSlide(currentIndex - 1));
        }
        if (lightboxNextBtn) {
            lightboxNextBtn.addEventListener("click", () => renderSlide(currentIndex + 1));
        }

        // Navegación por teclado + focus trap dentro del visor
        document.addEventListener("keydown", (event) => {
            if (!lightbox || !lightbox.classList.contains("is-open")) return;

            if (event.key === "Escape") {
                event.preventDefault();
                closeLightbox();
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                renderSlide(currentIndex - 1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                renderSlide(currentIndex + 1);
            } else if (event.key === "Home") {
                event.preventDefault();
                renderSlide(0);
            } else if (event.key === "End") {
                event.preventDefault();
                renderSlide(currentVisibleCards.length - 1);
            } else if (event.key === "Tab") {
                const focusables = Array.from(
                    lightbox.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
                );
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        // Gestos táctiles (swipe izquierda/derecha) en móvil
        if (lightboxStage) {
            let touchStartX = 0;
            let touchStartY = 0;

            lightboxStage.addEventListener("touchstart", (event) => {
                if (event.touches.length !== 1) return;
                touchStartX = event.touches[0].clientX;
                touchStartY = event.touches[0].clientY;
            }, { passive: true });

            lightboxStage.addEventListener("touchend", (event) => {
                if (event.changedTouches.length !== 1) return;
                const dx = event.changedTouches[0].clientX - touchStartX;
                const dy = event.changedTouches[0].clientY - touchStartY;

                if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                    if (dx < 0) {
                        renderSlide(currentIndex + 1);
                    } else {
                        renderSlide(currentIndex - 1);
                    }
                }
            }, { passive: true });
        }
    }
});
