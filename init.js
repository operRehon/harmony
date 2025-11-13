// =============================================
// ИНИЦИАЛИЗАЦИЯ
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    // Загрузка данных из localStorage
    loadProductCounterFromStorage();
    loadProductsFromStorage();
    setupValidationHandlers();
    const initialProductType = document.getElementById('productType').value;
    toggleFieldsVisibility(initialProductType);
    updateVisibility();
    
    // Загрузка состояния формы с задержкой для стабильности
    setTimeout(() => { 
        try {
            loadFormStateFromStorage(); 
        } catch (error) {
            console.warn('Не удалось загрузить состояние формы:', error);
            resetForm();
        }
    }, 200);
    
    // Инициализация пустой формы если нет данных
    if (products.length === 0 && !localStorage.getItem(STORAGE_KEYS.FORM_STATE)) {
        resetForm();
    }
    const bookInputs = ['bookQuantity', 'bookBwPages', 'bookColorPages', 'bookFormat', 'bookPaper', 
                       'bookCoverColorType', 'bookCoverPaper', 'bookCoverLamination', 'bookBindingType'];
    
    bookInputs.forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) {
            input.addEventListener('change', calculateCost);
        }
    });
    
    const bookCoverCheckbox = document.getElementById('bookCoverNotRequired');
    if (bookCoverCheckbox) {
        bookCoverCheckbox.addEventListener('change', function() {
            updateVisibility();
            calculateCost();
        });
    }
    
    const bookCoverPaper = document.getElementById('bookCoverPaper');
    if (bookCoverPaper) {
        bookCoverPaper.addEventListener('change', function() {
            updateBookBindingOptions();
            calculateCost();
        });
    }
    
    // Настройка кнопок и контролов
    setupAllButtons();
    setupVisitingQuantityControl();
    
    // Автосохранение состояния формы
    const formElementsForAutoSave = document.querySelectorAll('select, input, textarea');
    formElementsForAutoSave.forEach(element => {
        element.addEventListener('change', handleFormChange);
        element.addEventListener('input', handleFormChange);
    });

    // Обработчики изменения размеров
    const widthInput = document.getElementById('width');
    const heightInput = document.getElementById('height');
    if (widthInput) widthInput.addEventListener('input', handleSizeChange);
    if (heightInput) heightInput.addEventListener('input', handleSizeChange);
    
    // Обработчики для буклетов
    document.querySelectorAll('input[name="bookletSize"]').forEach(radio => {
        radio.addEventListener('change', function() { calculateCost(); });
    });

    // Настройка обработчиков постпечатной обработки
    setupPostprintHandlers();

    // Обработчик изменения типа продукта
    const productTypeSelect = document.getElementById('productType');
    if (productTypeSelect) {
        productTypeSelect.addEventListener('change', function() {
            const productType = this.value;
            updateProductName(productType);
            toggleFieldsVisibility(productType);
            updateVisibility();
            
            if (currentProductId === null) {
                resetForm(); 
            } else { 
                calculateCost(); 
            }
            
            setTimeout(() => {
                const product = getFormData();
                const costResult = calculateProductCost(product);
            }, 10);
        });
    }

    // Обработчики для визиток
    const visitingLaminationRequired = document.getElementById('visitingLaminationRequired');
    const visitingLaminationType = document.getElementById('visitingLaminationType');
    const visitingPaperType = document.getElementById('visitingPaperType');
    
    if (visitingLaminationRequired) {
        visitingLaminationRequired.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }
    
    if (visitingLaminationType) {
        visitingLaminationType.addEventListener('change', function() { 
            calculateCost(); 
        });
    }
    
    if (visitingPaperType) {
        visitingPaperType.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }


    // Настройка обработчиков постпечатной обработки
    function setupPostprintHandlers() {
        const postprintCheckboxes = [
            'embossing', 'dieCutting', 'lamination', 'scoring', 'folding', 
            'cornerRounding', 'numbering', 'perforation', 'binding'
        ];
        
        postprintCheckboxes.forEach(option => {
            const checkbox = document.getElementById(option + 'Required');
            if (checkbox) {
                checkbox.addEventListener('change', function() { 
                    updateVisibility(); 
                    calculateCost(); 
                });
            }
            
            // Добавляем обработчики для полей ввода
            const inputFields = ['Hits', 'Sheets', 'Type', 'Count'];
            inputFields.forEach(suffix => {
                const input = document.getElementById(option + suffix);
                if (input) {
                    input.addEventListener('change', calculateCost);
                    input.addEventListener('input', calculateCost);
                }
            });
        });
    }

    // Обработчики для буклетов
    const bookletEmbossingRequired = document.getElementById('bookletEmbossingRequired');
    const bookletLaminationRequired = document.getElementById('bookletLaminationRequired');
    
    if (bookletEmbossingRequired) {
        bookletEmbossingRequired.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }
    
    if (bookletLaminationRequired) {
        bookletLaminationRequired.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }

    // Обработчики для общей постпечатной обработки
    const postprintRequired = document.getElementById('postprintRequired');
    if (postprintRequired) {
        postprintRequired.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }

    // Обработчики для различных типов постпечатной обработки
    const postprintOptions = [
        'embossing', 'dieCutting', 'lamination', 'scoring', 'folding', 
        'cornerRounding', 'numbering', 'perforation', 'binding', 
        'visitingLamination', 'visitingCornerRounding'
    ];
    
    postprintOptions.forEach(option => {
        const checkbox = document.getElementById(option + 'Required');
        if (checkbox) {
            checkbox.addEventListener('change', function() { 
                updateVisibility(); 
                calculateCost(); 
            });
        }
    });

    // Обработчики изменений для расчета стоимости
    const formElementsForCalc = document.querySelectorAll('select, input[type="number"], input[type="text"]');
    formElementsForCalc.forEach(element => {
        element.addEventListener('change', calculateCost);
        element.addEventListener('input', calculateCost);
    });

    // Обработчик кнопки сохранения
    const saveProductBtn = document.getElementById('saveProductBtn');
    if (saveProductBtn) {
        saveProductBtn.addEventListener('click', addProduct);
    }

    const bookPagesInputs = ['bookBwPages', 'bookColorPages'];
    bookPagesInputs.forEach(inputId => {
        const input = document.getElementById(inputId);
        if (input) {
            input.addEventListener('change', validateBookPages);
        }
    });

    // Закрытие уведомлений
    const notificationClose = document.querySelector('.notification-close');
    if (notificationClose) {
        notificationClose.addEventListener('click', function() {
            document.getElementById('notification').classList.remove('show');
        });
    }

    // Проверка предложения визиток
    if (widthInput) widthInput.addEventListener('change', function() { 
        setTimeout(checkVisitingCardSuggestion, 100); 
    });
    if (heightInput) heightInput.addEventListener('change', function() { 
        setTimeout(checkVisitingCardSuggestion, 100); 
    });

    // Дополнительные обработчики
    const formatSelect = document.getElementById('formatType');
    if (formatSelect) {
        formatSelect.addEventListener('change', handleFormatChange);
    }
    
    const bindingTypeSelect = document.getElementById('bindingType');
    if (bindingTypeSelect) {
        bindingTypeSelect.addEventListener('change', function() { 
            updateVisibility(); 
            calculateCost(); 
        });
    }

    // Первоначальный расчет и отображение
    calculateCost();
    renderProductsList();
    
    if (products.length > 0) {
        showNotification(`Загружено ${products.length} изделий`, true);
    }
});