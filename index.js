const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.navbar-list-container');
const navbar = document.querySelector('.navbar-container');

if (menuToggle instanceof HTMLButtonElement && mobileMenu instanceof HTMLElement && navbar instanceof HTMLElement) {
    const mobileMenuQuery = window.matchMedia('(max-width: 900px)');
    const menuLinks = Array.from(mobileMenu.querySelectorAll('a[href]'));

    const setMenuOpen = (isOpen, restoreFocus = false) => {
        menuToggle.classList.toggle('is-open', isOpen);
        mobileMenu.classList.toggle('is-open', isOpen);
        navbar.classList.toggle('menu-open', isOpen);
        document.body.classList.toggle('menu-open', isOpen);
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');

        if (isOpen && menuLinks.length > 0) {
            menuLinks[0].focus();
        } else if (restoreFocus) {
            menuToggle.focus();
        }
    };

    menuToggle.addEventListener('click', () => {
        setMenuOpen(!mobileMenu.classList.contains('is-open'));
    });

    menuLinks.forEach((link) => {
        link.addEventListener('click', () => setMenuOpen(false));
    });

    mobileMenu.addEventListener('click', (event) => {
        if (event.target === mobileMenu) {
            setMenuOpen(false, true);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (!mobileMenu.classList.contains('is-open')) {
            return;
        }

        if (event.key === 'Escape') {
            setMenuOpen(false, true);
            return;
        }

        if (event.key === 'Tab' && menuLinks.length > 0) {
            const firstLink = menuLinks[0];
            const lastLink = menuLinks[menuLinks.length - 1];

            if (event.shiftKey && document.activeElement === firstLink) {
                event.preventDefault();
                lastLink.focus();
            } else if (!event.shiftKey && document.activeElement === lastLink) {
                event.preventDefault();
                firstLink.focus();
            }
        }
    });

    mobileMenuQuery.addEventListener('change', () => setMenuOpen(false));
}

const mobileSearchFilterQuery = window.matchMedia('(max-width: 560px)');
const updateMobileSearchFilterState = () => {
    const hasOpenFilterPanel = document.querySelector('.filter-panel:not([hidden])') !== null;
    document.body.classList.toggle('filter-panel-open', mobileSearchFilterQuery.matches && hasOpenFilterPanel);

    document.querySelectorAll('.filter-panel:not([hidden])').forEach((panel) => {
        if (mobileSearchFilterQuery.matches) {
            panel.setAttribute('aria-modal', 'true');
        } else {
            panel.removeAttribute('aria-modal');
        }
    });
};

mobileSearchFilterQuery.addEventListener('change', updateMobileSearchFilterState);

const customSelects = Array.from(document.querySelectorAll('select.options')).map((select, index) => {
    const wrapper = document.createElement('div');
    const trigger = document.createElement('button');
    const listbox = document.createElement('ul');
    const filterPanel = select.nextElementSibling instanceof HTMLElement && select.nextElementSibling.matches('.filter-panel')
        ? select.nextElementSibling
        : null;
    const optionElements = Array.from(select.options).map((option, optionIndex) => {
        const optionElement = document.createElement('li');
        optionElement.id = `custom-select-${index}-option-${optionIndex}`;
        optionElement.className = 'custom-select-option';
        optionElement.setAttribute('role', 'option');
        optionElement.setAttribute('aria-selected', String(optionIndex === select.selectedIndex));
        optionElement.textContent = option.textContent.trim();

        if (option.disabled) {
            optionElement.setAttribute('aria-disabled', 'true');
        }

        listbox.appendChild(optionElement);
        return optionElement;
    });

    wrapper.className = 'custom-select';
    wrapper.dataset.filter = select.dataset.filter || '';
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    listbox.className = 'custom-select-list';
    trigger.setAttribute('aria-label', select.options[select.selectedIndex]?.textContent.trim() || `Filtro de búsqueda ${index + 1}`);
    trigger.setAttribute('aria-haspopup', filterPanel ? 'dialog' : 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (filterPanel) {
        trigger.setAttribute('aria-controls', filterPanel.id);
    } else {
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-controls', `custom-select-${index}-listbox`);
        listbox.id = `custom-select-${index}-listbox`;
        listbox.setAttribute('role', 'listbox');
        listbox.hidden = true;
    }

    const setActiveOption = (optionIndex) => {
        if (optionIndex < 0 || optionIndex >= optionElements.length) {
            return;
        }

        optionElements.forEach((optionElement, currentIndex) => {
            optionElement.classList.toggle('is-active', currentIndex === optionIndex);
        });
        trigger.setAttribute('aria-activedescendant', optionElements[optionIndex].id);
        optionElements[optionIndex].scrollIntoView({ block: 'nearest' });
    };

    const closeListbox = () => {
        if (filterPanel) {
            filterPanel.hidden = true;
        } else {
            listbox.hidden = true;
        }
        wrapper.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.removeAttribute('aria-activedescendant');
        filterPanel?.removeAttribute('aria-modal');
        updateMobileSearchFilterState();
    };

    let activeIndex = Math.max(select.selectedIndex, 0);

    const openListbox = () => {
        if (filterPanel) {
            filterPanel.hidden = false;
        } else {
            listbox.hidden = false;
        }
        wrapper.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        if (!filterPanel) {
            setActiveOption(activeIndex);
        } else {
            updateMobileSearchFilterState();
            if (mobileSearchFilterQuery.matches) {
                filterPanel.querySelector('button, input:not([type="hidden"]), select')?.focus();
            }
        }
    };

    const findEnabledOption = (startIndex, direction) => {
        for (let offset = 0; offset < select.options.length; offset += 1) {
            const optionIndex = (startIndex + offset * direction + select.options.length) % select.options.length;
            if (!select.options[optionIndex].disabled) {
                return optionIndex;
            }
        }

        return -1;
    };

    const selectOption = (optionIndex) => {
        if (optionIndex < 0 || select.options[optionIndex].disabled) {
            return;
        }

        select.selectedIndex = optionIndex;
        trigger.textContent = select.options[optionIndex].textContent.trim();
        trigger.setAttribute('aria-valuetext', select.options[optionIndex].textContent.trim());
        optionElements.forEach((optionElement, currentIndex) => {
            optionElement.setAttribute('aria-selected', String(currentIndex === optionIndex));
        });
        activeIndex = optionIndex;
        closeListbox();
        select.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const selectedOption = select.options[select.selectedIndex];
    trigger.textContent = selectedOption ? selectedOption.textContent.trim() : '';
    trigger.setAttribute('aria-valuetext', trigger.textContent);

    select.classList.add('native-select');
    select.setAttribute('aria-hidden', 'true');
    select.tabIndex = -1;
    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(select, trigger);
    if (filterPanel) {
        wrapper.append(filterPanel);
    } else {
        wrapper.append(listbox);
    }

    trigger.addEventListener('click', () => {
        const isClosed = filterPanel ? filterPanel.hidden : listbox.hidden;
        if (isClosed) {
            openListbox();
        } else {
            closeListbox();
        }
    });

    trigger.addEventListener('keydown', (event) => {
        if (filterPanel) {
            if (event.key === 'Escape' && !filterPanel.hidden) {
                event.preventDefault();
                closeListbox();
                trigger.focus();
            } else if (['ArrowDown', 'Enter', ' '].includes(event.key) && filterPanel.hidden) {
                event.preventDefault();
                openListbox();
            }
            return;
        }

        const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;

        if (direction !== 0) {
            event.preventDefault();
            if (listbox.hidden) {
                openListbox();
            } else {
                activeIndex = findEnabledOption(activeIndex + direction, direction);
                setActiveOption(activeIndex);
            }
        } else if (event.key === 'Home' && !listbox.hidden) {
            event.preventDefault();
            activeIndex = findEnabledOption(0, 1);
            setActiveOption(activeIndex);
        } else if (event.key === 'End' && !listbox.hidden) {
            event.preventDefault();
            activeIndex = findEnabledOption(select.options.length - 1, -1);
            setActiveOption(activeIndex);
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (listbox.hidden) {
                openListbox();
            } else {
                selectOption(activeIndex);
            }
        } else if (event.key === 'Escape' && !listbox.hidden) {
            event.preventDefault();
            closeListbox();
        } else if (event.key === 'Tab') {
            closeListbox();
        }
    });

    wrapper.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && filterPanel && !filterPanel.hidden) {
            event.preventDefault();
            closeListbox();
            trigger.focus();
        } else if (event.key === 'Tab' && filterPanel && !filterPanel.hidden && mobileSearchFilterQuery.matches) {
            const focusableElements = Array.from(filterPanel.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled])'));
            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (event.shiftKey && document.activeElement === firstElement) {
                event.preventDefault();
                lastElement.focus();
            } else if (!event.shiftKey && document.activeElement === lastElement) {
                event.preventDefault();
                firstElement.focus();
            }
        }
    });

    if (filterPanel) {
        filterPanel.querySelector('[data-filter-done]')?.addEventListener('click', () => {
            closeListbox();
            trigger.focus();
        });

        const currencyButtons = Array.from(filterPanel.querySelectorAll('[data-currency]'));
        currencyButtons.forEach((button) => {
            button.addEventListener('click', () => {
                currencyButtons.forEach((currencyButton) => {
                    const isSelected = currencyButton === button;
                    currencyButton.classList.toggle('is-selected', isSelected);
                    currencyButton.setAttribute('aria-pressed', String(isSelected));
                });
            });
        });

        const roomButtons = Array.from(filterPanel.querySelectorAll('[data-room-group]'));
        roomButtons.forEach((button) => {
            button.addEventListener('click', () => {
                roomButtons
                    .filter((roomButton) => roomButton.dataset.roomGroup === button.dataset.roomGroup)
                    .forEach((roomButton) => {
                        const isSelected = roomButton === button;
                        roomButton.classList.toggle('is-selected', isSelected);
                        roomButton.setAttribute('aria-pressed', String(isSelected));
                    });
            });
        });

        const categoryToggles = Array.from(filterPanel.querySelectorAll('[data-category-toggle]'));
        categoryToggles.forEach((categoryToggle) => {
            const categoryOptions = Array.from(filterPanel.querySelectorAll(`[data-property-category="${categoryToggle.dataset.categoryToggle}"]`));
            categoryToggle.addEventListener('change', () => {
                categoryOptions.forEach((option) => {
                    option.checked = categoryToggle.checked;
                });
                categoryToggle.indeterminate = false;
            });
            categoryOptions.forEach((option) => {
                option.addEventListener('change', () => {
                    const selectedCount = categoryOptions.filter((categoryOption) => categoryOption.checked).length;
                    categoryToggle.checked = selectedCount === categoryOptions.length;
                    categoryToggle.indeterminate = selectedCount > 0 && selectedCount < categoryOptions.length;
                });
            });
        });
    } else {
        optionElements.forEach((optionElement, optionIndex) => {
            optionElement.addEventListener('pointerenter', () => {
                activeIndex = optionIndex;
                setActiveOption(activeIndex);
            });
            optionElement.addEventListener('click', () => selectOption(optionIndex));
        });
    }

    return { wrapper, closeListbox };
});

