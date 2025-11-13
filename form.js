// ФУНКЦИИ РАБОТЫ С ФОРМОЙ И ДАННЫМИ
// =============================================

function handleSizeChange() {
    const width = parseInt(document.getElementById('width').value) || 0;
    const height = parseInt(document.getElementById('height').value) || 0;
    const detectedFormat = detectFormatBySize(width, height);
    const formatSelect = document.getElementById('formatType');
    if (detectedFormat && formatSelect) {
        formatSelect.value = detectedFormat;
        document.getElementById('width').value = FORMAT_SIZES[detectedFormat].width;
        document.getElementById('height').value = FORMAT_SIZES[detectedFormat].height;
    }
    else if (width > 0 && height > 0)
        formatSelect.value = "";
    calculateCost();
}

function handleFormatChange() {
    const formatSelect = document.getElementById('formatType');
    const formatValue = formatSelect.value;
    if (formatValue && FORMAT_SIZES[formatValue]) {
        document.getElementById('width').value = FORMAT_SIZES[formatValue].width;
        document.getElementById('height').value = FORMAT_SIZES[formatValue].height;
    } else if (!formatValue) {
        const width = document.getElementById('width').value || 0;
        const height = document.getElementById('height').value || 0;
        if (!width || !height) {
            document.getElementById('width').value = 297;
            document.getElementById('height').value = 210;
        }
    }
    checkBindingAvailability();
    checkGluingAvailability();
    calculateCost();
}

// Вспомогательная функция для безопасного получения чисел
function safeGetNumber(id, defaultValue = 0) {
    const value = getElementValue(id, defaultValue.toString());
    const num = parseInt(value);
    return isNaN(num) ? defaultValue : num;
}

