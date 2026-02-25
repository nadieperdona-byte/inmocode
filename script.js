 // --- CONFIGURACIÓN DE DATOS (Mantenida estética original) ---

let fotosGaleria = [];

let indiceActual = 0;



const params = new URLSearchParams(window.location.search);

const propId = params.get('id');



// Redirección inmediata si no hay ID

if (!propId) {

    window.location.href = 'index.html';

}



async function cargarDetalle() {

    try {

        // Consultamos Supabase en lugar de SheetDB

        const { data: p, error } = await supabase

            .from('propiedades')

            .select('*')

            .eq('id', propId)

            .single();



        if (error || !p) throw new Error("Propiedad no encontrada");



        // 1. Procesar Galería (Supabase devuelve Array directo)

        fotosGaleria = p.fotos || [];



        // 2. Actualizar Textos

        document.getElementById('propTitle').innerText = p.nombre || 'Propiedad sin nombre';

        document.getElementById('locText').innerText = p.ubicacion || 'Santiago, RD';

       

        // Formateo de precio con comas para mejor estética

        const precioFormateado = p.precio ? `RD$ ${parseFloat(p.precio).toLocaleString('en-US')}` : "Consultar Precio";

        document.getElementById('propPrice').innerText = precioFormateado;

        document.getElementById('footerPrice').innerText = precioFormateado;



        // 3. Estado Dinámico (Estética original preservada)

        const badge = document.getElementById('badgeEstado');

        if (badge) {

            const estado = (p.estado || "Disponible").trim();

            badge.innerText = estado;

           

            const esInactivo = ['alquilada', 'vendida', 'reservada'].includes(estado.toLowerCase());

            badge.style.backgroundColor = esInactivo ? "#ef4444" : "#dcfce7";

            badge.style.color = esInactivo ? "#ffffff" : "#166534";

        }



        // 4. Características (Mapeo de campos Supabase)

        document.getElementById('numHab').innerText = p.h || 0;

        document.getElementById('numBanos').innerText = p.b || 0;

        document.getElementById('numParq').innerText = p.parq || 0; // Campo 'parq' en tu DB

        document.getElementById('numM2').innerText = p.m2 || 0;

        document.getElementById('numDep').innerText = p.dep || 0;



        // 5. WhatsApp con mensaje personalizado

        const tel = p.telefono ? p.telefono.replace(/\D/g,'') : "18094412481";

        const msg = encodeURIComponent(`Hola InmoCode, me interesa la propiedad: ${p.nombre} (ID: ${p.id})`);

        document.getElementById('whatsappLink').href = `https://wa.me/${tel}?text=${msg}`;



        // 6. Imagen Principal

        const imgPrincipal = document.getElementById('mainImg');

        if (fotosGaleria.length > 0) {

            imgPrincipal.src = fotosGaleria[0];

            imgPrincipal.classList.remove('hidden');

            imgPrincipal.onclick = () => window.abrirModal(0);

        }



        // 7. Renderizados adicionales

        renderizarGaleria();

        cargarSugerencias(p.tipo, p.id);



    } catch (e) {

        console.error("Error detallado:", e);

        mostrarError("Error de conexión: Verifica la base de datos.");

    }

}



// --- GALERÍA DE MINIATURAS (Estética intacta) ---

function renderizarGaleria() {

    const grid = document.getElementById('photoGrid');

    if (!grid) return;

    grid.innerHTML = '';

   

    fotosGaleria.forEach((foto, index) => {

        grid.innerHTML += `

            <div class="overflow-hidden rounded-2xl border border-slate-100 aspect-square group shadow-sm bg-slate-200">

                <img src="${foto}"

                     class="w-full h-full object-cover cursor-pointer group-hover:scale-110 transition-transform duration-500"

                     onclick="window.abrirModal(${index})"

                     onerror="this.src='https://via.placeholder.com/400?text=Imagen+No+Disponible'">

            </div>`;

    });

}



// --- SISTEMA DE MODAL (Lógica de animación original) ---

window.abrirModal = (i) => {

    indiceActual = i;

    const modal = document.getElementById('imageModal');

    if(!modal) return;

    modal.classList.remove('hidden');

    modal.classList.add('flex');

    document.body.style.overflow = 'hidden';

    actualizarVistaModal();

};



window.cerrarModal = () => {

    document.getElementById('imageModal').classList.add('hidden');

    document.body.style.overflow = 'auto';

};



window.cambiarImagen = (sentido, e) => {

    if(e) e.stopPropagation();

    indiceActual += sentido;

    if (indiceActual >= fotosGaleria.length) indiceActual = 0;

    if (indiceActual < 0) indiceActual = fotosGaleria.length - 1;

    actualizarVistaModal();

};



function actualizarVistaModal() {

    const modalImg = document.getElementById('modalImg');

    const contador = document.getElementById('fotoContador');

    if(!modalImg) return;

   

    modalImg.style.opacity = '0';

    setTimeout(() => {

        modalImg.src = fotosGaleria[indiceActual];

        modalImg.style.opacity = '1';

        if(contador) contador.innerText = `${indiceActual + 1} / ${fotosGaleria.length}`;

    }, 150);

}



// --- SUGERENCIAS (Optimizado por Tipo de Inmueble) ---

async function cargarSugerencias(tipo, currentId) {

    try {

        const { data: sugerencias } = await supabase

            .from('propiedades')

            .select('*')

            .eq('tipo', tipo)

            .neq('id', currentId)

            .limit(5);



        const grid = document.getElementById('sugerenciasGrid');

        if (!grid || !sugerencias) return;

       

        grid.innerHTML = '';

        sugerencias.forEach(p => {

            const foto = (p.fotos && p.fotos.length > 0) ? p.fotos[0] : 'https://via.placeholder.com/200';

            const precioSug = p.precio ? parseFloat(p.precio).toLocaleString('en-US') : "---";

           

            grid.innerHTML += `

                <a href="propiedad.html?id=${p.id}" class="suggestion-card bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 block min-w-[180px] flex-shrink-0">

                    <img src="${foto}" class="w-full h-24 object-cover">

                    <div class="p-3">

                        <p class="text-[9px] font-black uppercase truncate text-slate-800">${p.nombre}</p>

                        <p class="text-[10px] text-blue-600 font-bold">RD$ ${precioSug}</p>

                    </div>

                </a>`;

        });

    } catch(e) { console.warn("Sugerencias no disponibles"); }

}



// --- MANEJO DE ERRORES (Estética original) ---

function mostrarError(m) {

    const main = document.querySelector('.app-container') || document.body;

    main.innerHTML = `

        <div class="flex flex-col items-center justify-center h-screen bg-slate-50 p-10 text-center">

            <i class="fas fa-exclamation-triangle text-amber-500 text-5xl mb-4"></i>

            <p class="font-black uppercase text-xs text-slate-500 tracking-widest leading-relaxed">${m}</p>

            <a href="index.html" class="mt-6 bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold text-[10px] uppercase shadow-lg shadow-blue-200">Volver al catálogo</a>

        </div>`;

}



// --- CONTROL DE SCROLL (Para el Sticky Footer) ---

window.addEventListener('scroll', () => {

    const footer = document.getElementById('footerPriceContainer');

    if (footer) {

        if (window.scrollY > 300) {

            footer.classList.add('visible');

        } else {

            footer.classList.remove('visible');

        }

    }

});



document.addEventListener('DOMContentLoaded', cargarDetalle);