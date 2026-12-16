async function getAuthorizationHeaders() {
    const supabase = await window.supabaseClientReady;
    const { data, error } = await supabase.auth.getSession();
    if (error) {
        throw error;
    }

    let session = data.session;
    if (!session) {
        const { data: anonymousData, error: anonymousError } = await supabase.auth.signInAnonymously();
        if (anonymousError) {
            throw new Error(`No se pudo iniciar una sesión pública para consultar propiedades: ${anonymousError.message}`);
        }
        session = anonymousData.session;
    }

    if (!session?.access_token) {
        throw new Error('Supabase Auth no devolvió un token para consultar Neon.');
    }

    return { Authorization: `Bearer ${session.access_token}` };
}

function getDataApiUrl(path) {
    const baseUrl = window.NEON_CONFIG?.dataApiUrl;
    if (typeof baseUrl !== 'string' || !baseUrl.trim()) {
        throw new Error('Configurá la URL de Neon Data API en neon-config.js.');
    }
    if (!/^https:\/\//i.test(baseUrl)) {
        throw new Error('La URL de Neon Data API debe usar HTTPS.');
    }

    return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

async function request(path, options = {}) {
    const headers = {
        ...await getAuthorizationHeaders(),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
    };
    const response = await fetch(getDataApiUrl(path), { ...options, headers });
    const responseText = await response.text();
    let payload = null;
    if (responseText) {
        try {
            payload = JSON.parse(responseText);
        } catch {
            payload = responseText;
        }
    }

    if (!response.ok) {
        const message = payload && typeof payload === 'object'
            ? payload.message || payload.error || payload.details
            : payload;
        throw new Error(message || `La solicitud a Neon falló (${response.status}).`);
    }
    return payload;
}

function getPropertyQuery(filters = {}) {
    const query = new URLSearchParams({
        select: '*,property_images(id,storage_path,alt_text,sort_order,created_at)',
        order: filters.order || 'created_at.desc',
        'property_images.order': 'sort_order.asc,created_at.asc'
    });

    if (!filters.admin) {
        query.set('status', 'eq.published');
    }
    if (filters.id) {
        query.set('id', `eq.${filters.id}`);
    }
    if (filters.operation) {
        query.set('operation', `eq.${filters.operation}`);
    }
    if (filters.excludeId) {
        query.set('id', `not.eq.${filters.excludeId}`);
    }
    if (filters.limit !== undefined) {
        query.set('limit', String(filters.limit));
    }

    return `properties?${query.toString()}`;
}

window.propertyApi = {
    getProperties(filters = {}) {
        return request(getPropertyQuery(filters));
    },
    async getProperty(id) {
        const properties = await this.getProperties({ id, limit: 1 });
        if (!Array.isArray(properties) || properties.length === 0) {
            throw new Error('No se encontró la propiedad solicitada.');
        }
        return properties[0];
    },
    async saveProperty(property, id) {
        const query = new URLSearchParams({ select: '*' });
        const method = id ? 'PATCH' : 'POST';
        const path = id
            ? `properties?id=eq.${encodeURIComponent(id)}&${query.toString()}`
            : `properties?${query.toString()}`;
        const rows = await request(path, {
            method,
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(property)
        });
        if (!Array.isArray(rows) || !rows[0]) {
            throw new Error('Neon no devolvió la propiedad guardada.');
        }
        return rows[0];
    },
    deleteProperty(id) {
        return request(`properties?id=eq.${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Prefer: 'return=minimal' }
        });
    },
    async importProperties(rows) {
        const batchSize = 100;
        for (let index = 0; index < rows.length; index += batchSize) {
            const query = new URLSearchParams({
                on_conflict: 'operation,category,title'
            });
            await request(`properties?${query.toString()}`, {
                method: 'POST',
                headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
                body: JSON.stringify(rows.slice(index, index + batchSize))
            });
        }
    },
    createImage(image) {
        return request('property_images', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(image)
        });
    },
    deleteImage(id) {
        return request(`property_images?id=eq.${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Prefer: 'return=minimal' }
        });
    }
};
