const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

// Servir archivos estáticos (CSS, JS, Imágenes y HTMLs)
app.use(express.static(__dirname, { extensions: ['html'] }));

// Ruta principal: envía el index.html al entrar a localhost:3000
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(port, () => {
    console.log(`--- INMOCODE ONLINE ---`);
    console.log(`Entra aquí: http://localhost:${port}`);
});