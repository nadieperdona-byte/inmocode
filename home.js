// --- 1. CONFIGURACIÓN E INICIO ---
document.addEventListener('DOMContentLoaded', () => {
    // Carga inicial de datos desde Supabase
    obtenerPropiedades();

    // --- 2. BUSCADOR POR TEXTO (Nombre o Ubicación) ---
    const buscador = document.getElementById('buscador');
    if(buscador) {
        buscador.addEventListener('input', (e) => {
            const termino = e.target.value.toLowerCase();
            aplicarFiltros(termino, null, null);
        });
    }

    // --- 3. EVENTOS DE BOTONES DE FILTRO (Categoría y Tipo) ---
    document.addEventListener('click', (e) => {
        const btnFiltro = e.target.closest('[data-filtro]');
        const btnTipo = e.target.closest('[data-tipo]');

        if (btnFiltro) {
            const cat = btnFiltro.getAttribute('data-filtro');
            aplicarFiltros("", cat, null);
            resaltarBotonActivo(btnFiltro);
        }

        if (btnTipo) {
            const tipo = btnTipo.getAttribute('data-tipo');
            aplicarFiltros("", null, tipo);
            resaltarBotonActivo(btnTipo);
        }
    });
});

// --- 4. OBTENER DATOS DESDE SUPABASE ---
async function obtenerPropiedades() {
    const contenedor = document.getElementById('catalogo');
    try {
        // Consultamos la tabla 'propiedades' ordenada por la más reciente
        const { data: datos, error } = await supabase
            .from('propiedades')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Guardamos en memoria global (window) para que el filtrado sea instantáneo
        window.datosPropiedades = datos; 
        
        renderizar(window.datosPropiedades);
    } catch (error) {
        console.error("Error de Supabase:", error);
        contenedor.innerHTML = `
            <p class="col-span-full text-center text-red-500 font-bold uppercase text-[10px] py-20">
                <i class="fas fa-exclamation-triangle mr-2"></i> Error al cargar el catálogo.
            </p>`;
    }
}

// --- 5. LÓGICA DE FILTRADO COMBINADO ---
function aplicarFiltros(texto = "", categoria = null, tipo = null) {
    if (!window.datosPropiedades) return;
    
    let filtradas = window.datosPropiedades;

    // Filtro por texto (Buscador)
    if (texto) {
        filtradas = filtradas.filter(p => 
            p.nombre?.toLowerCase().includes(texto) || 
            p.ubicacion?.toLowerCase().includes(texto)
        );
    }

    // Filtro por categoría (Económica / Exclusiva)
    if (categoria && categoria !== "todas") {
        filtradas = filtradas.filter(p => p.categoria?.toLowerCase() === categoria.toLowerCase());
    }

    // Filtro por tipo de inmueble (Casa / Apartamento)
    if (tipo && tipo !== "todos") {
        filtradas = filtradas.filter(p => p.tipo?.toLowerCase() === tipo.toLowerCase());
    }

    renderizar(filtradas);
}

// --- 6. RENDERIZADO DE CARDS EN EL HTML ---
function renderizar(propiedades) {
    const contenedor = document.getElementById('catalogo');
    if(!contenedor) return;
    contenedor.innerHTML = "";

    if (propiedades.length === 0) {
        contenedor.innerHTML = `
            <p class="col-span-full text-center py-20 text-slate-400 font-bold uppercase text-xs tracking-widest">
                No hay propiedades con esos criterios
            </p>`;
        return;
    }

    propiedades.forEach(p => {
        // En Supabase 'fotos' es un Array nativo. Tomamos la primera o un placeholder.
        const fotoPrincipal = (p.fotos && p.fotos.length > 0) ? p.fotos[0] : 'https://via.placeholder.com/600x400?text=InmoCode';
        
        // Limpiamos el teléfono para el link de WhatsApp
        const numWhatsApp = p.telefono ? p.telefono.replace(/\D/g,'') : '';
        
        // Formateamos el precio para incluir comas (Ej: 1,500,000)
        const precioDisplay = parseFloat(p.precio).toLocaleString('en-US');

        contenedor.innerHTML += `
            <div class="group bg-white rounded-[2.5rem] overflow-hidden border border-slate-100 shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col h-full">
                <div class="relative h-72 overflow-hidden">
                    <img src="${fotoPrincipal}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700">
                    <div class="absolute top-5 left-5 flex flex-col gap-2">
                        <span class="bg-white/90 backdrop-blur-md text-slate-900 text-[10px] font-black uppercase px-4 py-2 rounded-full shadow-lg w-fit">
                            ${p.estado || 'Disponible'}
                        </span>
                        <span class="bg-blue-600/90 backdrop-blur-md text-white text-[9px] font-bold uppercase px-3 py-1 rounded-full shadow-lg w-fit">
                            ${p.tipo || 'Inmueble'}
                        </span>
                    </div>
                    <div class="absolute bottom-5 right-5">
                        <div class="bg-blue-600 text-white px-5 py-2 rounded-2xl font-black text-sm shadow-xl border border-blue-400">
                            RD$ ${precioDisplay}
                        </div>
                    </div>
                </div>

                <div class="p-8 flex flex-col flex-1">
                    <div class="flex justify-between items-start mb-2">
                        <p class="text-blue-600 text-[10px] font-black uppercase tracking-[0.2em]">${p.ubicacion}</p>
                        <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">${p.categoria || ''}</span>
                    </div>
                    <h3 class="text-xl font-extrabold text-slate-800 leading-tight mb-6 group-hover:text-blue-600 transition-colors italic uppercase tracking-tighter">${p.nombre}</h3>

                    <div class="flex justify-between items-center py-4 border-y border-slate-50 mb-6 mt-auto">
                        <div class="text-center">
                            <p class="text-[9px] font-bold text-slate-400 uppercase mb-1">Hab.</p>
                            <span class="font-extrabold text-slate-700 text-xs"><i class="fas fa-bed text-blue-500 mr-1"></i> ${p.h || 0}</span>
                        </div>
                        <div class="text-center border-x border-slate-100 px-6">
                            <p class="text-[9px] font-bold text-slate-400 uppercase mb-1">Baños</p>
                            <span class="font-extrabold text-slate-700 text-xs"><i class="fas fa-bath text-blue-500 mr-1"></i> ${p.b || 0}</span>
                        </div>
                        <div class="text-center">
                            <p class="text-[9px] font-bold text-slate-400 uppercase mb-1">M²</p>
                            <span class="font-extrabold text-slate-700 text-xs"><i class="fas fa-ruler-combined text-blue-500 mr-1"></i> ${p.m2 || 0}</span>
                        </div>
                    </div>

                    <div class="flex flex-col gap-2">
                        <a href="propiedad.html?id=${p.id}" 
                           class="w-full bg-slate-100 text-slate-900 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest text-center hover:bg-slate-200 transition-all">
                            Ver más detalles
                        </a>
                        <a href="https://wa.me/${numWhatsApp}?text=Hola, me interesa la propiedad: ${p.nombre}" 
                            target="_blank"
                            class="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-green-600 transition-all shadow-lg">
                            <i class="fab fa-whatsapp text-lg"></i>
                            WhatsApp
                        </a>
                    </div>
                </div>
            </div>
        `;
    });
}

// --- 7. UI: RESALTAR BOTÓN ACTIVO ---
function resaltarBotonActivo(btn) {
    const contenedor = btn.closest('#categories') || btn.parentElement;
    const hermanos = contenedor.querySelectorAll('button');
    hermanos.forEach(b => b.classList.remove('bg-blue-600', 'text-white'));
    btn.classList.add('bg-blue-600', 'text-white');
}