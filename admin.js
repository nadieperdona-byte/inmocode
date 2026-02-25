// --- 1. CONFIGURACIÓN Y ESTADO ---
const SUPABASE_URL = "https://pzwlodbkumoeidhgzzij.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6d2xvZGJrdW1vZWlkaGd6emlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1OTcwMTksImV4cCI6MjA4NzE3MzAxOX0.pxWpiQ3-RzxmJx_XaM_SO2wiRhr0h1SQsOnweRZSygI"; 
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let fotosTemporales = [];
const form = document.getElementById('formPropiedad');
const lista = document.getElementById('listaPropiedades');

// --- 2. INICIO Y SEGURIDAD ---
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    configurarInputs();
});

async function checkAuth() {
    const { data: { session } } = await _supabase.auth.getSession();
    if (!session) {
        window.location.href = "login.html";
    } else {
        const userLabel = document.getElementById('userEmail');
        if (userLabel) userLabel.innerText = session.user.email;
        
        const loader = document.getElementById('checking-auth');
        const main = document.getElementById('adminMainContent');
        if (loader) loader.style.display = 'none';
        if (main) main.style.display = 'block';
        
        cargarListado();
    }
}

// --- 3. OPTIMIZACIÓN DE INTERFAZ ---
function configurarInputs() {
    ['nombre', 'ubicacion'].forEach(id => {
        const el = document.getElementById(id);
        if(el) {
            el.addEventListener('input', function() {
                this.value = this.value.replace(/\b\w/g, l => l.toUpperCase());
            });
        }
    });
}

// --- 4. CARGAR LISTADO ---
async function cargarListado() {
    const contador = document.getElementById('contador');
    if (!lista) return;
    
    lista.innerHTML = `<div class="flex flex-col items-center py-10 gap-3"><div class="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>`;
    
    try {
        const { data, error } = await _supabase.from('propiedades').select('*').order('created_at', { ascending: false });
        if (error) throw error;

        if(contador) contador.innerText = `${data.length} Activos`;
        lista.innerHTML = '';

        if (!data || data.length === 0) {
            lista.innerHTML = '<div class="text-center py-10 text-slate-300 font-bold text-xs uppercase">No hay registros</div>';
            return;
        }

        data.forEach(p => {
            const img = (p.fotos && p.fotos.length > 0) ? p.fotos[0] : 'https://via.placeholder.com/150';
            const urlPublica = `${window.location.origin}/propiedad.html?id=${p.id}`;
            const precioTxt = p.precio ? parseFloat(p.precio).toLocaleString('en-US') : "0";
            
            lista.innerHTML += `
                <div class="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4 transition-all hover:border-blue-100 group">
                    <img src="${img}" class="w-14 h-14 rounded-2xl object-cover shadow-inner">
                    <div class="flex-1 min-w-0">
                        <h3 class="font-black text-slate-800 text-[11px] uppercase truncate italic">${p.nombre || 'Sin Nombre'}</h3>
                        <p class="text-[9px] text-blue-600 font-black uppercase">${p.estado} • RD$ ${precioTxt}</p>
                    </div>
                    <div class="flex gap-1">
                        <button onclick="copiarURL('${urlPublica}')" class="w-8 h-8 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-900 hover:text-white transition-all"><i class="fas fa-link text-[10px]"></i></button>
                        <button onclick="prepararEdicion('${p.id}')" class="w-8 h-8 bg-slate-50 text-amber-500 rounded-xl hover:bg-amber-500 hover:text-white transition-all"><i class="fas fa-edit text-[10px]"></i></button>
                        <button onclick="eliminar('${p.id}')" class="w-8 h-8 bg-red-50 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-all"><i class="fas fa-trash text-[10px]"></i></button>
                    </div>
                </div>`;
        });
    } catch (err) { console.error(err); }
}

// --- 5. GESTIÓN DE FOTOS ---
const inputFotos = document.getElementById('fotoFiles');
if(inputFotos) {
    inputFotos.addEventListener('change', e => {
        const files = Array.from(e.target.files);
        files.forEach(f => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                fotosTemporales.push(ev.target.result); 
                renderPrevia();
            };
            reader.readAsDataURL(f);
        });
    });
}

