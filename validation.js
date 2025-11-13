// =============================================
// ОПТИМИЗИРОВАННЫЕ ФУНКЦИИ ИНТЕРФЕЙСА И ВАЛИДАЦИИ
// =============================================

// Конфигурация кнопок "все" для различных полей
const ALL_BUTTONS_CONFIG = {
    'embossingAllButton': 'embossingHits',
    'dieCuttingAllButton': 'dieCuttingHits',
    'cornerRoundingAllButton': 'cornerRoundingSheets',
    'numberingAllButton': 'numberingSheets',
    'perforationAllButton': 'perforationSheets',
    'gluingAllButton': 'gluingSheets',
    'visitingCornerRoundingAllButton': 'visitingCornerRoundingSheets',
    'bookletEmbossingAllButton': 'bookletEmbossingHits'
};

function setupValidationHandlers() {
    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
        input.addEventListener('input', function() {
            // Удаляем все нечисловые символы, кроме минуса в начале
            this.value = this.value.replace(/[^\d-]/g, '');
            
            // Если значение пустое или не число, устанавливаем 0
            if (this.value === '' || this.value === '-') {
                this.value = '0';
            }
            
            // Убираем ведущие нули
            this.value = parseInt(this.value).toString();
        });
    });
}

// Конфигурация типов продуктов и соответствующих полей количества
const PRODUCT_QUANTITY_FIELDS = {
    'visiting': 'visitingQuantity',
    'booklet': 'bookletQuantity',
    'sheet': 'quantity'
};

// Кэш для часто используемых элементов
const elementCache = new Map();

/**
 * Получает элемент из кэша или DOM
 */
function getCachedElement(id) {
    if (!elementCache.has(id)) {
        elementCache.set(id, document.getElementById(id));
    }
    return elementCache.get(id);
}

/**
 * Инициализирует все кнопки "все" с делегированием событий
 */
function setupAllButtons() {
    const container = getCachedElement('calculatorForm');
    if (!container) return;

    container.addEventListener('click', (event) => {
        const button = event.target.closest('[id$="AllButton"]');
        if (!button) return;

        const buttonId = button.id;
        const inputId = ALL_BUTTONS_CONFIG[buttonId];
        if (!inputId) return;

        handleAllButtonClick(inputId);
    });
}

/**
 * Обрабатывает клик по кнопке "все"
 */
function handleAllButtonClick(inputId) {
    const productType = getCachedElement('productType')?.value || 'sheet';
    const quantityField = PRODUCT_QUANTITY_FIELDS[productType] || 'quantity';
    const quantity = parseInt(getCachedElement(quantityField)?.value || '0');

    if (inputId.includes('Hits') && quantity < 20) {
        showNotification("Количество листов меньше 20. Значение не изменено.");
        return;
    }

    const input = getCachedElement(inputId);
    if (input) {
        input.value = quantity;
        calculateCost();
    }
}

/**
 * Инициализирует управление количеством визиток
 */
function setupVisitingQuantityControl() {
    const controlsContainer = getCachedElement('calculatorForm');
    if (!controlsContainer) return;

    controlsContainer.addEventListener('click', (event) => {
        const button = event.target.closest('#visitingQuantityMinus, #visitingQuantityPlus');
        if (!button) return;

        handleVisitingQuantityChange(button.id.includes('Plus') ? 1 : -1);
    });

    const quantityInput = getCachedElement('visitingQuantity');
    if (quantityInput) {
        quantityInput.addEventListener('input', debounce(handleVisitingQuantityInput, 300));
        quantityInput.addEventListener('blur', handleVisitingQuantityBlur);
    }
}

/**
 * Обрабатывает изменение количества визиток через кнопки
 */
function handleVisitingQuantityChange(direction) {
    const quantityInput = getCachedElement('visitingQuantity');
    if (!quantityInput) return;

    let currentValue = parseInt(quantityInput.value) || 96;
    
    if (direction > 0) {
        quantityInput.value = currentValue + 24;
    } else if (currentValue > 96) {
        quantityInput.value = Math.max(96, currentValue - 24);
    }
    
    calculateCost();
}

function validateBookPages() {
    const bwPages = parseInt(document.getElementById('bookBwPages').value) || 0;
    const colorPages = parseInt(document.getElementById('bookColorPages').value) || 0;
    const totalPages = bwPages + colorPages;
    
    if (totalPages > 0 && totalPages % 4 !== 0) {
        showNotification("Общее количество страниц должно быть кратно 4!");
        return false;
    }
    
    if (bwPages === 0 && colorPages === 0) {
        showNotification("Укажите количество черно-белых или цветных страниц!");
        return false;
    }
    
    return true;
}

/**
 * Обрабатывает ввод в поле количества визиток
 */
function handleVisitingQuantityInput(event) {
    const value = parseInt(event.target.value) || 96;
    event.target.value = Math.max(96, value);
}

/**
 * Обрабатывает потерю фокуса полем количества визиток
 */
function handleVisitingQuantityBlur(event) {
    let value = parseInt(event.target.value) || 96;
    value = Math.max(96, Math.ceil(value / 24) * 24);
    event.target.value = value;
    calculateCost();
}

/**
 * Проверяет доступность переплета в зависимости от формата
 */
