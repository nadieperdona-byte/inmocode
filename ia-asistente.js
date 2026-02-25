document.addEventListener('DOMContentLoaded', () => {
    // 1. Referencias al DOM
    const btnIa = document.getElementById('btn-ia');
    const btnCerrar = document.getElementById('btn-cerrar-ia');
    const modal = document.getElementById('ai-chat-modal');
    const btnEnviar = document.getElementById('btn-enviar-ia');
    const input = document.getElementById('ai-input');
    const chatContent = document.getElementById('chat-content');
    const escribiendo = document.getElementById('escribiendo-ia');

    const API_KEY_GROQ = "";

    // --- 1. FUNCIÓN PARA AGREGAR BURBUJAS ---
    const agregarBurbuja = (texto, tipo) => {
        const div = document.createElement('div');
        div.className = tipo === 'user' 
            ? "bg-blue-600 text-white text-[11px] p-4 rounded-2xl rounded-tr-none self-end max-w-[80%] mb-2 shadow-md" 
            : "bg-slate-800 text-slate-300 text-[11px] p-4 rounded-2xl rounded-tl-none self-start border border-slate-700 max-w-[80%] mb-2 shadow-lg";
        
        div.innerHTML = texto.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
        chatContent.insertBefore(div, escribiendo);
        chatContent.scrollTop = chatContent.scrollHeight;
    };

    // --- 2. FUNCIÓN ABRIR/CERRAR ---
    const toggleModal = () => {
        if (!modal) return;
        const estaCerrado = modal.classList.contains('scale-0');
        if (estaCerrado) {
            modal.classList.remove('scale-0', 'opacity-0', 'pointer-events-none');
            modal.classList.add('scale-100', 'opacity-100');
            // Foco en input con pequeño delay para animaciones de móvil
            setTimeout(() => input.focus(), 300);
        } else {
            modal.classList.add('scale-0', 'opacity-0', 'pointer-events-none');
            modal.classList.remove('scale-100', 'opacity-100');
            input.blur(); // Quitar teclado en móvil al cerrar
        }
    };

    // --- 3. BLOQUEO DE SCROLL (MOUSE & TOUCH) ---
    if (chatContent) {
        // Bloqueo para Mouse
        chatContent.addEventListener('wheel', (e) => {
            const isScrollingDown = e.deltaY > 0;
            const isAtBottom = chatContent.scrollHeight - chatContent.clientHeight <= chatContent.scrollTop + 1;
            const isAtTop = chatContent.scrollTop <= 0;
            if ((isScrollingDown && isAtBottom) || (!isScrollingDown && isAtTop)) e.preventDefault();
        }, { passive: false });

        // Bloqueo para Touch (Móvil)
        let ts; 
        chatContent.addEventListener('touchstart', (e) => { ts = e.touches[0].clientY; }, { passive: false });
        chatContent.addEventListener('touchmove', (e) => {
            const te = e.touches[0].clientY;
            const isAtTop = chatContent.scrollTop <= 0;
            const isAtBottom = chatContent.scrollHeight - chatContent.clientHeight <= chatContent.scrollTop + 1;
            if ((isAtTop && te > ts) || (isAtBottom && te < ts)) {
                if (e.cancelable) e.preventDefault();
            }
        }, { passive: false });
    }

    // --- 4. OBTENER DATOS (NOSOTROS + INVENTARIO) ---
    async function obtenerInfoNosotros() {
        try {
            const respuesta = await fetch('nosotros.html');
            if (!respuesta.ok) return "InmoCode Elite es una inmobiliaria de Santiago.";
            const html = await respuesta.text();
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = html;
            return tempDiv.innerText.substring(0, 1500).replace(/\s+/g, ' ');
        } catch (e) { return "InmoCode Elite expertos en Santiago."; }
    }

    async function obtenerInventario() {
        try {
            const { data } = await window.supabase.from('propiedades').select('*');
            return data ? data.map(p => `- ${p.nombre}: RD$${p.precio} en ${p.ubicacion}`).join('\n') : "";
        } catch (e) { return ""; }
    }

    // --- 5. LÓGICA DE IA Y ENVÍO ---
    const enviarMensaje = async () => {
        const texto = input.value.trim();
        if (!texto) return;

        agregarBurbuja(texto, 'user');
        input.value = '';
        escribiendo.classList.remove('hidden');
        chatContent.scrollTop = chatContent.scrollHeight;

        try {
            const [inv, sobreNosotros] = await Promise.all([obtenerInventario(), obtenerInfoNosotros()]);

            const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${API_KEY_GROQ}` },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [
                        { role: "system", content: `Asesor InmoCode Elite. Empresa: ${sobreNosotros} | Stock: ${inv}` },
                        { role: "user", content: texto }
                    ],
                    temperature: 0.5
                })
            });

            const d = await res.json();
            escribiendo.classList.add('hidden');
            if (d.choices && d.choices[0]) {
                agregarBurbuja(d.choices[0].message.content, 'ai');
            }
        } catch (e) {
            escribiendo.classList.add('hidden');
            agregarBurbuja("Error de conexión. Inténtalo de nuevo.", "ai");
        }
    };

    // --- 6. SALUDO AUTOMÁTICO ---
    const lanzarSaludo = () => {
        setTimeout(() => {
            if (modal.classList.contains('scale-0')) {
                toggleModal();
                setTimeout(() => {
                    agregarBurbuja("✨ ¡Hola! Soy tu asistente de **InmoCode Elite**. ¿Buscas invertir en Santiago o te gustaría conocer más sobre nosotros?", "ai");
                }, 600);
            }
        }, 3000);
    };

    // --- EVENTOS ---
    if (btnIa) btnIa.onclick = toggleModal;
    if (btnCerrar) btnCerrar.onclick = toggleModal;
    if (btnEnviar) btnEnviar.onclick = enviarMensaje;
    if (input) {
        input.onkeydown = (e) => { 
            if (e.key === 'Enter') {
                e.preventDefault();
                enviarMensaje();
                input.blur(); // Cierra el teclado en móvil tras enviar
            }
        };
    }

    lanzarSaludo();
});