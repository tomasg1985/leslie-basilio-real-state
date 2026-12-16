const loginPanel = document.querySelector('[data-login-panel]');
const loginForm = document.querySelector('[data-login-form]');
const loginStatus = document.querySelector('[data-login-status]');
const dashboard = document.querySelector('[data-dashboard]');
const adminStatus = document.querySelector('[data-admin-status]');
const propertyForm = document.querySelector('[data-property-form]');
const propertyList = document.querySelector('[data-property-list]');
const existingImages = document.querySelector('[data-existing-images]');
const formHeading = document.querySelector('[data-form-heading]');
const importButton = document.querySelector('[data-import-properties]');
const newPropertyButton = document.querySelector('[data-new-property]');
const cancelEditButton = document.querySelector('[data-cancel-edit]');
const logoutButton = document.querySelector('[data-logout]');

let supabase;
let currentImages = [];
let propertySaveInProgress = false;

const availabilityLabels = {
    available: 'Disponible',
    reserved: 'Reservada',
    sold: 'Vendida',
    rented: 'Alquilada'
};

function showMessage(element, message, isSuccess = false) {
    if (!(element instanceof HTMLElement)) {
        return;
    }

    element.textContent = message;
    element.classList.toggle('is-success', isSuccess);
}

function getErrorMessage(error) {
    const message = error instanceof Error ? error.message : String(error?.message || error);
    return message.toLowerCase().includes('row-level security')
        ? `${message} Verificá que esta cuenta esté autorizada en public.admin_users.`
        : message;
}

function getOptionalSurface(value, name) {
    const rawValue = String(value || '').trim();
    if (!rawValue) {
        return null;
    }

    const surface = Number(rawValue);
    if (!Number.isFinite(surface) || surface < 0) {
        throw new Error(`${name} debe ser un número mayor o igual a cero.`);
    }
    return surface;
}

function updateDashboardStats(properties) {
    const counts = {
        total: properties.length,
        published: properties.filter((property) => property.status === 'published').length,
        drafts: properties.filter((property) => property.status === 'draft').length,
        images: properties.reduce(
            (total, property) => total + (Array.isArray(property.property_images) ? property.property_images.length : 0),
            0
        )
    };

    Object.entries(counts).forEach(([key, count]) => {
        const element = document.querySelector(`[data-stat-${key}]`);
        if (element instanceof HTMLElement) {
            element.textContent = String(count);
        }
    });
}

function showLogin() {
    if (loginPanel instanceof HTMLElement) {
        loginPanel.hidden = false;
    }
    if (dashboard instanceof HTMLElement) {
        dashboard.hidden = true;
    }
}

function showDashboard() {
    if (loginPanel instanceof HTMLElement) {
        loginPanel.hidden = true;
    }
    if (dashboard instanceof HTMLElement) {
        dashboard.hidden = false;
    }
}

function clearPropertyForm() {
    if (!(propertyForm instanceof HTMLFormElement)) {
        return;
    }

    propertyForm.reset();
    propertyForm.elements.namedItem('id').value = '';
    currentImages = [];
    renderExistingImages();
    if (formHeading instanceof HTMLElement) {
        formHeading.textContent = 'Nueva propiedad';
    }
}

function renderExistingImages() {
    if (!(existingImages instanceof HTMLElement) || !supabase) {
        return;
    }

    existingImages.replaceChildren(...currentImages.map((image) => {
        const container = document.createElement('div');
        const preview = document.createElement('img');
        const removeButton = document.createElement('button');
        const { data } = supabase.storage.from('property-images').getPublicUrl(image.storage_path);
        container.className = 'existing-image';
        preview.src = data.publicUrl;
        preview.alt = image.alt_text || 'Foto de la propiedad';
        removeButton.type = 'button';
        removeButton.textContent = 'Eliminar foto';
        removeButton.addEventListener('click', () => removePropertyImage(image));
        container.append(preview, removeButton);
        return container;
    }));
}

