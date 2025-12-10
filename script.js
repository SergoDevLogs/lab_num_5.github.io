let allCourses = [];
let originalOrder = [];

async function loadCourses() {
    try {
        const response = await fetch('courses.json');
        allCourses = await response.json();
        originalOrder = [...allCourses];
        
        displayCourses(allCourses);

        const now = new Date();
        document.getElementById('update-date').textContent = 
            now.toLocaleDateString('ru-RU') + ' ' + now.toLocaleTimeString('ru-RU');
            
    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        document.getElementById('courses-container').innerHTML = 
            '<p class="error">Не удалось загрузить данные. Проверьте файл courses.json</p>';
    }
}

function displayCourses(courses) {
    const container = document.getElementById('courses-container');
    
    if (courses.length === 0) {
        container.innerHTML = '<p class="no-results">Курсы не найдены</p>';
        return;
    }
    
    container.innerHTML = courses.map(course => `
        <div class="course-card">
            <div class = "card__header">
                <div class = "card__icon">
                    <img src="${course.imagePath}" class = "card__image">
                </div>
                <div>
                    <h3>${course.title}</h3>
                </div>
            </div>
            <p class="author"><i class="fas fa-user"></i> ${course.author}</p>
            <p class="students"><i class="fas fa-users"></i> ${course.students} студентов</p>
            <p class="rating"><i class="fas fa-star"></i> ${course.rating}</p>
            <p class="description">${course.description.substring(0, 100)}...</p>
            <div class="course-id">ID: ${course.id}</div>
        </div>
    `).join('');
}

function sortCourses(sortType) {
    let sortedCourses = [...allCourses];
    
    switch(sortType) {
        case 'default':
            sortedCourses = [...originalOrder];
            break;
            
        case 'students':
            sortedCourses.sort((a, b) => {
                const getNumber = (str) => {
                    if (!str) return 0;
                    const num = parseInt(str.replace(/\D/g, '')) || 0;
                    return num;
                };
                return getNumber(b.students) - getNumber(a.students);
            });
            break;
            
        case 'title':
            sortedCourses.sort((a, b) => {
                const titleA = a.title || '';
                const titleB = b.title || '';
                return titleA.localeCompare(titleB, 'ru');
            });
            break;
    }
    
    displayCourses(sortedCourses);
}

function initCustomSelect() {
    const select = document.querySelector('.custom-select');
    if (!select) return;
    
    const selected = select.querySelector('.select-selected');
    const itemsContainer = select.querySelector('.select-items');
    const items = select.querySelectorAll('.select-item');
    
    const icons = {
        'default': 'fa-sort',
        'students': 'fa-users',
        'title': 'fa-font'
    };

    const texts = {
        'default': 'По умолчанию',
        'students': 'По количеству студентов',
        'title': 'По названию'
    };

    selected.querySelector('i:first-child').className = `fas ${icons['default']}`;
    selected.querySelector('span').textContent = texts['default'];
    items.forEach(item => {
        if (item.dataset.value === 'default') {
            item.classList.add('active');
        }
    });

    selected.addEventListener('click', (e) => {
        e.stopPropagation();
        select.classList.toggle('open');
        itemsContainer.classList.toggle('show');
    });

    items.forEach(item => {
        item.addEventListener('click', () => {
            const value = item.dataset.value;
            selected.querySelector('i:first-child').className = `fas ${icons[value]}`;
            selected.querySelector('span').textContent = texts[value];
            items.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            sortCourses(value);
            select.classList.remove('open');
            itemsContainer.classList.remove('show');
        });
    });
    
    document.addEventListener('click', (e) => {
        if (!select.contains(e.target)) {
            select.classList.remove('open');
            itemsContainer.classList.remove('show');
        }
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            select.classList.remove('open');
            itemsContainer.classList.remove('show');
        }
    });
}

function initSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    
    let searchTimeout;
    
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        
        searchTimeout = setTimeout(() => {
            const searchTerm = e.target.value.toLowerCase().trim();
            
            if (searchTerm === '') {
                const activeItem = document.querySelector('.select-item.active');
                const sortType = activeItem ? activeItem.dataset.value : 'default';
                sortCourses(sortType);
                return;
            }
            
            const filtered = allCourses.filter(course => {
                const searchFields = [
                    course.title,
                    course.author,
                    course.description,
                    course.id?.toString()
                ];
                
                return searchFields.some(field => 
                    field && field.toString().toLowerCase().includes(searchTerm)
                );
            });
            
            displayCourses(filtered);
        }, 300);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initCustomSelect();
    initSearch();
    loadCourses();
});