function getFormData() {
    const productType = getElementValue('productType', 'sheet');
    const isVisiting = productType === 'visiting';
    const isBooklet = productType === 'booklet';
    const isBook = productType === 'book';
    
    let data = {
        id: document.getElementById('productId').value || generateId(),
        type: productType,
        name: document.getElementById('productName').value || `${getProductTypeName(productType)} ${productCounter[productType] || 1}`,
        kras: isVisiting ? safeGetNumber('visitingColorType', 1) : 
              isBooklet ? safeGetNumber('bookletColorType', 2) :
              isBook ? 0 :
              safeGetNumber('colorType', 1),
        item: isVisiting ? (function() {
            let visitingQuantity = safeGetNumber('visitingQuantity', 96);
            if (visitingQuantity % 24 !== 0)
                visitingQuantity = Math.ceil(visitingQuantity / 24) * 24;
            if (visitingQuantity < 96)
                visitingQuantity = 96;
            return visitingQuantity;
        })() : isBooklet ? safeGetNumber('bookletQuantity', 100) :
              isBook ? 0 :
              safeGetNumber('quantity', 100),
        razmer: isVisiting ? 0 : isBooklet ? 2 : isBook ? 0 : safeGetNumber('formatType', 3),
        pap: isVisiting ? safeGetNumber('visitingPaperType', 10) : 
             isBooklet ? safeGetNumber('bookletPaperType', 2) :
             isBook ? 0 :
             safeGetNumber('paperType', 2),
        width: isVisiting ? 50 : isBooklet ? 210 : isBook ? 0 : safeGetNumber('width', 0),
        height: isVisiting ? 90 : isBooklet ? 297 : isBook ? 0 : safeGetNumber('height', 0),
        postprintRequired: document.getElementById('postprintRequired') ? document.getElementById('postprintRequired').checked : false
    };

    if (isBook) {
        data.bookQuantity = safeGetNumber('bookQuantity', 10);
        data.bookBwPages = safeGetNumber('bookBwPages', 0);
        data.bookColorPages = safeGetNumber('bookColorPages', 0);
        data.bookFormat = getElementValue('bookFormat', 'A4');
        data.bookPaper = safeGetNumber('bookPaper', 1);
        
        data.bookCoverNotRequired = getElementChecked('bookCoverNotRequired', false);
        data.bookCoverColorType = getElementValue('bookCoverColorType', '1+1');
        data.bookCoverPaper = safeGetNumber('bookCoverPaper', 1);
        data.bookCoverLamination = safeGetNumber('bookCoverLamination', 0);
        
        data.bookBindingType = getElementValue('bookBindingType', 'staple');
    } else if (isVisiting) {
        data.kras = safeGetNumber('visitingColorType', 1);
        let visitingQuantity = safeGetNumber('visitingQuantity', 96);
        if (visitingQuantity % 24 !== 0) {
            visitingQuantity = Math.ceil(visitingQuantity / 24) * 24;
        }
        if (visitingQuantity < 96) visitingQuantity = 96;
        data.item = visitingQuantity;
        data.pap = safeGetNumber('visitingPaperType', 10);
        data.width = 50;
        data.height = 90;
        
        data.visitingCornerRoundingRequired = getElementChecked('visitingCornerRoundingRequired', false);
        data.visitingCornerRoundingSheets = safeGetNumber('visitingCornerRoundingSheets', 0);
        data.visitingLaminationRequired = getElementChecked('visitingLaminationRequired', false);
        data.visitingLaminationType = safeGetNumber('visitingLaminationType', 1);
    } else if (isBooklet) {
        data.kras = safeGetNumber('bookletColorType', 2);
        data.item = safeGetNumber('bookletQuantity', 100);
        data.pap = safeGetNumber('bookletPaperType', 2);
        
        const bookletSize = document.querySelector('input[name="bookletSize"]:checked');
        data.bookletSize = bookletSize ? bookletSize.value : 'A4';
        
        if (data.bookletSize === 'A3') {
            data.width = 297;
            data.height = 420;
            data.razmer = 1;
        } else {
            data.width = 210;
            data.height = 297;
            data.razmer = 2;
        }
        
        data.bookletEmbossingRequired = getElementChecked('bookletEmbossingRequired', false);
        data.bookletEmbossingHits = safeGetNumber('bookletEmbossingHits', 0);
        data.bookletLaminationRequired = getElementChecked('bookletLaminationRequired', false);
        data.bookletLaminationType = safeGetNumber('bookletLaminationType', 1);
    } else {
        data.kras = safeGetNumber('colorType', 1);
        data.item = safeGetNumber('quantity', 100);
        data.razmer = safeGetNumber('formatType', 2);
        data.pap = safeGetNumber('paperType', 2);
        data.width = safeGetNumber('width', 0);
        data.height = safeGetNumber('height', 0);
        data.cornerRoundingSheets = safeGetNumber('cornerRoundingSheets', 0);
        
        if (data.postprintRequired) {
            const postprintOptions = ['embossing', 'dieCutting', 'lamination', 'scoring', 'folding', 'cornerRounding', 'numbering', 'perforation', 'binding'];
            postprintOptions.forEach(option => {
                data[option + 'Required'] = getElementChecked(option + 'Required', false);
                if (option === 'lamination' || option === 'binding') {
                    data[option + 'Type'] = option === 'lamination' ? 
                        safeGetNumber('laminationType', 1) : 
                        getElementValue('bindingType', 'staple');
                } else if (option !== 'binding') {
                    data[option + 'Hits'] = safeGetNumber(option + 'Hits', 0);
                }
            });
            
            data.bindingSheets = safeGetNumber('bindingSheets', 0);
            data.bindingCount = safeGetNumber('bindingCount', 1);
            data.bindingWithCover = getElementChecked('bindingWithCover', false);
            data.stapleBindingCount = safeGetNumber('stapleBindingCount', 1);
        }
    }
    
    return data;
}