function fillPropertyForm(property) {
    if (!(propertyForm instanceof HTMLFormElement)) {
        return;
    }

    propertyForm.elements.namedItem('id').value = property.id;
    propertyForm.elements.namedItem('operation').value = property.operation;
    propertyForm.elements.namedItem('status').value = property.status;
    propertyForm.elements.namedItem('availability_status').value = property.availability_status || 'available';
    propertyForm.elements.namedItem('apt_credit').checked = property.apt_credit === true;
    propertyForm.elements.namedItem('is_temporary').checked = property.is_temporary === true;
    propertyForm.elements.namedItem('is_revalued').checked = property.is_revalued === true;
    propertyForm.elements.namedItem('category').value = property.category;
    propertyForm.elements.namedItem('type').value = property.type;
    propertyForm.elements.namedItem('title').value = property.title;
    const price = String(property.price || '');
    const legacyCurrency = /^(?:ARS|pesos?)\b/i.test(price) ? 'ARS' : 'USD';
    propertyForm.elements.namedItem('price_currency').value = property.price_currency || legacyCurrency;
    propertyForm.elements.namedItem('price_amount').value = price.replace(/^(?:USD|ARS|U\$S|pesos?)\s*/i, '');
    propertyForm.elements.namedItem('location').value = property.location;
    propertyForm.elements.namedItem('map_address').value = property.map_address || '';
    const legacySurface = typeof property.details === 'string'
        ? property.details.match(/([\d.]+)\s*m²/i)
        : null;
    propertyForm.elements.namedItem('surface_total').value = property.surface_total
        ?? (legacySurface ? Number(legacySurface[1].replace(/\./g, '')) : '');
    propertyForm.elements.namedItem('surface_covered').value = property.surface_covered ?? '';
    propertyForm.elements.namedItem('details').value = property.details || '';
    propertyForm.elements.namedItem('description').value = property.description || '';
    propertyForm.elements.namedItem('amenities').value = Array.isArray(property.amenities)
        ? property.amenities.join('\n')
        : '';
    propertyForm.elements.namedItem('photos').value = '';
    currentImages = Array.isArray(property.property_images) ? [...property.property_images] : [];
    currentImages.sort((first, second) => first.sort_order - second.sort_order);
    renderExistingImages();
    if (formHeading instanceof HTMLElement) {
        formHeading.textContent = 'Editar propiedad';
    }
}

async function loadProperties() {
    if (!(propertyList instanceof HTMLElement) || !supabase) {
        return;
    }

    const data = await window.propertyApi.getProperties({
        admin: true,
        order: 'updated_at.desc'
    });
    if (!Array.isArray(data)) {
        throw new Error('La API devolvió una lista de propiedades no válida.');
    }

    updateDashboardStats(data);
    propertyList.replaceChildren();
    if (data.length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.textContent = 'Todavía no hay propiedades. Podés importar los datos actuales o crear una nueva.';
        propertyList.appendChild(emptyItem);
        return;
    }

    data.forEach((property) => {
        const item = document.createElement('li');
        const selectButton = document.createElement('button');
        const title = document.createElement('strong');
        const meta = document.createElement('span');
        const deleteButton = document.createElement('button');
        item.className = 'property-list-item';
        selectButton.type = 'button';
        selectButton.className = 'property-list-select';
        title.textContent = property.title;
        const availability = availabilityLabels[property.availability_status] || availabilityLabels.available;
        meta.textContent = `${property.operation === 'rent' ? 'Alquiler' : 'Venta'} · ${property.status} · ${availability} · ${property.price}`;
        selectButton.append(title, meta);
        selectButton.addEventListener('click', () => fillPropertyForm(property));
        deleteButton.type = 'button';
        deleteButton.className = 'button button-danger';
        deleteButton.textContent = 'Eliminar';
        deleteButton.setAttribute('aria-label', `Eliminar ${property.title}`);
        deleteButton.addEventListener('click', () => deleteProperty(property));
        item.append(selectButton, deleteButton);
        propertyList.appendChild(item);
    });
}

async function uploadPropertyImages(propertyId, files, startingOrder) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxFileSize = 10 * 1024 * 1024;
    const selectedFiles = Array.from(files);

    for (const file of selectedFiles) {
        if (!allowedTypes.includes(file.type) || file.size > maxFileSize) {
            throw new Error(`${file.name}: formato no permitido o supera el límite de 10 MB.`);
        }
    }

    for (const [index, file] of selectedFiles.entries()) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        const storagePath = `${propertyId}/${crypto.randomUUID()}-${safeName}`;
        const storage = supabase.storage.from('property-images');
        const { error: uploadError } = await storage.upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false
        });

        if (uploadError) {
            throw uploadError;
        }

        try {
            await window.propertyApi.createImage({
                property_id: propertyId,
                storage_path: storagePath,
                alt_text: file.name,
                sort_order: startingOrder + index
            });
        } catch (error) {
            const { error: cleanupError } = await storage.remove([storagePath]);
            if (cleanupError) {
                console.error('No se pudo retirar una foto sin registro.', cleanupError);
            }
            throw error;
        }
    }
}