document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
        return;
    }

    customSelects.forEach(({ wrapper, closeListbox }) => {
        if (!wrapper.contains(event.target)) {
            closeListbox();
        }
    });
});

const heroSearchForm = document.querySelector('#hero-search-form');
const aptCreditSearchButton = document.querySelector('[data-apt-credit-filter]');
const heroSearchStatus = document.querySelector('[data-hero-search-status]');

if (aptCreditSearchButton instanceof HTMLButtonElement) {
    aptCreditSearchButton.addEventListener('click', () => {
        const isSelected = aptCreditSearchButton.getAttribute('aria-pressed') !== 'true';
        aptCreditSearchButton.setAttribute('aria-pressed', String(isSelected));
    });
}

if (heroSearchForm instanceof HTMLFormElement) {
    heroSearchForm.addEventListener('change', () => {
        if (heroSearchStatus instanceof HTMLElement) {
            heroSearchStatus.hidden = true;
        }
    });

    heroSearchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const operation = heroSearchForm.querySelector('#operation-filter')?.value;
        if (!['buy', 'rent', 'temporary'].includes(operation)) {
            if (heroSearchStatus instanceof HTMLElement) {
                heroSearchStatus.textContent = 'Elegí si querés comprar o alquilar para ver las propiedades disponibles.';
                heroSearchStatus.hidden = false;
            }
            const operationSelect = heroSearchForm.querySelector('#operation-filter');
            if (operationSelect instanceof HTMLSelectElement) {
                operationSelect.parentElement?.querySelector('.custom-select-trigger')?.focus();
            }
            return;
        }

        const parameters = new URLSearchParams();
        const location = heroSearchForm.querySelector('[name="location"]')?.value.trim();
        const minimumPrice = heroSearchForm.querySelector('[name="price-min"]')?.value;
        const maximumPrice = heroSearchForm.querySelector('[name="price-max"]')?.value;
        const selectedCurrency = heroSearchForm.querySelector('[data-currency].is-selected')?.dataset.currency;
        const selectedRoomFilters = Array.from(heroSearchForm.querySelectorAll('[data-room-group].is-selected'));
        const propertyTypes = Array.from(heroSearchForm.querySelectorAll('[data-property-category]:checked'));
        const garages = heroSearchForm.querySelector('[name="garages"]')?.value;
        const pool = heroSearchForm.querySelector('[name="pool"]')?.value;
        const pets = heroSearchForm.querySelector('[name="pets"]')?.value;
        const surfaceMinimum = heroSearchForm.querySelector('[name="surface-min"]')?.value;
        const surfaceMaximum = heroSearchForm.querySelector('[name="surface-max"]')?.value;
        const surfaceType = heroSearchForm.querySelector('[name="surface-type"]:checked')?.value;

        if (
            (minimumPrice && maximumPrice && Number(minimumPrice) > Number(maximumPrice))
            || (surfaceMinimum && surfaceMaximum && Number(surfaceMinimum) > Number(surfaceMaximum))
        ) {
            if (heroSearchStatus instanceof HTMLElement) {
                heroSearchStatus.textContent = 'Revisá los rangos: el mínimo no puede superar al máximo.';
                heroSearchStatus.hidden = false;
            }
            return;
        }

        if (location) {
            parameters.set('location', location);
        }
        if (minimumPrice) {
            parameters.set('minPrice', minimumPrice);
        }
        if (maximumPrice) {
            parameters.set('maxPrice', maximumPrice);
        }
        if (minimumPrice || maximumPrice) {
            parameters.set('currency', selectedCurrency || 'USD');
        }
        selectedRoomFilters.forEach((button) => {
            const value = button.dataset.roomValue;
            if (value && value !== 'any') {
                parameters.set(button.dataset.roomGroup, value);
            }
        });
        propertyTypes.forEach((input) => parameters.append('type', input.value));
        if (garages) {
            parameters.set('garages', garages);
        }
        if (pool) {
            parameters.set('pool', pool);
        }
        if (pets) {
            parameters.set('pets', pets);
        }
        if (surfaceMinimum) {
            parameters.set('surfaceMin', surfaceMinimum);
        }
        if (surfaceMaximum) {
            parameters.set('surfaceMax', surfaceMaximum);
        }
        if (surfaceType) {
            parameters.set('surfaceType', surfaceType);
        }
        if (aptCreditSearchButton instanceof HTMLButtonElement
            && aptCreditSearchButton.getAttribute('aria-pressed') === 'true') {
            parameters.set('aptCredit', 'true');
        }
        if (operation === 'temporary') {
            parameters.set('temporary', 'true');
        }

        const destination = operation === 'buy' ? './sell.html' : './rent.html';
        window.location.assign(`${destination}?${parameters.toString()}`);
    });
}

