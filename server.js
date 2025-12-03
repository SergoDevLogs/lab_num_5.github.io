const express = require('express');
const cors = require('cors');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));
app.get('/api/courses', (req, res) => {
    try {
        if (fs.existsSync('courses.json')) {
            const data = fs.readFileSync('courses.json', 'utf8');
            res.json(JSON.parse(data));
        } else {
            res.json([]);
        }
    } catch (error) {
        console.error('Ошибка чтения файла:', error);
        res.status(500).json({ error: 'Ошибка загрузки данных' });
    }
});

app.post('/api/parse', (req, res) => {
    console.log('Запуск парсинга...');
    
    const parseProcess = spawn('node', ['index.js'], {
        stdio: 'inherit'
    });

    parseProcess.on('close', (code) => {
        if (code === 0) {
            console.log('Парсинг успешно завершен');
            setTimeout(() => {
                if (fs.existsSync('courses.json')) {
                    const stats = fs.statSync('courses.json');
                    res.json({ 
                        success: true, 
                        message: 'Данные успешно обновлены',
                        timestamp: stats.mtime
                    });
                } else {
                    res.status(500).json({ error: 'Файл courses.json не найден' });
                }
            }, 1000);
        } else {
            res.status(500).json({ error: `Парсинг завершился с кодом ${code}` });
        }
    });

    parseProcess.on('error', (error) => {
        console.error('Ошибка при запуске парсинга:', error);
        res.status(500).json({ error: 'Не удалось запустить парсинг' });
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});