async function removePropertyImage(image) {
    if (!window.confirm('¿Eliminar esta foto de la propiedad?')) {
        return;
    }

    try {
        await window.propertyApi.deleteImage(image.id);

        const { error: storageError } = await supabase
            .storage
            .from('property-images')
            .remove([image.storage_path]);
        if (storageError) {
            throw new Error(`El registro se eliminó, pero no se pudo borrar el archivo: ${storageError.message}`);
        }

        currentImages = currentImages.filter((item) => item.id !== image.id);
        renderExistingImages();
        showMessage(adminStatus, 'Foto eliminada.', true);
    } catch (error) {
        showMessage(adminStatus, `No se pudo completar la eliminación de la foto: ${getErrorMessage(error)}`);
    }
}

async function deleteProperty(property) {
    if (!window.confirm(`¿Eliminar la propiedad "${property.title}" y sus fotos?`)) {
        return;
    }

    try {
        await window.propertyApi.deleteProperty(property.id);

        const paths = (property.property_images || []).map((image) => image.storage_path);
        if (paths.length > 0) {
            const { error: storageError } = await supabase.storage
                .from('property-images')
                .remove(paths);
            if (storageError) {
                showMessage(adminStatus, `La propiedad se eliminó, pero quedaron fotos en Storage: ${storageError.message}`);
                await loadProperties();
                return;
            }
        }

        if (propertyForm instanceof HTMLFormElement && propertyForm.elements.namedItem('id').value === property.id) {
            clearPropertyForm();
        }
        await loadProperties();
        showMessage(adminStatus, 'Propiedad eliminada.', true);
    } catch (error) {
        showMessage(adminStatus, `No se pudo eliminar la propiedad: ${getErrorMessage(error)}`);
    }
}

async function importCurrentProperties() {
    if (!window.confirm('Se agregarán las propiedades de venta y alquiler que todavía no existan. ¿Continuar?')) {
        return;
    }

    try {
        const [saleResponse, rentResponse] = await Promise.all([
            fetch('../properties-sale.json'),
            fetch('../properties-rent.json')
        ]);
        if (!saleResponse.ok || !rentResponse.ok) {
            throw new Error('No se pudieron leer los archivos de propiedades actuales.');
        }

        const datasets = [
            { operation: 'sale', groups: await saleResponse.json() },
            { operation: 'rent', groups: await rentResponse.json() }
        ];
        const rows = [];
        datasets.forEach(({ operation, groups }) => {
            if (!Array.isArray(groups)) {
                throw new Error('Los archivos de propiedades no tienen el formato esperado.');
            }
            groups.forEach((group) => {
                if (!group || typeof group.category !== 'string' || !Array.isArray(group.properties)) {
                    throw new Error('Una categoría de propiedades no tiene el formato esperado.');
                }
                group.properties.forEach((property) => {
                    if (!property.title || !property.type || !property.price || !property.location) {
                        throw new Error(`Hay una propiedad incompleta en la categoría ${group.category}.`);
                    }
                    const details = typeof property.details === 'string' ? property.details : '';
                    const legacySurface = details.match(/([\d.]+)\s*m²/i);
                    rows.push({
                        operation,
                        category: group.category,
                        type: String(property.type),
                        title: String(property.title),
                        description: '',
                        price: String(property.price),
                        location: String(property.location),
                        surface_total: legacySurface ? Number(legacySurface[1].replace(/\./g, '')) : null,
                        surface_covered: null,
                        details,
                        amenities: [],
                        apt_credit: false,
                        is_temporary: false,
                        availability_status: 'available',
                        price_currency: /^(?:ARS|pesos?)\b/i.test(String(property.price)) ? 'ARS' : 'USD',
                        is_revalued: false,
                        map_address: '',
                        status: 'published'
                    });
                });
            });
        });

        await window.propertyApi.importProperties(rows);

        await loadProperties();
        showMessage(adminStatus, `Importación completada: ${rows.length} propiedades procesadas.`, true);
    } catch (error) {
        showMessage(adminStatus, `No se pudieron importar las propiedades: ${getErrorMessage(error)}`);
    }
}

if (loginForm instanceof HTMLFormElement) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showMessage(loginStatus, '');

        try {
            supabase = await window.supabaseClientReady;
            const formData = new FormData(loginForm);
            const { error } = await supabase.auth.signInWithPassword({
                email: String(formData.get('email') || ''),
                password: String(formData.get('password') || '')
            });
            if (error) {
                throw error;
            }

            showDashboard();
            await loadProperties();
            showMessage(adminStatus, 'Sesión iniciada.', true);
        } catch (error) {
            const target = dashboard instanceof HTMLElement && !dashboard.hidden ? adminStatus : loginStatus;
            showMessage(target, `No se pudo iniciar sesión: ${getErrorMessage(error)}`);
        }
    });
}