const gallery = document.querySelector('.recent-card-container');
const galleryButtons = document.querySelectorAll('.gallery-arrow');
const updatePropertyGalleryButtons = () => {
    if (!(gallery instanceof HTMLElement)) {
        return;
    }

    const maxScrollLeft = gallery.scrollWidth - gallery.clientWidth;
    const previousButton = document.querySelector('[data-gallery-direction="-1"]');
    const nextButton = document.querySelector('[data-gallery-direction="1"]');

    if (previousButton instanceof HTMLButtonElement) {
        previousButton.disabled = gallery.scrollLeft <= 1;
    }

    if (nextButton instanceof HTMLButtonElement) {
        nextButton.disabled = gallery.scrollLeft >= maxScrollLeft - 1;
    }
};

if (gallery instanceof HTMLElement && galleryButtons.length > 0) {
    galleryButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const firstCard = gallery.querySelector('.recent-card');

            if (!firstCard) {
                return;
            }

            const gap = Number.parseFloat(getComputedStyle(gallery).columnGap) || 0;
            const scrollDistance = firstCard.getBoundingClientRect().width + gap;
            const direction = Number(button.dataset.galleryDirection);

            gallery.scrollBy({
                left: direction * scrollDistance,
                behavior: 'smooth',
            });
        });
    });

    gallery.addEventListener('scroll', updatePropertyGalleryButtons, { passive: true });
    window.addEventListener('resize', updatePropertyGalleryButtons);
    updatePropertyGalleryButtons();
}

function getPropertyDetailsUrl(propertyId) {
    const params = new URLSearchParams({ id: propertyId });
    return `./property-details.html?${params.toString()}`;
}

function normalizeSearchValue(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es-AR')
        .trim();
}

function getPropertyImagePublicUrl(storagePath) {
    const storageBaseUrl = window.SUPABASE_CONFIG?.url;
    if (typeof storageBaseUrl !== 'string' || !storageBaseUrl) {
        throw new Error('Falta configurar la URL pública de las imágenes.');
    }

    const imagePath = storagePath.split('/').map(encodeURIComponent).join('/');
    return `${storageBaseUrl.replace(/\/$/, '')}/storage/v1/object/public/property-images/${imagePath}`;
}

function getPropertyPrimaryImageUrl(property, placeholder = 'https://placehold.co/470x250') {
    const images = Array.isArray(property.property_images) ? [...property.property_images] : [];
    images.sort((first, second) => first.sort_order - second.sort_order);
    const imagePath = images[0]?.storage_path;

    return imagePath
        ? getPropertyImagePublicUrl(imagePath)
        : placeholder;
}

function getSurfaceValue(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const surface = Number(value);
    return Number.isFinite(surface) && surface >= 0 ? surface : null;
}

function getLegacySurfaceTotal(details) {
    const match = typeof details === 'string' ? details.match(/([\d.]+)\s*m²/i) : null;
    return match ? Number(match[1].replace(/\./g, '')) : null;
}

function getPropertySurfaces(property) {
    return {
        total: getSurfaceValue(property.surface_total) ?? getLegacySurfaceTotal(property.details),
        covered: getSurfaceValue(property.surface_covered)
    };
}

function formatSurfaceValue(surface) {
    return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(surface);
}

function getPropertySurfaceSummary(property) {
    const total = getSurfaceValue(property.surface_total);
    const covered = getSurfaceValue(property.surface_covered);
    return [
        total === null ? '' : `Total: ${formatSurfaceValue(total)} m²`,
        covered === null ? '' : `Cubierta: ${formatSurfaceValue(covered)} m²`
    ].filter(Boolean).join(' · ');
}

function appendPropertySurfaceSummary(container, property) {
    const summary = getPropertySurfaceSummary(property);
    if (!summary) {
        return;
    }

    const surface = document.createElement('p');
    surface.className = 'property-caracteristics property-surface-summary';
    surface.textContent = summary;
    container.appendChild(surface);
}

const recentPropertiesContainer = document.querySelector('[data-recent-properties]');
const recentPropertiesStatus = document.querySelector('[data-recent-properties-status]');

function createPropertyBadges(property) {
    const labels = {
        available: 'Disponible',
        reserved: 'Reservada',
        sold: 'Vendida',
        rented: 'Alquilada'
    };
    const availability = labels[property.availability_status];
    if (!availability && property.is_revalued !== true) {
        return null;
    }

    const badges = document.createElement('div');
    badges.className = 'property-card-badges';
    if (availability) {
        const statusBadge = document.createElement('span');
        statusBadge.className = `property-status-badge is-${property.availability_status}`;
        statusBadge.textContent = availability;
        badges.appendChild(statusBadge);
    }
    if (property.is_revalued === true) {
        const revaluedBadge = document.createElement('span');
        revaluedBadge.className = 'property-revalued-badge';
        revaluedBadge.textContent = 'Retasada';
        badges.appendChild(revaluedBadge);
    }
    return badges;
}

