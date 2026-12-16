const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const clientSource = fs.readFileSync(`${__dirname}/property-api.js`, 'utf8');

function createBrowserClient({ session, anonymousSession, responseBody = '[]' }) {
    const calls = [];
    let anonymousSignInCount = 0;
    const supabase = {
        auth: {
            getSession: async () => ({ data: { session }, error: null }),
            signInAnonymously: async () => {
                anonymousSignInCount += 1;
                return { data: { session: anonymousSession }, error: null };
            }
        }
    };
    const context = {
        URLSearchParams,
        window: {
            NEON_CONFIG: { dataApiUrl: 'https://example.apirest.neon.tech/neondb/rest/v1' },
            supabaseClientReady: Promise.resolve(supabase)
        },
        fetch: async (url, options) => {
            calls.push({ url: String(url), options });
            return {
                ok: true,
                status: 200,
                text: async () => responseBody
            };
        }
    };
    vm.runInNewContext(clientSource, context);
    return {
        calls,
        client: context.window.propertyApi,
        getAnonymousSignInCount: () => anonymousSignInCount
    };
}

test('public property listing obtains a Supabase anonymous JWT and requests published rows', async () => {
    const browser = createBrowserClient({
        session: null,
        anonymousSession: { access_token: 'anonymous-token' }
    });

    await browser.client.getProperties({ operation: 'rent', limit: 8 });

    const call = browser.calls[0];
    const url = new URL(call.url);
    assert.equal(url.pathname, '/neondb/rest/v1/properties');
    assert.equal(url.searchParams.get('status'), 'eq.published');
    assert.equal(url.searchParams.get('operation'), 'eq.rent');
    assert.equal(url.searchParams.get('limit'), '8');
    assert.equal(call.options.headers.Authorization, 'Bearer anonymous-token');
    assert.equal(browser.getAnonymousSignInCount(), 1);
});

test('admin property updates use the existing Supabase session and Neon REST endpoint', async () => {
    const browser = createBrowserClient({
        session: { access_token: 'admin-token' },
        anonymousSession: null,
        responseBody: '[{"id":"550e8400-e29b-41d4-a716-446655440000"}]'
    });
    const property = {
        operation: 'sale',
        status: 'published',
        title: 'Casa',
        surface_total: 123.5,
        surface_covered: 97.25
    };

    await browser.client.saveProperty(property, '550e8400-e29b-41d4-a716-446655440000');

    const call = browser.calls[0];
    assert.equal(call.options.method, 'PATCH');
    assert.equal(call.options.headers.Authorization, 'Bearer admin-token');
    assert.equal(call.options.headers.Prefer, 'return=representation');
    assert.deepEqual(JSON.parse(call.options.body), property);
    assert.match(call.url, /properties\?id=eq\.550e8400/);
    assert.equal(browser.getAnonymousSignInCount(), 0);
});