function fillForm(product) {
    if (!product) return;
    const setElementValue = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.value = value;
    };

    const setElementChecked = (id, checked) => {
        const element = document.getElementById(id);
        if (element) element.checked = checked;
    };

    document.getElementById('productId').value = product.id;
    document.getElementById('productType').value = product.type;
    document.getElementById('productName').value = product.name;
    if (product.type === 'book') {
        setElementValue('bookQuantity', product.bookQuantity || 10);
        setElementValue('bookBwPages', product.bookBwPages || 0);
        setElementValue('bookColorPages', product.bookColorPages || 0);
        setElementValue('bookFormat', product.bookFormat || 'A4');
        setElementValue('bookPaper', product.bookPaper || 1);
        
        setElementChecked('bookCoverNotRequired', product.bookCoverNotRequired || false);
        setElementValue('bookCoverColorType', product.bookCoverColorType || '1+1');
        setElementValue('bookCoverPaper', product.bookCoverPaper || 1);
        setElementValue('bookCoverLamination', product.bookCoverLamination || 0);
        
        setElementValue('bookBindingType', product.bookBindingType || 'staple');
    } else if (product.type === 'visiting') {
        document.getElementById('visitingColorType').value = product.kras;
        document.getElementById('visitingQuantity').value = product.item;
        document.getElementById('visitingPaperType').value = product.pap;
        document.getElementById('visitingCornerRoundingRequired').checked = product.visitingCornerRoundingRequired || false;
        document.getElementById('visitingCornerRoundingSheets').value = product.visitingCornerRoundingSheets || 0;
        document.getElementById('visitingLaminationRequired').checked = product.visitingLaminationRequired || false;
        document.getElementById('visitingLaminationType').value = product.visitingLaminationType || 1;
    } else if (product.type === 'booklet') {
        document.getElementById('bookletColorType').value = product.kras;
        document.getElementById('bookletQuantity').value = product.item;
        document.getElementById('bookletPaperType').value = product.pap;
        const sizeRadios = document.querySelectorAll('input[name="bookletSize"]');
        sizeRadios.forEach(radio => { if (radio.value === product.bookletSize) radio.checked = true; });
        document.getElementById('bookletEmbossingRequired').checked = product.bookletEmbossingRequired || false;
        document.getElementById('bookletEmbossingHits').value = product.bookletEmbossingHits || 0;
        document.getElementById('bookletLaminationRequired').checked = product.bookletLaminationRequired || false;
        document.getElementById('bookletLaminationType').value = product.bookletLaminationType || 1;
    } else {
        document.getElementById('colorType').value = product.kras;
        document.getElementById('quantity').value = product.item;
        document.getElementById('formatType').value = product.razmer;
        document.getElementById('paperType').value = product.pap;
        document.getElementById('width').value = product.width;
        document.getElementById('height').value = product.height;
    }
    document.getElementById('postprintRequired').checked = product.postprintRequired || false;
    if (product.postprintRequired && product.type !== 'book') {
        document.getElementById('embossingRequired').checked = product.embossingRequired || false;
        document.getElementById('embossingHits').value = product.embossingHits || 0;
        document.getElementById('dieCuttingRequired').checked = product.dieCuttingRequired || false;
        document.getElementById('dieCuttingHits').value = product.dieCuttingHits || 0;
        document.getElementById('laminationRequired').checked = product.laminationRequired || false;
        document.getElementById('laminationType').value = product.laminationType || 1;
        document.getElementById('scoringRequired').checked = product.scoringRequired || false;
        document.getElementById('scoringHits').value = product.scoringHits || 0;
        document.getElementById('foldingRequired').checked = product.foldingRequired || false;
        document.getElementById('foldingHits').value = product.foldingHits || 0;
        document.getElementById('cornerRoundingRequired').checked = product.cornerRoundingRequired || false;
        document.getElementById('cornerRoundingSheets').value = product.cornerRoundingSheets || 0;
        document.getElementById('numberingRequired').checked = product.numberingRequired || false;
        document.getElementById('numberingSheets').value = product.numberingSheets || 0;
        document.getElementById('perforationRequired').checked = product.perforationRequired || false;
        document.getElementById('perforationSheets').value = product.perforationSheets || 0;
        document.getElementById('bindingRequired').checked = product.bindingRequired || false;
        document.getElementById('bindingSheets').value = product.bindingSheets || 0;
        document.getElementById('bindingCount').value = product.bindingCount || 1;
        document.getElementById('bindingWithCover').checked = product.bindingWithCover || false;
        if (document.getElementById('bindingType')) document.getElementById('bindingType').value = product.bindingType || 'staple';
        document.getElementById('stapleBindingCount').value = product.stapleBindingCount || 1;
    }
    currentProductId = product.id;
    updateVisibility();
}