if (recentPropertiesContainer instanceof HTMLElement && recentPropertiesStatus instanceof HTMLElement) {
    (async () => {
        try {
            const properties = await window.propertyApi.getProperties({ limit: 8 });
            if (!Array.isArray(properties)) {
                throw new Error('La API devolvió una lista de propiedades no válida.');
            }
            if (properties.length === 0) {
                recentPropertiesStatus.textContent = 'Todavía no hay propiedades publicadas.';
                return;
            }

            const cards = properties.map((property) => {
                const card = document.createElement('a');
                const type = document.createElement('p');
                const likeButton = document.createElement('img');
                const image = document.createElement('img');
                const content = document.createElement('div');
                const price = document.createElement('h4');
                const title = document.createElement('h4');
                const location = document.createElement('p');
                const details = document.createElement('p');
                const badges = createPropertyBadges(property);
                card.className = 'recent-card recent-card-link';
                card.href = getPropertyDetailsUrl(property.id);
                card.setAttribute('aria-label', `Ver propiedad: ${property.title}`);
                type.className = 'property-tag';
                type.textContent = property.type;
                likeButton.className = 'like-btn';
                likeButton.src = './images/heart-svgrepo-com.svg';
                likeButton.alt = '';
                image.src = getPropertyPrimaryImageUrl(property);
                image.alt = `${property.type} en ${property.location}`;
                image.loading = 'lazy';
                content.className = 'card-data';
                price.className = 'property-price';
                price.textContent = property.price;
                title.className = 'property-title';
                title.textContent = property.title;
                location.className = 'property-location';
                location.textContent = property.location;
                details.className = 'property-caracteristics';
                details.textContent = property.details || '';
                content.append(price, title, location, details);
                appendPropertySurfaceSummary(content, property);
                card.append(type, likeButton, image);
                if (badges) {
                    card.appendChild(badges);
                }
                card.appendChild(content);
                return card;
            });

            recentPropertiesContainer.replaceChildren(...cards);
            recentPropertiesStatus.hidden = true;
            updatePropertyGalleryButtons();
        } catch (error) {
            console.error('No se pudieron cargar las propiedades recientes.', error);
            recentPropertiesStatus.textContent = 'No se pudieron cargar las propiedades recientes.';
        }
    })();
}

const buyPropertyGroupsContainer = document.querySelector('[data-buy-property-groups]');
const buyResultsCount = document.querySelector('[data-buy-results-count]');
const buyEmptyState = document.querySelector('[data-buy-empty-state]');