function renderPrevia() {
    const box = document.getElementById('previaFotos');
    if (!box) return;
    box.innerHTML = fotosTemporales.map((src, i) => `
        <div class="relative flex-shrink-0 group">
            <img src="${src}" class="w-16 h-16 object-cover rounded-xl border border-slate-100 shadow-sm">
            <button type="button" onclick="quitar(${i})" class="absolute -top-1 -right-1 bg-red-500 text-white w-5 h-5 rounded-full text-[10px] flex items-center justify-center border-2 border-white shadow-md">×</button>
        </div>`).join('');
}

window.quitar = i => { fotosTemporales.splice(i, 1); renderPrevia(); };

// --- 6. GUARDADO MAESTRO (CON p Y depositos) ---
if(form) {
    form.onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnGuardar');
        const originalText = btn.innerText;
        btn.innerText = "SUBIENDO...";
        btn.disabled = true;

        try {
            const urls = [];
            for (let f of fotosTemporales) {
                if (typeof f === 'string' && f.startsWith('http')) { 
                    urls.push(f); 
                    continue; 
                }
                
                const resBlob = await fetch(f);
                const blob = await resBlob.blob();
                const name = `prop_${Date.now()}_${Math.random().toString(36).substr(2,5)}.jpg`;
                
                const { error: uploadError } = await _supabase.storage.from('propiedades').upload(name, blob);
                if (uploadError) throw uploadError;
                
                const { data: link } = _supabase.storage.from('propiedades').getPublicUrl(name);
                urls.push(link.publicUrl);
            }

            const precioLimpio = document.getElementById('precio').value.toString().replace(/,/g, '');

            const payload = {
                nombre: document.getElementById('nombre').value,
                precio: parseFloat(precioLimpio) || 0,
                estado: document.getElementById('estado').value,
                h: parseInt(document.getElementById('h').value) || 0,
                b: parseInt(document.getElementById('b').value) || 0,
                p: parseInt(document.getElementById('p').value) || 0, // Parqueos
                depositos: parseInt(document.getElementById('depositos').value) || 0, // Depósitos
                m2: parseFloat(document.getElementById('m2').value) || 0,
                ubicacion: document.getElementById('ubicacion').value,
                telefono: document.getElementById('telefono').value,
                tipo: document.getElementById('tipo')?.value || "Casa",
                categoria: document.getElementById('categoria')?.value || "Estándar",
                fotos: urls
            };

            const id = document.getElementById('editId').value;
            const { error } = id 
                ? await _supabase.from('propiedades').update(payload).eq('id', id) 
                : await _supabase.from('propiedades').insert([payload]);

            if (error) throw error;

            resetearFormulario();
            await cargarListado();
            alert("¡Registro guardado!");

        } catch (err) {
            alert("Error crítico: " + err.message);
        } finally {
            btn.disabled = false;
            btn.innerText = originalText;
        }
    };
}

// --- 7. ACCIONES ---
window.eliminar = async (id) => {
    if (confirm("¿Eliminar definitivamente esta propiedad?")) {
        const { error } = await _supabase.from('propiedades').delete().eq('id', id);
        if (error) alert("Error al eliminar");
        else cargarListado();
    }
};

window.prepararEdicion = async (id) => {
    const { data, error } = await _supabase.from('propiedades').select('*').eq('id', id).single();
    if(error || !data) return;

    // Sincronización exacta de IDs del HTML con Columnas de Supabase
    const campos = ['nombre', 'precio', 'estado', 'h', 'b', 'p', 'depositos', 'm2', 'ubicacion', 'telefono', 'tipo', 'categoria'];
    
    document.getElementById('editId').value = data.id;

    campos.forEach(campo => {
        const el = document.getElementById(campo);
        if(el) el.value = data[campo] || (campo === 'precio' ? 0 : "");
    });

    fotosTemporales = [...(data.fotos || [])];
    renderPrevia();
    document.getElementById('formTitle').innerText = "Editando Inmueble";
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.copiarURL = (url) => {
    navigator.clipboard.writeText(url).then(() => alert("URL de propiedad copiada"));
};

function resetearFormulario() {
    form.reset();
    document.getElementById('editId').value = "";
    document.getElementById('formTitle').innerText = "Nueva Propiedad";
    fotosTemporales = [];
    renderPrevia();
}

window.cerrarSesion = async () => {
    await _supabase.auth.signOut();
    window.location.href = "login.html";
};