function updateVisibility() {
    const productType = document.getElementById('productType').value;
    const isBook = productType === 'book';
    const postprintRequired = document.getElementById('postprintRequired').checked;
    const postprintOptions = document.getElementById('postprintOptions');
    if (postprintOptions) postprintOptions.style.display = (postprintRequired && productType !== 'book') ? 'block' : 'none';
    const options = [
        'embossing',
        'dieCutting',
        'lamination',
        'scoring',
        'folding',
        'cornerRounding',
        'numbering',
        'perforation',
        'binding',
        'visitingCornerRounding',
        'bookletEmbossing',
        'bookletLamination',
        'visitingLamination'];
    options.forEach(option => {
        const checkbox = document.getElementById(option + 'Required');
        const optionsDiv = document.getElementById(option + 'Options');
        if (checkbox && optionsDiv)
            optionsDiv.style.display = checkbox.checked ? 'block' : 'none';
    });
    const visitingPaperType = document.getElementById('visitingPaperType');
    const visitingLaminationRequired = document.getElementById('visitingLaminationRequired');
    const visitingLaminationOptions = document.getElementById('visitingLaminationOptions');
    if (visitingPaperType && visitingLaminationRequired && visitingLaminationOptions) {
        const isLaminationAvailable = visitingPaperType.value === '10'; // 300 г/м²
        if (!isLaminationAvailable) {
            visitingLaminationRequired.checked = false;
            visitingLaminationOptions.style.display = 'none';
        }
        visitingLaminationRequired.disabled = !isLaminationAvailable;
        visitingLaminationRequired.parentElement.style.opacity = isLaminationAvailable ? '1' : '0.5';
        if (isLaminationAvailable && visitingLaminationRequired.checked)
            visitingLaminationOptions.style.display = 'block';
    }
    // Показываем/скрываем блоки книг
    const bookSections = document.querySelectorAll('.book-only');
    bookSections.forEach(section => {
        section.style.display = isBook ? 'block' : 'none';
    });
    // Скрываем поля листовой печати при выборе книг
    const notForBookElements = document.querySelectorAll('.not-for-book');
    notForBookElements.forEach(element => {
        element.style.display = isBook ? 'none' : '';
    });
    // Обработка обложки
    const coverNotRequired = document.getElementById('bookCoverNotRequired');
    const coverSections = document.getElementById('bookCoverSections');
    if (coverNotRequired && coverSections) {
        coverSections.style.opacity = coverNotRequired.checked ? '0.5' : '1';
        coverSections.style.pointerEvents = coverNotRequired.checked ? 'none' : 'auto';
    }
    
    // Обновление доступности переплета
    updateBookBindingOptions();
    const bindingType = document.getElementById('bindingType') ? document.getElementById('bindingType').value : 'staple';
    const spiralOptions = document.getElementById('spiralOptions');
    const stapleOptions = document.getElementById('stapleOptions');
    if (spiralOptions)
        spiralOptions.style.display = bindingType === 'spiral' ? 'block' : 'none';
    if (stapleOptions)
        stapleOptions.style.display = bindingType === 'staple' ? 'block' : 'none';
    checkBindingAvailability();
    setTimeout(calculateCost, 10);
}

function updateProductName(productType) {
    const nameField = document.getElementById('productName');
    if (nameField && (!nameField.value || nameField.value.includes('Листовая печать') || 
        nameField.value.includes('Визитки') || nameField.value.includes('Лифлеты') || nameField.value.includes('Книги'))) {
        nameField.value = `${getProductTypeName(productType)} ${productCounter[productType] || 1}`;
    }
}

