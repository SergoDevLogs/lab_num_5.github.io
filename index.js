const ax = require("axios");
const cheer = require("cheerio");
const fs = require('fs');

async function parseCourses() {
    try {
        const url = "https://webhacker.pro/catalog/search";
        const response = await ax.get(url);
        const $ = cheer.load(response.data);
        const courses = [];

        for (let i = 0; i < $('.card-container--search .card').length; i++) {
            const card = $($('.card-container--search .card')[i]);
            let imageUrl = card.find('.card__icon img').attr('src');
            
            let localImagePath = null;
            if (imageUrl) {
                try {
                    let fullImageUrl;
                    if (imageUrl.startsWith('/')) {
                        fullImageUrl = 'https://webhacker.pro' + imageUrl;
                    } else if (imageUrl.startsWith('http')) {
                        fullImageUrl = imageUrl;
                    } else {
                        fullImageUrl = 'https://webhacker.pro/' + imageUrl;
                    }
                    
                    console.log(`Загружаем: ${fullImageUrl}`);
                    const imageResponse = await ax({
                        method: 'GET',
                        url: fullImageUrl,
                        responseType: 'arraybuffer'
                    });

                    if (!fs.existsSync('images')) {
                        fs.mkdirSync('images');
                    }
                    
                    const fileName = `images/course_${i}.jpg`;
                    fs.writeFileSync(fileName, imageResponse.data);
                    localImagePath = fileName;
                    
                    console.log(`Сохранено: ${fileName}`);
                    
                } catch (error) {
                    console.log(`Не удалось скачать картинку для курса ${i}: ${error.message}`);
                }
            }
            
            courses.push({
                id: card.data('id'),
                imagePath: localImagePath,
                title: card.find('.card__title').text().trim(),
                author: card.find('.card__author').contents().first().text().replace('Автор:', '').trim(),
                students: card.find('.card__students-count').text().trim(),
                description: card.find('.card__description').text().trim(),
                rating: card.find('.rating__value-hight, .rating__value-medium').text().trim() || 'Нет отзывов'
            });
        }

        fs.writeFileSync('courses.json', JSON.stringify(courses, null, 2));
        console.log(`Данные сохранены в courses.json (${courses.length} курсов)`);
        
    } catch (error) {
        console.error('Ошибка парсинга:', error.message);
    }
}

parseCourses();