if (propertyForm instanceof HTMLFormElement) {
    propertyForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (propertySaveInProgress) {
            return;
        }

        propertySaveInProgress = true;
        const submitButton = propertyForm.querySelector('button[type="submit"]');
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = true;
        }
        showMessage(adminStatus, 'Guardando propiedad...');
        let propertySaved = false;

        try {
            const formData = new FormData(propertyForm);
            const propertyId = String(formData.get('id') || '');
            const priceAmount = String(formData.get('price_amount') || '').trim();
            const priceCurrency = String(formData.get('price_currency'));
            const payload = {
                operation: String(formData.get('operation')),
                status: String(formData.get('status')),
                availability_status: String(formData.get('availability_status')),
                price_currency: priceCurrency,
                is_revalued: formData.get('is_revalued') === 'on',
                category: String(formData.get('category')).trim(),
                type: String(formData.get('type')).trim(),
                title: String(formData.get('title')).trim(),
                price: /^consultar$/i.test(priceAmount) ? priceAmount : `${priceCurrency} ${priceAmount}`,
                location: String(formData.get('location')).trim(),
                map_address: String(formData.get('map_address') || '').trim(),
                surface_total: getOptionalSurface(formData.get('surface_total'), 'La superficie total'),
                surface_covered: getOptionalSurface(formData.get('surface_covered'), 'La superficie cubierta'),
                details: String(formData.get('details') || '').trim(),
                description: String(formData.get('description') || '').trim(),
                apt_credit: formData.get('apt_credit') === 'on',
                is_temporary: formData.get('operation') === 'rent' && formData.get('is_temporary') === 'on',
                amenities: String(formData.get('amenities') || '')
                    .split(/\r?\n/)
                    .map((amenity) => amenity.trim())
                    .filter(Boolean)
            };
            const photos = propertyForm.elements.namedItem('photos').files;
            const savedProperty = await window.propertyApi.saveProperty(payload, propertyId);

            propertySaved = true;
            propertyForm.elements.namedItem('id').value = savedProperty.id;
            if (photos.length > 0) {
                await uploadPropertyImages(savedProperty.id, photos, currentImages.length);
            }

            await loadProperties();
            clearPropertyForm();
            showMessage(adminStatus, 'Propiedad guardada.', true);
        } catch (error) {
            const prefix = propertySaved
                ? 'Los datos de la propiedad se guardaron, pero hubo un problema con el resto del proceso:'
                : 'No se pudo guardar la propiedad:';
            showMessage(adminStatus, `${prefix} ${getErrorMessage(error)}`);
            if (propertySaved) {
                try {
                    await loadProperties();
                } catch (refreshError) {
                    showMessage(
                        adminStatus,
                        `${prefix} ${getErrorMessage(error)} No se pudo actualizar el listado: ${getErrorMessage(refreshError)}`
                    );
                }
            }
        } finally {
            propertySaveInProgress = false;
            if (submitButton instanceof HTMLButtonElement) {
                submitButton.disabled = false;
            }
        }
    });
}

if (importButton instanceof HTMLButtonElement) {
    importButton.addEventListener('click', importCurrentProperties);
}

if (newPropertyButton instanceof HTMLButtonElement) {
    newPropertyButton.addEventListener('click', () => {
        clearPropertyForm();
        showMessage(adminStatus, '');
    });
}

if (cancelEditButton instanceof HTMLButtonElement) {
    cancelEditButton.addEventListener('click', () => {
        clearPropertyForm();
        showMessage(adminStatus, '');
    });
}

if (logoutButton instanceof HTMLButtonElement) {
    logoutButton.addEventListener('click', async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) {
                throw error;
            }
            showLogin();
            showMessage(loginStatus, 'Sesión cerrada.', true);
        } catch (error) {
            showMessage(adminStatus, `No se pudo cerrar la sesión: ${getErrorMessage(error)}`);
        }
    });
}

(async () => {
    try {
        supabase = await window.supabaseClientReady;
        const { data, error } = await supabase.auth.getSession();
        if (error) {
            throw error;
        }
        if (data.session && data.session.user.is_anonymous !== true) {
            showDashboard();
            await loadProperties();
        } else {
            showLogin();
        }
    } catch (error) {
        const target = dashboard instanceof HTMLElement && !dashboard.hidden ? adminStatus : loginStatus;
        showMessage(target, `No se pudo conectar con el servicio de propiedades: ${getErrorMessage(error)}`);
    }
})();
