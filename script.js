let allCourses = [];
let originalOrder = [];
let isUsingFallback = false;

async function loadCourses() {
    try {
        const apiUrl = '/api/courses';
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error(`API недоступен (${response.status})`);
        }
        
        allCourses = await response.json();
        originalOrder = [...allCourses];
        isUsingFallback = false;
        
        showMessage('Данные загружены с сервера', 'success');
        
    } catch (error) {
        console.warn('Не удалось загрузить с API, пробуем локальный файл:', error.message);
        
        try {
            const localResponse = await fetch('courses.json');
            
            if (!localResponse.ok) {
                throw new Error('Локальный файл не найден');
            }
            
            allCourses = await localResponse.json();
            originalOrder = [...allCourses];
            isUsingFallback = true;
            
            showMessage('Используются локальные данные', 'info');
            
        } catch (localError) {
            console.error('Ошибка загрузки локальных данных:', localError);
            document.getElementById('courses-container').innerHTML = 
                '<p class="error">Не удалось загрузить данные. Проверьте наличие файла courses.json</p>';
            return;
        }
    }
    
    displayCourses(allCourses);
    updateTimestamp();
    updateButtonState();
}

async function refreshData() {
    const refreshBtn = document.getElementById('refresh-btn');
    
    if (isUsingFallback) {
        showMessage('Локальные данные нельзя обновить. Используйте парсер локально.', 'info');
        return;
    }
    
    const originalText = refreshBtn.innerHTML;
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Обновление...';
    refreshBtn.disabled = true;
    
    try {
        const response = await fetch('/api/parse', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage('Данные успешно обновлены!', 'success');
            await loadCourses();
        } else {
            throw new Error(result.error || 'Ошибка при обновлении');
        }
    } catch (error) {
        console.error('Ошибка обновления:', error);
        showMessage(`Ошибка: ${error.message}`, 'error');
    } finally {
        refreshBtn.innerHTML = originalText;
        refreshBtn.disabled = false;
    }
}

function showMessage(text, type) {
    const oldMessages = document.querySelectorAll('.message');
    oldMessages.forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 
                         type === 'error' ? 'fa-exclamation-circle' : 
                         'fa-info-circle'}"></i>
        ${text}
    `;
    
    document.body.appendChild(messageDiv);
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.style.opacity = '0';
            messageDiv.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 300);
        }
    }, 3000);
}

function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ru-RU', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('ru-RU');
    document.getElementById('update-date').textContent = 
        `${dateString} ${timeString}`;
}

function updateButtonState() {
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        if (isUsingFallback) {
            refreshBtn.innerHTML = '<i class="fas fa-database"></i> Локальные данные';
            refreshBtn.title = 'Обновление недоступно для локальных данных';
        } else {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить данные';
            refreshBtn.title = 'Обновить данные с сервера';
        }
    }
}

function displayCourses(courses) {
    const container = document.getElementById('courses-container');
    
    if (!courses || courses.length === 0) {
        container.innerHTML = '<p class="no-results">Курсы не найдены</p>';
        return;
    }
    
    container.innerHTML = courses.map(course => `
        <div class="course-card">
            <div class="card__header">
                <div class="card__icon">
                    <img src="${course.imagePath || 'placeholder.jpg'}" 
                         alt="${course.title || 'Курс'}" 
                         class="card__image"
                         onerror="this.onerror=null; this.src='placeholder.jpg';">
                </div>
                <div>
                    <h3>${course.title || 'Без названия'}</h3>
                </div>
            </div>
            <p class="author"><i class="fas fa-user"></i> ${course.author || 'Неизвестный автор'}</p>
            <p class="students"><i class="fas fa-users"></i> ${course.students || '0'} студентов</p>
            <p class="rating"><i class="fas fa-star"></i> ${course.rating || 'Нет отзывов'}</p>
            <p class="description">${course.description ? 
                (course.description.length > 100 ? 
                    course.description.substring(0, 100) + '...' : 
                    course.description) 
                : 'Нет описания'}</p>
            <div class="course-id">ID: ${course.id || 'N/A'}</div>
            ${isUsingFallback ? '<div class="local-badge">Локальные данные</div>' : ''}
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
    
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshData);
    }
    
    loadCourses();
});