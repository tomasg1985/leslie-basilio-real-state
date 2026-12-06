const supabaseConfig = window.SUPABASE_CONFIG;

if (
    !supabaseConfig
    || typeof supabaseConfig.url !== 'string'
    || typeof supabaseConfig.publishableKey !== 'string'
    || !supabaseConfig.url
    || !supabaseConfig.publishableKey
) {
    throw new Error('Falta configurar la URL y la clave publicable de Supabase.');
}

window.supabaseClientReady = import('https://esm.sh/@supabase/supabase-js@2')
    .then(({ createClient }) => createClient(supabaseConfig.url, supabaseConfig.publishableKey));
