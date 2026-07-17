import express, { Request, Response } from 'express';
import crypto from 'crypto';

const PORT = process.env.PORT || 3001;
const ENCRYPTION_KEY = Buffer.from('f3ca7d2d8e411b9a9c1e0f8b7d6c5a4b3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b', 'hex'); 

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ status: "online", engine: "NotaFlow" });
});

app.listen(PORT, () => {
    console.log(`Servidor NotaFlow rodando na porta ${PORT}`);
});