function toggleFieldsVisibility(productType) {
    document.body.classList.remove('visiting-card-selected', 'booklet-selected', 'book-selected');
    resetCostDisplay();
    if (productType === 'visiting') {
        document.body.classList.add('visiting-card-selected');
        const quantityGroup = document.querySelector('.form-group:has(#quantity)');
        if (quantityGroup) quantityGroup.style.display = 'none';
        const bookletQuantityGroup = document.querySelector('.form-group:has(#bookletQuantity)');
        if (bookletQuantityGroup) bookletQuantityGroup.style.display = 'none';
        const bookQuantityGroup = document.querySelector('.form-group:has(#bookQuantity)');
        if (bookQuantityGroup) bookQuantityGroup.style.display = 'none';
        const visitingQuantityGroup = document.querySelector('.form-group:has(#visitingQuantity)');
        if (visitingQuantityGroup) visitingQuantityGroup.style.display = 'block';
    } else if (productType === 'booklet') {
        document.body.classList.add('booklet-selected');
        const quantityGroup = document.querySelector('.form-group:has(#quantity)');
        if (quantityGroup) quantityGroup.style.display = 'none';
        const visitingQuantityGroup = document.querySelector('.form-group:has(#visitingQuantity)');
        if (visitingQuantityGroup) visitingQuantityGroup.style.display = 'none';
        const bookQuantityGroup = document.querySelector('.form-group:has(#bookQuantity)');
        if (bookQuantityGroup) bookQuantityGroup.style.display = 'none';
        const bookletQuantityGroup = document.querySelector('.form-group:has(#bookletQuantity)');
        if (bookletQuantityGroup) bookletQuantityGroup.style.display = 'block';
    } else if (productType === 'book') {
        document.body.classList.add('book-selected'); // Добавляем класс для книг
    } else {
        const quantityGroup = document.querySelector('.form-group:has(#quantity)');
        if (quantityGroup) quantityGroup.style.display = 'block';
        const visitingQuantityGroup = document.querySelector('.form-group:has(#visitingQuantity)');
        if (visitingQuantityGroup) visitingQuantityGroup.style.display = 'none';
        const bookletQuantityGroup = document.querySelector('.form-group:has(#bookletQuantity)');
        if (bookletQuantityGroup) bookletQuantityGroup.style.display = 'none';
        const bookQuantityGroup = document.querySelector('.form-group:has(#bookQuantity)');
        if (bookQuantityGroup) bookQuantityGroup.style.display = 'none';
    }
    updateContainerVisibility(productType);
}

function updateBookBindingOptions() {
    const productType = document.getElementById('productType').value;
    const coverPaper = document.getElementById('bookCoverPaper');
    const bindingType = document.getElementById('bookBindingType');
    
    if (!coverPaper || !bindingType) return;
    
    // Для книг все опции переплета всегда доступны
    if (productType === 'book') {
        const options = bindingType.options;
        for (let i = 0; i < options.length; i++) {
            const option = options[i];
            option.disabled = false;
            option.style.color = '';
        }
        return;
    }
}


function updateContainerVisibility(productType) {
    const mockupContainer = document.querySelector('.mockup-container');
    const resultContainer = document.querySelector('.result-container');
    if (mockupContainer && resultContainer) {
        if (productType === 'visiting') {
            mockupContainer.style.display = 'block';
            document.querySelector('.result-title').textContent = 'Стоимость визиток';
            setTimeout(() => { renderSheetLayout(24, 'visiting'); }, 10);
        } else if (productType === 'booklet') {
            mockupContainer.style.display = 'block';
            document.querySelector('.result-title').textContent = 'Стоимость лифлетов';
            setTimeout(() => {
                const product = getFormData();
                const costResult = calculateProductCost(product);
                renderSheetLayout(costResult.itemsPerSheet, 'booklet', product.width, product.height);
            }, 10);
        } else if (productType === 'book') {
            mockupContainer.style.display = 'none'; // Полностью скрываем макет для книг
            document.querySelector('.result-title').textContent = 'Стоимость книги';
        } else {
            mockupContainer.style.display = 'block';
            document.querySelector('.result-title').textContent = 'Стоимость текущего изделия';
        }
    }
}