if (buyPropertyGroupsContainer instanceof HTMLElement && buyResultsCount instanceof HTMLElement && buyEmptyState instanceof HTMLElement) {
    const isRentalListing = /rent(?:\.html)?$/.test(window.location.pathname);
    const operation = isRentalListing ? 'rent' : 'sale';
    const listingLabel = isRentalListing ? 'en alquiler' : 'en venta';

    (async () => {
    let buyPropertyGroups = [];

    try {
        const properties = await window.propertyApi.getProperties({ operation });
        if (!Array.isArray(properties)) {
            throw new Error('La API devolvió una lista de propiedades no válida.');
        }

        const groups = new Map();
        properties.forEach((property) => {
            if (!groups.has(property.category)) {
                groups.set(property.category, []);
            }
            groups.get(property.category).push(property);
        });
        buyPropertyGroups = Array.from(groups, ([category, categoryProperties]) => ({
            category,
            properties: categoryProperties
        }));
    } catch (error) {
        console.error(error);
        buyEmptyState.hidden = false;
        buyEmptyState.textContent = 'No se pudieron cargar las propiedades.';
        return;
    }

    const createPropertyCard = (property, category) => {
        const card = document.createElement('a');
        const tag = document.createElement('p');
        const likeButton = document.createElement('img');
        const image = document.createElement('img');
        const cardData = document.createElement('div');
        const price = document.createElement('h4');
        const title = document.createElement('h4');
        const location = document.createElement('p');
        const details = document.createElement('p');
        const badges = createPropertyBadges(property);

        card.className = 'recent-card';
        card.classList.add('recent-card-link');
        card.href = getPropertyDetailsUrl(property.id);
        card.setAttribute('aria-label', `Ver propiedad: ${property.title}`);
        card.dataset.propertyCategory = category;
        card.dataset.propertyType = property.type;
        card.dataset.propertyTitle = property.title;
        card.dataset.propertyLocation = property.location;
        card.dataset.aptCredit = property.apt_credit ? 'yes' : 'no';
        card.dataset.temporary = property.is_temporary ? 'yes' : 'no';
        const propertyDetails = typeof property.details === 'string' ? property.details : '';
        const priceMatch = property.price.match(/[\d.]+/);
        const normalizedPrice = normalizeSearchValue(property.price);
        const bedrooms = propertyDetails.match(/(\d+)\s*dormitorios?/i);
        const bathrooms = propertyDetails.match(/(\d+)\s*baños?/i);
        const rooms = propertyDetails.match(/(\d+)\s*ambientes?/i);
        const legacySurfaceTotal = getLegacySurfaceTotal(propertyDetails);
        const surfaces = getPropertySurfaces(property);
        const garageCount = category === 'Cocheras'
            ? property.type === 'Cochera múltiple' ? 3 : property.type === 'Cochera doble' ? 2 : 1
            : ['Casas', 'Departamentos'].includes(category) ? 1 : 0;
        const residentialCategory = ['Casas', 'Departamentos'].includes(category);
        card.dataset.price = priceMatch ? priceMatch[0].replace(/\./g, '') : '';
        card.dataset.currency = property.price_currency === 'ARS' || property.price_currency === 'USD'
            ? property.price_currency
            : /\b(?:ars|pesos?)\b/.test(normalizedPrice) ? 'ARS' : priceMatch ? 'USD' : '';
        card.dataset.rooms = rooms ? rooms[1] : bedrooms ? String(Number(bedrooms[1]) + 1) : '';
        card.dataset.bedrooms = bedrooms ? bedrooms[1] : '';
        card.dataset.bathrooms = bathrooms ? bathrooms[1] : '';
        card.dataset.garages = String(garageCount);
        card.dataset.pool = category === 'Casas' && ['Casa', 'Chalet', 'Quinta'].includes(property.type) ? 'yes' : 'no';
        card.dataset.pets = residentialCategory ? 'yes' : 'no';
        card.dataset.surfaceTotal = surfaces.total === null ? '' : String(surfaces.total);
        const surfaceCovered = surfaces.covered
            ?? (legacySurfaceTotal === null
                ? null
                : Math.round(legacySurfaceTotal * (category === 'Cocheras' ? 0.9 : 0.75)));
        card.dataset.surfaceCovered = surfaceCovered === null ? '' : String(surfaceCovered);
        tag.className = 'property-tag';
        tag.textContent = property.type;
        likeButton.className = 'like-btn';
        likeButton.src = './images/heart-svgrepo-com.svg';
        likeButton.alt = '';
        image.src = getPropertyPrimaryImageUrl(property);
        image.alt = `${property.type} ${listingLabel} en ${property.location}`;
        image.loading = 'lazy';
        cardData.className = 'card-data';
        price.className = 'property-price';
        price.textContent = property.price;
        title.className = 'property-title';
        title.textContent = property.title;
        location.className = 'property-location';
        location.textContent = property.location;
        details.className = 'property-caracteristics';
        details.textContent = propertyDetails;
        cardData.append(price, title, location, details);
        appendPropertySurfaceSummary(cardData, property);
        card.append(tag, likeButton, image);
        if (badges) {
            card.appendChild(badges);
        }
        card.appendChild(cardData);

        return card;
    };

    buyPropertyGroups.forEach(({ category, properties }) => {
        const group = document.createElement('section');
        const title = document.createElement('h3');
        const cards = document.createElement('div');

        group.className = 'buy-property-group';
        title.className = 'buy-property-group-title';
        title.textContent = category;
        cards.className = 'buy-property-group-cards';
        properties.forEach((property) => {
            cards.appendChild(createPropertyCard(property, category));
        });
        group.append(title, cards);
        buyPropertyGroupsContainer.appendChild(group);
    });

    const propertyTypeFilters = Array.from(document.querySelectorAll('[data-filter-category], [data-filter-type]'));
    const accordionButtons = Array.from(document.querySelectorAll('.navigate-filter-list-item[aria-controls]'));
    const resetFilterButton = document.querySelector('[data-buy-filter="all"]');
    const currencyButtons = Array.from(document.querySelectorAll('[data-sidebar-currency]'));
    const roomFilterButtons = Array.from(document.querySelectorAll('[data-sidebar-room-group]'));
    const sidebarSelects = Array.from(document.querySelectorAll('[data-sidebar-filter]'));
    const surfaceTypeInputs = Array.from(document.querySelectorAll('input[name="sidebar-surface-type"]'));
    const propertyCards = Array.from(buyPropertyGroupsContainer.querySelectorAll('.recent-card'));
    const propertyGroups = Array.from(buyPropertyGroupsContainer.querySelectorAll('.buy-property-group'));
    const mobileBuyFilterQuery = window.matchMedia('(max-width: 900px)');
    const sidebarContainer = document.querySelector('.sidebar-container');
    const mobileFilterToggle = document.querySelector('[data-mobile-filter-toggle]');
    const mobileFilterToggleLabel = document.querySelector('[data-mobile-filter-toggle-label]');
    const heroSearchParams = new URLSearchParams(window.location.search);
    let listingSearchLocation = normalizeSearchValue(heroSearchParams.get('location'));
    const creditFilterCheckbox = document.querySelector('[data-sidebar-apt-credit]');
    const temporaryFilterCheckbox = document.querySelector('[data-sidebar-temporary]');

    const setSidebarSelectFromSearch = (filterName, parameterName) => {
        const field = document.querySelector(`[data-sidebar-filter="${filterName}"]`);
        const value = heroSearchParams.get(parameterName);
        if (
            (field instanceof HTMLSelectElement || field instanceof HTMLInputElement)
            && value !== null
            && (!(field instanceof HTMLSelectElement) || Array.from(field.options).some((option) => option.value === value))
        ) {
            field.value = value;
        }
    };

    setSidebarSelectFromSearch('price-min', 'minPrice');
    setSidebarSelectFromSearch('price-max', 'maxPrice');
    setSidebarSelectFromSearch('garages', 'garages');
    setSidebarSelectFromSearch('pool', 'pool');
    setSidebarSelectFromSearch('pets', 'pets');
    setSidebarSelectFromSearch('surface-min', 'surfaceMin');
    setSidebarSelectFromSearch('surface-max', 'surfaceMax');

    const requestedCurrency = heroSearchParams.get('currency');
    if (requestedCurrency) {
        currencyButtons.forEach((button) => {
            const isSelected = button.dataset.sidebarCurrency === requestedCurrency;
            button.classList.toggle('is-selected', isSelected);
            button.setAttribute('aria-pressed', String(isSelected));
        });
    }

    ['rooms', 'bedrooms', 'bathrooms'].forEach((groupName) => {
        const requestedValue = heroSearchParams.get(groupName);
        if (!requestedValue) {
            return;
        }
        roomFilterButtons
            .filter((button) => button.dataset.sidebarRoomGroup === groupName)
            .forEach((button) => {
                const isSelected = button.dataset.sidebarRoomValue === requestedValue;
                button.classList.toggle('is-selected', isSelected);
                button.setAttribute('aria-pressed', String(isSelected));
            });
    });

    const requestedTypes = heroSearchParams.getAll('type').map(normalizeSearchValue);
    propertyTypeFilters.forEach((checkbox) => {
        const propertyType = checkbox.dataset.filterType;
        if (!(checkbox instanceof HTMLInputElement) || !propertyType) {
            return;
        }
        const normalizedType = normalizeSearchValue(propertyType);
        checkbox.checked = requestedTypes.some((type) =>
            normalizedType === type || normalizedType.startsWith(type)
        );
    });

    if (creditFilterCheckbox instanceof HTMLInputElement) {
        creditFilterCheckbox.checked = heroSearchParams.get('aptCredit') === 'true';
    }
    if (temporaryFilterCheckbox instanceof HTMLInputElement) {
        temporaryFilterCheckbox.checked = heroSearchParams.get('temporary') === 'true';
    }

    const requestedSurfaceType = heroSearchParams.get('surfaceType');
    if (requestedSurfaceType) {
        surfaceTypeInputs.forEach((input) => {
            input.checked = input.value === requestedSurfaceType;
        });
    }

    const updateResponsiveSidebar = () => {
        if (!(sidebarContainer instanceof HTMLElement) || !(mobileFilterToggle instanceof HTMLButtonElement)) {
            return;
        }

        const isMobile = mobileBuyFilterQuery.matches;
        sidebarContainer.classList.toggle('is-collapsed', isMobile);
        mobileFilterToggle.setAttribute('aria-expanded', String(!isMobile));
        if (mobileFilterToggleLabel instanceof HTMLElement) {
            mobileFilterToggleLabel.textContent = isMobile ? 'Mostrar filtros' : 'Ocultar filtros';
        }

        accordionButtons.forEach((button) => {
            const list = document.getElementById(button.getAttribute('aria-controls'));
            if (!list) {
                return;
            }

            button.setAttribute('aria-expanded', String(!isMobile));
            list.hidden = isMobile;
        });
    };

    if (mobileFilterToggle instanceof HTMLButtonElement) {
        mobileFilterToggle.addEventListener('click', () => {
            if (!(sidebarContainer instanceof HTMLElement)) {
                return;
            }

            const isExpanded = mobileFilterToggle.getAttribute('aria-expanded') === 'true';
            sidebarContainer.classList.toggle('is-collapsed', isExpanded);
            mobileFilterToggle.setAttribute('aria-expanded', String(!isExpanded));
            if (mobileFilterToggleLabel instanceof HTMLElement) {
                mobileFilterToggleLabel.textContent = isExpanded ? 'Mostrar filtros' : 'Ocultar filtros';
            }
        });
    }

    mobileBuyFilterQuery.addEventListener('change', updateResponsiveSidebar);
    updateResponsiveSidebar();

    const getSelectedRoomValue = (groupName) => {
        const selectedButton = roomFilterButtons.find((button) => (
            button.dataset.sidebarRoomGroup === groupName && button.classList.contains('is-selected')
        ));
        return selectedButton ? selectedButton.dataset.sidebarRoomValue : 'any';
    };

    const matchesCount = (value, selectedValue) => {
        if (selectedValue === 'any') {
            return true;
        }

        const count = Number(value);
        if (!Number.isFinite(count)) {
            return false;
        }
        return selectedValue === '5+' ? count >= 5 : count === Number(selectedValue);
    };

    const applyBuyFilters = () => {
        const selectedCategories = propertyTypeFilters
            .filter((checkbox) => checkbox instanceof HTMLInputElement && checkbox.checked && checkbox.dataset.filterCategory)
            .map((checkbox) => normalizeSearchValue(checkbox.dataset.filterCategory));
        const selectedTypes = propertyTypeFilters
            .filter((checkbox) => checkbox instanceof HTMLInputElement && checkbox.checked && checkbox.dataset.filterType)
            .map((checkbox) => normalizeSearchValue(checkbox.dataset.filterType));
        const hasTypeFilter = selectedCategories.length > 0 || selectedTypes.length > 0;
        const minPriceValue = document.querySelector('[data-sidebar-filter="price-min"]')?.value || '';
        const maxPriceValue = document.querySelector('[data-sidebar-filter="price-max"]')?.value || '';
        const minPrice = Number(minPriceValue);
        const maxPrice = Number(maxPriceValue);
        const hasPriceFilter = Boolean(minPriceValue || maxPriceValue);
        const selectedCurrency = currencyButtons.find((button) => button.classList.contains('is-selected'))?.dataset.sidebarCurrency || 'USD';
        const selectedRooms = getSelectedRoomValue('rooms');
        const selectedBedrooms = getSelectedRoomValue('bedrooms');
        const selectedBathrooms = getSelectedRoomValue('bathrooms');
        const garageFilter = document.querySelector('[data-sidebar-filter="garages"]')?.value || '';
        const poolFilter = document.querySelector('[data-sidebar-filter="pool"]')?.value || '';
        const petsFilter = document.querySelector('[data-sidebar-filter="pets"]')?.value || '';
        const surfaceMinValue = document.querySelector('[data-sidebar-filter="surface-min"]')?.value || '';
        const surfaceMaxValue = document.querySelector('[data-sidebar-filter="surface-max"]')?.value || '';
        const surfaceType = surfaceTypeInputs.find((input) => input.checked)?.value || 'covered';
        const hasCreditFilter = creditFilterCheckbox instanceof HTMLInputElement && creditFilterCheckbox.checked;
        const hasTemporaryFilter = temporaryFilterCheckbox instanceof HTMLInputElement && temporaryFilterCheckbox.checked;
        let visibleCount = 0;

        propertyCards.forEach((card) => {
            const matchesPropertyType = !hasTypeFilter
                || selectedCategories.includes(normalizeSearchValue(card.dataset.propertyCategory))
                || selectedTypes.includes(normalizeSearchValue(card.dataset.propertyType));
            const price = Number(card.dataset.price);
            const matchesPrice = !hasPriceFilter || (
                card.dataset.currency === selectedCurrency
                && card.dataset.price !== ''
                && Number.isFinite(price)
                && (!minPriceValue || price >= minPrice)
                && (!maxPriceValue || price <= maxPrice)
            );
            const matchesRooms = matchesCount(card.dataset.rooms, selectedRooms)
                && matchesCount(card.dataset.bedrooms, selectedBedrooms)
                && matchesCount(card.dataset.bathrooms, selectedBathrooms);
            const matchesGarages = !garageFilter || Number(card.dataset.garages) >= Number(garageFilter);
            const matchesPool = !poolFilter || card.dataset.pool === poolFilter;
            const matchesPets = !petsFilter || card.dataset.pets === petsFilter;
            const surfaceValue = card.dataset[surfaceType === 'total' ? 'surfaceTotal' : 'surfaceCovered'];
            const surface = Number(surfaceValue);
            const hasSurfaceFilter = Boolean(surfaceMinValue || surfaceMaxValue);
            const matchesSurface = !hasSurfaceFilter || (
                surfaceValue !== '' && Number.isFinite(surface)
                && (!surfaceMinValue || surface >= Number(surfaceMinValue))
                && (!surfaceMaxValue || surface <= Number(surfaceMaxValue))
            );
            const searchableText = normalizeSearchValue(`${card.dataset.propertyLocation} ${card.dataset.propertyTitle}`);
            const matchesLocation = !listingSearchLocation || searchableText.includes(listingSearchLocation);
            const matchesCredit = !hasCreditFilter || card.dataset.aptCredit === 'yes';
            const matchesTemporary = !hasTemporaryFilter || card.dataset.temporary === 'yes';
            const isVisible = matchesPropertyType
                && matchesPrice
                && matchesRooms
                && matchesGarages
                && matchesPool
                && matchesPets
                && matchesSurface
                && matchesLocation
                && matchesCredit
                && matchesTemporary;
            card.hidden = !isVisible;
            visibleCount += Number(isVisible);
        });

        propertyGroups.forEach((group) => {
            group.hidden = !group.querySelector('.recent-card:not([hidden])');
        });

        buyResultsCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'propiedad' : 'propiedades'}`;
        buyEmptyState.hidden = visibleCount > 0;
    };

    propertyTypeFilters.forEach((checkbox) => checkbox.addEventListener('change', applyBuyFilters));
    [creditFilterCheckbox, temporaryFilterCheckbox].forEach((checkbox) => {
        if (checkbox instanceof HTMLInputElement) {
            checkbox.addEventListener('change', applyBuyFilters);
        }
    });

    accordionButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const list = document.getElementById(button.getAttribute('aria-controls'));
            if (!list) {
                return;
            }

            const isExpanded = button.getAttribute('aria-expanded') === 'true';
            button.setAttribute('aria-expanded', String(!isExpanded));
            list.hidden = isExpanded;
        });
    });

    currencyButtons.forEach((button) => {
        button.addEventListener('click', () => {
            currencyButtons.forEach((currencyButton) => {
                const isSelected = currencyButton === button;
                currencyButton.classList.toggle('is-selected', isSelected);
                currencyButton.setAttribute('aria-pressed', String(isSelected));
            });
            applyBuyFilters();
        });
    });

    roomFilterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            roomFilterButtons
                .filter((roomButton) => roomButton.dataset.sidebarRoomGroup === button.dataset.sidebarRoomGroup)
                .forEach((roomButton) => {
                    const isSelected = roomButton === button;
                    roomButton.classList.toggle('is-selected', isSelected);
                    roomButton.setAttribute('aria-pressed', String(isSelected));
                });
            applyBuyFilters();
        });
    });

    sidebarSelects.forEach((field) => {
        field.addEventListener('change', applyBuyFilters);
        if (field.type === 'number') {
            field.addEventListener('input', applyBuyFilters);
        }
    });
    surfaceTypeInputs.forEach((input) => input.addEventListener('change', applyBuyFilters));

    if (resetFilterButton instanceof HTMLButtonElement) {
        resetFilterButton.addEventListener('click', () => {
            listingSearchLocation = '';
            propertyTypeFilters.forEach((checkbox) => {
                if (checkbox instanceof HTMLInputElement) {
                    checkbox.checked = false;
                }
            });
            sidebarSelects.forEach((field) => {
                field.value = '';
            });
            currencyButtons.forEach((button) => {
                const isSelected = button.dataset.sidebarCurrency === 'USD';
                button.classList.toggle('is-selected', isSelected);
                button.setAttribute('aria-pressed', String(isSelected));
            });
            roomFilterButtons.forEach((button) => {
                const isSelected = button.dataset.sidebarRoomValue === 'any';
                button.classList.toggle('is-selected', isSelected);
                button.setAttribute('aria-pressed', String(isSelected));
            });
            surfaceTypeInputs.forEach((input) => {
                input.checked = input.value === 'covered';
            });
            [creditFilterCheckbox, temporaryFilterCheckbox].forEach((checkbox) => {
                if (checkbox instanceof HTMLInputElement) {
                    checkbox.checked = false;
                }
            });
            applyBuyFilters();
        });
    }

    applyBuyFilters();
    })();
}

const propertyMainImage = document.querySelector('#property-main-image');
const propertyThumbnails = Array.from(document.querySelectorAll('.property-thumbnail'));
const propertyImageDialog = document.querySelector('[data-property-image-dialog]');
const propertyImageDialogImage = propertyImageDialog?.querySelector('[data-property-image-dialog-image]');
const propertyImageDialogClose = propertyImageDialog?.querySelector('.property-image-dialog-close');

if (
    propertyMainImage instanceof HTMLImageElement
    && propertyImageDialog instanceof HTMLDialogElement
    && propertyImageDialogImage instanceof HTMLImageElement
    && propertyImageDialogClose instanceof HTMLButtonElement
) {
    propertyMainImage.closest('.property-image-expand')?.addEventListener('click', () => {
        propertyImageDialogImage.src = propertyMainImage.currentSrc || propertyMainImage.src;
        propertyImageDialogImage.alt = propertyMainImage.alt;
        propertyImageDialog.showModal();
    });

    propertyImageDialogClose.addEventListener('click', () => propertyImageDialog.close());
    propertyImageDialog.addEventListener('click', (event) => {
        if (event.target === propertyImageDialog) {
            propertyImageDialog.close();
        }
    });
}

if (propertyMainImage instanceof HTMLImageElement && propertyThumbnails.length > 0) {
    propertyThumbnails.forEach((thumbnail) => {
        thumbnail.addEventListener('click', () => {
            propertyMainImage.src = thumbnail.dataset.image || propertyMainImage.src;
            propertyThumbnails.forEach((item) => {
                const isActive = item === thumbnail;
                item.classList.toggle('is-active', isActive);
                if (isActive) {
                    item.setAttribute('aria-current', 'true');
                } else {
                    item.removeAttribute('aria-current');
                }
            });
        });
    });
}

const propertyContactForm = document.querySelector('.property-contact-form');

if (propertyContactForm instanceof HTMLFormElement) {
    propertyContactForm.addEventListener('submit', (event) => {
        event.preventDefault();

        if (!propertyContactForm.checkValidity()) {
            propertyContactForm.reportValidity();
            return;
        }

        const status = propertyContactForm.querySelector('.property-contact-status');
        if (status instanceof HTMLElement) {
            status.textContent = 'Gracias por tu consulta. Nos pondremos en contacto.';
        }
        propertyContactForm.reset();
    });
}

function renderPropertyDetails(property) {
    const title = document.querySelector('.property-detail-title');
    const operationLabel = document.querySelector('.property-detail-heading .property-detail-eyebrow');
    const value = document.querySelector('.property-value');
    const summary = document.querySelector('.property-description');
    const characteristics = document.querySelector('.property-caracteristics-main');
    const mainImage = document.querySelector('#property-main-image');
    const description = document.querySelector('.property-description-text');
    const descriptionDetails = document.querySelector('.property-description-details');

    if (
        !(title instanceof HTMLElement)
        || !(operationLabel instanceof HTMLElement)
        || !(value instanceof HTMLElement)
        || !(summary instanceof HTMLElement)
        || !(characteristics instanceof HTMLElement)
        || !(mainImage instanceof HTMLImageElement)
        || !(description instanceof HTMLElement)
        || !(descriptionDetails instanceof HTMLElement)
    ) {
        throw new Error('No se encontró el contenido necesario para mostrar el detalle de la propiedad.');
    }

    const propertyDetails = typeof property.details === 'string' ? property.details : '';
    const detailItems = propertyDetails.split('·').map((item) => item.trim()).filter(Boolean);
    const operationName = property.operation === 'rent' ? 'Alquiler' : 'Venta';
    const surfaces = getPropertySurfaces(property);
    const surfaceCovered = getSurfaceValue(property.surface_covered);
    const propertyDescription = property.description
        || `${property.title} en ${property.location}. ${propertyDetails} Consultanos para recibir más información.`;

    title.textContent = property.title;
    operationLabel.textContent = `Propiedad en ${operationName.toLowerCase()}`;
    value.textContent = property.price;
    summary.textContent = propertyDetails;
    description.textContent = propertyDescription;
    mainImage.src = getPropertyPrimaryImageUrl(property, 'https://placehold.co/1200x900');
    mainImage.alt = `${property.title} en ${property.location}`;

    const propertyMap = document.querySelector('[data-property-map]');
    const propertyMapAddress = document.querySelector('[data-property-map-address]');
    const propertyMapFrame = document.querySelector('[data-property-map-frame]');
    if (
        propertyMap instanceof HTMLElement
        && propertyMapAddress instanceof HTMLElement
        && propertyMapFrame instanceof HTMLIFrameElement
    ) {
        const mapAddress = typeof property.map_address === 'string' ? property.map_address.trim() : '';
        const mapLocation = mapAddress
            || (typeof property.location === 'string' ? property.location.trim() : '');
        propertyMap.hidden = !mapLocation;
        if (mapLocation) {
            propertyMapAddress.textContent = mapLocation;
            propertyMapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(mapLocation)}&z=15&output=embed`;
        } else {
            propertyMapFrame.removeAttribute('src');
        }
    }

    characteristics.replaceChildren(...detailItems.map((item) => {
        const listItem = document.createElement('li');
        const label = document.createElement('span');
        listItem.className = 'caracteristic-list-item';
        label.textContent = item;
        listItem.appendChild(label);
        return listItem;
    }));

    const images = Array.isArray(property.property_images) ? [...property.property_images] : [];
    images.sort((first, second) => first.sort_order - second.sort_order);
    const thumbnailContainer = document.querySelector('.thumbnail-container');
    const thumbnailGallery = document.querySelector('.thumbnail-gallery');
    if (thumbnailContainer instanceof HTMLElement && thumbnailGallery instanceof HTMLElement) {
        thumbnailGallery.replaceChildren();
        thumbnailContainer.hidden = images.length === 0;
        images.forEach((image, index) => {
            const imageUrl = getPropertyImagePublicUrl(image.storage_path);
            const thumbnail = document.createElement('button');
            const thumbnailImage = document.createElement('img');
            thumbnail.type = 'button';
            thumbnail.className = `property-thumbnail${index === 0 ? ' is-active' : ''}`;
            thumbnail.dataset.image = imageUrl;
            thumbnail.setAttribute('aria-label', `Ver imagen ${index + 1}`);
            if (index === 0) {
                thumbnail.setAttribute('aria-current', 'true');
            }
            thumbnailImage.src = imageUrl;
            thumbnailImage.alt = image.alt_text || `Vista ${index + 1} de ${property.title}`;
            thumbnail.appendChild(thumbnailImage);
            thumbnail.addEventListener('click', () => {
                mainImage.src = imageUrl;
                thumbnailGallery.querySelectorAll('.property-thumbnail').forEach((item) => {
                    const isActive = item === thumbnail;
                    item.classList.toggle('is-active', isActive);
                    if (isActive) {
                        item.setAttribute('aria-current', 'true');
                    } else {
                        item.removeAttribute('aria-current');
                    }
                });
            });
            thumbnailGallery.appendChild(thumbnail);
        });
    }

    const publishDate = document.querySelector('.property-publish-date');
    if (publishDate instanceof HTMLElement) {
        const createdAt = new Date(property.created_at);
        publishDate.textContent = Number.isNaN(createdAt.getTime())
            ? ''
            : `Publicada: ${new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(createdAt)}`;
        publishDate.hidden = Number.isNaN(createdAt.getTime());
    }

    const propertyCode = document.querySelector('.property-code');
    if (propertyCode instanceof HTMLElement) {
        propertyCode.textContent = `${property.category} · ${property.id.slice(0, 8).toUpperCase()}`;
    }

    const descriptionValues = Array.from(descriptionDetails.querySelectorAll('strong'));
    if (descriptionValues.length >= 4) {
        descriptionValues[0].textContent = property.type;
        descriptionValues[1].textContent = operationName;
        descriptionValues[2].textContent = surfaces.total === null
            ? 'No especificada'
            : `${formatSurfaceValue(surfaces.total)} m²`;
        descriptionValues[3].textContent = surfaceCovered === null
            ? 'No especificada'
            : `${formatSurfaceValue(surfaceCovered)} m²`;
    }

    const imageTag = document.querySelector('.image-tag');
    if (imageTag instanceof HTMLElement) {
        imageTag.hidden = true;
    }

    const amenities = document.querySelector('.amenities-container');
    const amenityCards = amenities?.querySelector('.amenity-cards');
    const amenityNames = Array.isArray(property.amenities)
        ? property.amenities.filter((amenity) => typeof amenity === 'string' && amenity.trim())
        : [];
    if (amenities instanceof HTMLElement && amenityCards instanceof HTMLElement) {
        amenities.hidden = amenityNames.length === 0;
        const card = document.createElement('div');
        const heading = document.createElement('h4');
        const tags = document.createElement('div');
        card.className = 'card';
        heading.className = 'amenity-title';
        heading.textContent = 'Amenities y equipamiento';
        tags.className = 'amenity-card-tags';
        amenityNames.forEach((amenity) => {
            const tag = document.createElement('p');
            const check = document.createElement('span');
            check.textContent = '✓';
            tag.className = 'amenity-tag';
            tag.append(check, document.createTextNode(` ${amenity.trim()}`));
            tags.appendChild(tag);
        });
        card.append(heading, tags);
        amenityCards.replaceChildren(card);
    }
}