function checkBindingAvailability() {
    const bindingRequired = getCachedElement('bindingRequired');
    if (!bindingRequired || !bindingRequired.checked) return;

    const bindingType = getCachedElement('bindingType')?.value || 'staple';
    const format = parseInt(getCachedElement('formatType')?.value);

    if (bindingType === 'spiral' && format !== 1 && format !== 2) {
        showNotification("Переплет пружиной доступен только для форматов А3 и А4!");
        
        const bindingTypeSelect = getCachedElement('bindingType');
        if (bindingTypeSelect) bindingTypeSelect.value = 'staple';
        
        updateBindingVisibility('staple');
    }
}

/**
 * Обновляет видимость опций переплета
 */
function updateBookBindingOptions() {
    const productType = getCachedElement('productType')?.value;
    const coverNotRequired = getCachedElement('bookCoverNotRequired')?.checked || false;
    const coverPaperType = getCachedElement('bookCoverPaper')?.value;
    const bindingTypeSelect = getCachedElement('bookBindingType');
    
    if (!bindingTypeSelect) return;

    const currentValue = bindingTypeSelect.value;
    const optionsConfig = getBookBindingOptions(coverNotRequired, coverPaperType, productType);
    
    updateBindingTypeOptions(bindingTypeSelect, optionsConfig, currentValue);
    updateBindingOptionsStyles();
}

/**
 * Обновляет доступные опции переплета для книг
 */
function updateBookBindingOptions() {
    const coverNotRequired = getCachedElement('bookCoverNotRequired')?.checked || false;
    const coverPaperType = getCachedElement('bookCoverPaperType')?.value;
    const bindingTypeSelect = getCachedElement('bookBindingType');
    
    if (!bindingTypeSelect) return;

    const currentValue = bindingTypeSelect.value;
    const optionsConfig = getBookBindingOptions(coverNotRequired, coverPaperType);
    
    updateBindingTypeOptions(bindingTypeSelect, optionsConfig, currentValue);
    updateBindingOptionsStyles();
}

/**
 * Возвращает конфигурацию доступных опций переплета
 */
function getBookBindingOptions(coverNotRequired, coverPaperType, productType) {
    // Для книг всегда доступны все типы переплета
    if (productType === 'book') {
        return { hard: true, soft: true, staple: true };
    }
    
    if (coverNotRequired) {
        return { hard: true, soft: true, staple: true };
    }
    
    if (coverPaperType === '2') {
        return { 
            hard: true, 
            soft: true, 
            staple: true,
            disabledMessages: {
                soft: "Мягкий переплет недоступен для бумаги 115 г/м². Выберите другой тип бумаги обложки."
            }
        };
    }
    
    return { 
        hard: true, 
        soft: true, 
        staple: true,
        disabledMessages: {
            hard: "Твердый переплет недоступен для выбранного типа бумаги обложки. Выберите бумагу 115 г/м²."
        }
    };
}

/**
 * Обновляет опции в select переплета
 */
function updateBindingTypeOptions(select, optionsConfig, currentValue) {
    select.innerHTML = `
        <option value="hard">Твердый переплет</option>
        <option value="soft">Мягкий переплет</option>
        <option value="staple">Скрепка</option>
    `;

    ['hard', 'soft', 'staple'].forEach(optionType => {
        const option = select.querySelector(`option[value="${optionType}"]`);
        if (option) {
            option.disabled = !optionsConfig[optionType];
            if (optionsConfig.disabledMessages?.[optionType]) {
                option.title = optionsConfig.disabledMessages[optionType];
            }
        }
    });

    // Восстанавливаем предыдущее значение или выбираем доступное
    const availableOptions = Array.from(select.options).filter(opt => !opt.disabled);
    if (availableOptions.some(opt => opt.value === currentValue)) {
        select.value = currentValue;
    } else {
        select.value = 'staple';
        showBindingTypeChangeNotification(currentValue, optionsConfig);
    }
}

/**
 * Показывает уведомление о смене типа переплета
 */
function showBindingTypeChangeNotification(previousValue, optionsConfig) {
    if (previousValue === 'hard' && !optionsConfig.hard) {
        showNotification("Твердый переплет недоступен для выбранного типа бумаги обложки. Выберите бумагу 115 г/м².");
    } else if (previousValue === 'soft' && !optionsConfig.soft) {
        showNotification("Мягкий переплет недоступен для бумаги 115 г/м². Выберите другой тип бумаги обложки.");
    }
}

/**
 * Обновляет стили для опций переплета
 */
function updateBindingOptionsStyles() {
    const styleId = 'bindingOptionsStyles';
    let style = getCachedElement(styleId);
    
    if (!style) {
        style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #bookBindingType option:disabled {
                color: #999;
                background-color: #f5f5f5;
            }
            #bookBindingType option {
                color: #000;
            }
        `;
        document.head.appendChild(style);
        elementCache.set(styleId, style);
    }
}

/**
 * Функция debounce для оптимизации частых вызовов
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Инициализирует все обработчики валидации
 */
function initializeValidationHandlers() {
    setupAllButtons();
    setupVisitingQuantityControl();
    
    // Обработчики для динамического обновления
    const bindingTypeSelect = getCachedElement('bindingType');
    if (bindingTypeSelect) {
        bindingTypeSelect.addEventListener('change', () => {
            updateVisibility();
            calculateCost();
        });
    }
    
    const formatSelect = getCachedElement('formatType');
    if (formatSelect) {
        formatSelect.addEventListener('change', checkBindingAvailability);
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', initializeValidationHandlers);