const relatedPropertiesContainer = document.querySelector('[data-related-properties]');
const relatedPropertiesStatus = document.querySelector('[data-related-properties-status]');
const propertyDetailStatus = document.querySelector('[data-property-detail-status]');
const propertyDetailParams = new URLSearchParams(window.location.search);
const hasPropertySelection = propertyDetailParams.has('id');
const selectedPropertyId = propertyDetailParams.get('id');

if (relatedPropertiesContainer instanceof HTMLElement && relatedPropertiesStatus instanceof HTMLElement) {
    (async () => {
        try {
            const limit = Number.parseInt(relatedPropertiesContainer.dataset.limit || '', 10);
            if (!Number.isInteger(limit) || limit < 1) {
                throw new Error('La cantidad de propiedades recomendadas no es válida.');
            }

            let selectedProperty = null;
            if (hasPropertySelection) {
                if (!selectedPropertyId) {
                    throw new Error('Falta el identificador de la propiedad solicitada.');
                }

                const property = await window.propertyApi.getProperty(selectedPropertyId);
                selectedProperty = property;
                renderPropertyDetails(property);
                relatedPropertiesContainer.dataset.operation = property.operation;
                relatedPropertiesContainer.dataset.category = property.category;
                relatedPropertiesContainer.dataset.location = property.location;
            }

            const operation = selectedProperty?.operation || relatedPropertiesContainer.dataset.operation;
            const category = selectedProperty?.category || relatedPropertiesContainer.dataset.category;
            const selectedLocation = selectedProperty?.location || relatedPropertiesContainer.dataset.location || '';
            if (!['sale', 'rent'].includes(operation) || !category) {
                throw new Error('La referencia de las propiedades recomendadas no es válida.');
            }

            const candidates = await window.propertyApi.getProperties({
                operation,
                excludeId: selectedProperty?.id
            });
            if (!Array.isArray(candidates)) {
                throw new Error('La API devolvió recomendaciones no válidas.');
            }

            const normalizedLocation = selectedLocation.toLocaleLowerCase('es-AR');
            const isSameLocation = (property) =>
                normalizedLocation && property.location?.toLocaleLowerCase('es-AR').includes(normalizedLocation);
            const recommended = [
                ...candidates.filter((property) => property.category === category && isSameLocation(property)),
                ...candidates.filter((property) => property.category === category && !isSameLocation(property)),
                ...candidates.filter((property) => property.category !== category && isSameLocation(property)),
                ...candidates.filter((property) => property.category !== category && !isSameLocation(property))
            ].slice(0, limit);

            if (recommended.length === 0) {
                relatedPropertiesStatus.textContent = 'No hay propiedades recomendadas disponibles.';
                return;
            }

            const cards = recommended.map((property) => {
                const card = document.createElement('a');
                const type = document.createElement('p');
                const image = document.createElement('img');
                const content = document.createElement('div');
                const price = document.createElement('h4');
                const title = document.createElement('h5');
                const propertyLocation = document.createElement('p');
                const details = document.createElement('p');
                const badges = createPropertyBadges(property);

                card.className = 'recent-card recent-card-link';
                card.href = getPropertyDetailsUrl(property.id);
                card.setAttribute('aria-label', `Ver propiedad: ${property.title}`);
                type.className = 'property-tag';
                type.textContent = property.type;
                image.src = getPropertyPrimaryImageUrl(property);
                image.alt = `${property.type} recomendado en ${property.location}`;
                image.loading = 'lazy';
                content.className = 'card-data';
                price.className = 'property-price';
                price.textContent = property.price;
                title.className = 'property-title';
                title.textContent = property.title;
                propertyLocation.className = 'property-location';
                propertyLocation.textContent = property.location;
                details.className = 'property-caracteristics';
                details.textContent = property.details || '';
                content.append(price, title, propertyLocation, details);
                appendPropertySurfaceSummary(content, property);
                card.append(type, image);
                if (badges) {
                    card.appendChild(badges);
                }
                card.appendChild(content);

                return card;
            });

            relatedPropertiesContainer.replaceChildren(...cards);
            relatedPropertiesStatus.hidden = true;
        } catch (error) {
            console.error('No se pudieron cargar las propiedades solicitadas.', error);
            if (hasPropertySelection) {
                if (propertyDetailStatus instanceof HTMLElement) {
                    propertyDetailStatus.textContent = 'No se pudo cargar la propiedad solicitada.';
                    propertyDetailStatus.hidden = false;
                }
                document.body.classList.add('property-detail-load-error');
            } else {
                relatedPropertiesStatus.textContent = 'No se pudieron cargar las propiedades recomendadas.';
            }
        }
    })();
}