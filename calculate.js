// ФУНКЦИИ РАСЧЕТА СТОИМОСТИ
// =============================================

function calculateProductCost(product) {
    try {
        switch (product.type) {
            case 'visiting': return calculateVisitingCardCost(product);
            case 'booklet': return calculateRefletCost(product);
            case 'book': return calculateBookCost(product);
            default: return calculateSheetCost(product);
        }
    } catch (error) {
        console.error('Ошибка в calculateProductCost:', error);
        return getDefaultCostResult();
    }
}

function getDefaultCostResult() {
    return {
        totalCost: 0,
        costPrintOnly: 0,
        costPaperOnly: 0,
        itemRez: 0,
        embossingCost: 0,
        dieCuttingCost: 0,
        laminationCost: 0,
        scoringCost: 0,
        foldingCost: 0,
        cornerRoundingCost: 0,
        numberingCost: 0,
        perforationCost: 0,
        bindingCost: 0,
        bookletScoringCost: 0,
        bookBodyCost: 0,
        bookCoverCost: 0,
        bookBindingCost: 0,
        bookBodySheets: 0,
        bookCoverSheets: 0,
        itemsPerSheet: 1,
        sheetsUsed: 1
    };
}

function calculateItemsPerSheet(width, height) {
    try {
        if (!width || !height || width <= 0 || height <= 0)
            return 1;
        const itemWidth = width + CUT_MARGIN;
        const itemHeight = height + CUT_MARGIN;
        if (itemWidth > SHEET_WIDTH || itemHeight > SHEET_HEIGHT)
            return 1;
        const horizontalCount = Math.floor(SHEET_WIDTH / itemWidth);
        const horizontalRows = Math.floor(SHEET_HEIGHT / itemHeight);
        const horizontalTotal = horizontalCount * horizontalRows;
        const verticalCount = Math.floor(SHEET_WIDTH / itemHeight);
        const verticalRows = Math.floor(SHEET_HEIGHT / itemWidth);
        const verticalTotal = verticalCount * verticalRows;
        return Math.max(horizontalTotal, verticalTotal, 1);
    } catch (error) {
        console.error('Ошибка в calculateItemsPerSheet:', error);
        return 1;
    }
}

function calculateSheetCost(product) {
    try {
        const kras = product.kras || 1;
        const item = product.item || 1;
        const razmer = product.razmer || 2;
        const pap = product.pap || 2;
        const width = product.width || (FORMAT_SIZES[razmer] ? FORMAT_SIZES[razmer].width : 148);
        const height = product.height || (FORMAT_SIZES[razmer] ? FORMAT_SIZES[razmer].height : 210);
        
        let itemsPerSheet = calculateItemsPerSheet(width, height);
        const sheetsRequired = Math.ceil(item / itemsPerSheet);
        const itemsPerA = item / itemsPerSheet;
        
        let quantityCategory;
        const baseQuantity = 5 * itemsPerSheet;
        if (item <= baseQuantity)
            quantityCategory = 0;
        else if (item <= 10 * itemsPerSheet)
            quantityCategory = 1;
        else if (item <= 50 * itemsPerSheet)
            quantityCategory = 2;
        else if (item <= 100 * itemsPerSheet)
            quantityCategory = 3;
        else if (item <= 500 * itemsPerSheet)
            quantityCategory = 4;
        else
            quantityCategory = 5;
            
        let costPrintOnly = 0;
        if (kras === 1)
            costPrintOnly = KRAS1_PRICES[quantityCategory] * itemsPerA * DOLLARS;
        else if (kras === 2)
            costPrintOnly = KRAS2_PRICES[quantityCategory] * itemsPerA * DOLLARS;
        else if (kras === 3)
            costPrintOnly = KRAS3_PRICE * itemsPerA * DOLLARS;
        else if (kras === 4)
            costPrintOnly = KRAS4_PRICE * itemsPerA * DOLLARS;
        else if (kras === 5)
            costPrintOnly = (KRAS1_PRICES[quantityCategory] + KRAS3_PRICE) * itemsPerA * DOLLARS;
            
        let costPaperOnly = 0;
        if (pap >= 1 && pap <= 12) {
            if (!((kras === 3 || kras === 4) && pap === 1)) 
                costPaperOnly = PAPER_PRICES[pap-1] * itemsPerA * DOLLARS;
        }
        
        const cuttingCost = ((itemsPerSheet/2) + 4) * CUTTING_PRICE_PER_HIT;
        let result = costPrintOnly + costPaperOnly + cuttingCost;
        
        let additionalCosts = calculateAdditionalCosts(product, sheetsRequired, item, razmer);
        result += additionalCosts.total;
        result = roundUpTo10(result);
        
        return {
            totalCost: result,
            costPrintOnly: costPrintOnly,
            costPaperOnly: costPaperOnly,
            itemRez: cuttingCost,
            ...additionalCosts,
            itemsPerSheet: itemsPerSheet,
            sheetsUsed: sheetsRequired
        };
    } catch (error) {
        console.error('Ошибка в calculateSheetCost:', error);
        return getDefaultCostResult();
    }
}

function calculateAdditionalCosts(product, totalSheets, item, razmer) {
    let costs = {
        embossingCost: 0, dieCuttingCost: 0, laminationCost: 0, scoringCost: 0,
        foldingCost: 0, cornerRoundingCost: 0, numberingCost: 0, perforationCost: 0,
        bindingCost: 0, bookletScoringCost: 0, total: 0
    };

    try {
        // Добавляем безопасное получение числовых значений
        const safeNumber = (value, defaultValue = 0) => {
            if (value === undefined || value === null) return defaultValue;
            const num = parseInt(value);
            return isNaN(num) ? defaultValue : num;
        };

        if (product.type === 'booklet') {
            costs.bookletScoringCost = 2 * SCORING_PRICE_PER_HIT * item * DOLLARS;
            if (product.bookletEmbossingRequired && product.bookletEmbossingHits >= 20) {
                const bookletEmbossingHits = safeNumber(product.bookletEmbossingHits, 0);
                const pricePerHit = getPricePerHit(bookletEmbossingHits);
                costs.embossingCost = (EMBOSSING_SETUP * DOLLARS) + (bookletEmbossingHits * pricePerHit * DOLLARS);
            }
            if (product.bookletLaminationRequired) {
                const laminationType = safeNumber(product.bookletLaminationType, 1);
                costs.laminationCost = LAMINATION_PRICES[laminationType] * totalSheets * DOLLARS;
            }
        }
        
        if (product.type === 'visiting') {
            if (product.visitingCornerRoundingRequired && product.visitingCornerRoundingSheets > 0) {
                const visitingCornerRoundingSheets = safeNumber(product.visitingCornerRoundingSheets, 0);
                costs.cornerRoundingCost = visitingCornerRoundingSheets * CORNER_ROUNDING_PRICE * DOLLARS;
            }
        }
        
        if (product.type === 'sheet') {
            // Добавляем безопасное получение значений
            const embossingHits = safeNumber(product.embossingHits, 0);
            const dieCuttingHits = safeNumber(product.dieCuttingHits, 0);
            const scoringHits = safeNumber(product.scoringHits, 0);
            const foldingHits = safeNumber(product.foldingHits, 0);
            const cornerRoundingSheets = safeNumber(product.cornerRoundingSheets, 0);
            const numberingSheets = safeNumber(product.numberingSheets, 0);
            const perforationSheets = safeNumber(product.perforationSheets, 0);
            const bindingSheets = safeNumber(product.bindingSheets, 0);
            const bindingCount = safeNumber(product.bindingCount, 1);
            const stapleBindingCount = safeNumber(product.stapleBindingCount, 1);
            const laminationType = safeNumber(product.laminationType, 1);

            if (product.embossingRequired && embossingHits >= 20) {
                const pricePerHit = getPricePerHit(embossingHits);
                costs.embossingCost = (EMBOSSING_SETUP * DOLLARS) + (embossingHits * pricePerHit * DOLLARS);
            }
            
            if (product.dieCuttingRequired && dieCuttingHits >= 20) {
                const pricePerHit = getPricePerHit(dieCuttingHits);
                costs.dieCuttingCost = (DIE_CUTTING_SETUP * DOLLARS) + (dieCuttingHits * pricePerHit * DOLLARS);
            }
            
            if (product.laminationRequired) {
                costs.laminationCost = LAMINATION_PRICES[laminationType] * totalSheets * DOLLARS;
            }
            
            if (product.scoringRequired) {
                costs.scoringCost = scoringHits * SCORING_PRICE_PER_HIT * item * DOLLARS;
            }
            
            if (product.foldingRequired) {
                costs.foldingCost = foldingHits * FOLDING_PRICE_PER_HIT * item * DOLLARS;
            }
            
            if (product.cornerRoundingRequired) {
                costs.cornerRoundingCost = cornerRoundingSheets * CORNER_ROUNDING_PRICE * DOLLARS;
            }
            
            // ИСПРАВЛЕНИЕ: Добавляем расчет нумерации
            if (product.numberingRequired) {
                const numberingSheetsValue = safeNumber(product.numberingSheets, 0);
                costs.numberingCost = numberingSheetsValue * NUMBERING_PRICE * DOLLARS;
                console.log('Нумерация расчет:', numberingSheetsValue, NUMBERING_PRICE, DOLLARS, costs.numberingCost);
            }
            
            // ИСПРАВЛЕНИЕ: Добавляем расчет перфорации
            if (product.perforationRequired) {
                const perforationSheetsValue = safeNumber(product.perforationSheets, 0);
                costs.perforationCost = perforationSheetsValue * PERFORATION_PRICE * DOLLARS;
                console.log('Перфорация расчет:', perforationSheetsValue, PERFORATION_PRICE, DOLLARS, costs.perforationCost);
            }
            
            if (product.bindingRequired) {
                if (product.bindingType === 'spiral' && (razmer === 1 || razmer === 2))
                    costs.bindingCost = getBindingPrice(bindingSheets, razmer, product.bindingWithCover) * bindingCount * DOLLARS;
                else if (product.bindingType === 'staple')
                    costs.bindingCost = stapleBindingCount * 25;
            }
        }
        
        costs.total = Object.values(costs).reduce((sum, cost) => sum + (typeof cost === 'number' ? cost : 0), 0);
    } catch (error) {
        console.error('Ошибка в calculateAdditionalCosts:', error);
    }
    
    return costs;
}

function calculateVisitingCardCost(product) {
    try {
        let kras = product.kras || 1;
        let item = product.item || 96;
        const pap = product.pap || 10;
        
        if (item % 24 !== 0)
            item = Math.ceil(item / 24) * 24;
            
        let categoryIndex = 3;
        if (item >= 96 && item <= 311)
            categoryIndex = 0;
        else if (item >= 312 && item <= 499)
            categoryIndex = 1;
        else if (item >= 500 && item <= 959)
            categoryIndex = 2;
            
        const priceKey = `${kras}_${pap}`;
        let pricePerItem = VISITING_CARD_PRICES[priceKey]?.[categoryIndex] || 0;
        
        if (product.visitingLaminationRequired && product.visitingLaminationType && pap === 10) {
            if (product.visitingLaminationType == 1) 
                pricePerItem = VISITING_CARD_PRICES_MATTE_LAMINATION[priceKey]?.[categoryIndex] || pricePerItem;
            else if (product.visitingLaminationType == 2) 
                pricePerItem = VISITING_CARD_PRICES_SOFT_TOUCH_LAMINATION[priceKey]?.[categoryIndex] || pricePerItem;
        }
        
        let totalCost = pricePerItem * item;
        const totalSheets = Math.ceil(item / 24);
        
        let visitingCornerRoundingCost = 0;
        if (product.visitingCornerRoundingRequired && product.visitingCornerRoundingSheets > 0) {
            visitingCornerRoundingCost = product.visitingCornerRoundingSheets * CORNER_ROUNDING_PRICE * DOLLARS;
            totalCost += visitingCornerRoundingCost;
        }
        
        totalCost = roundUpTo10(totalCost);
        
        return {
            totalCost: totalCost,
            costPrintOnly: pricePerItem * item,
            costPaperOnly: 0,
            itemRez: 0,
            laminationCost: 0,
            cornerRoundingCost: visitingCornerRoundingCost,
            itemsPerSheet: 24,
            sheetsUsed: totalSheets
        };
    } catch (error) {
        console.error('Ошибка в calculateVisitingCardCost:', error);
        return getDefaultCostResult();
    }
}

function calculateRefletCost(product) {
    try {
        const kras = product.kras || 2;
        const item = product.item || 100;
        const pap = product.pap || 2;
        const bookletSize = product.bookletSize || 'A4';
        
        let width, height, itemsPerSheet;
        if (bookletSize === 'A3') {
            width = 297; height = 420;
            itemsPerSheet = 1;
            product.razmer = 1;
        } else {
            width = 210;
            height = 297;
            itemsPerSheet = 2;
            product.razmer = 2;
        }
        
        const sheetsRequired = Math.ceil(item / itemsPerSheet);
        const itemsPerA = item / itemsPerSheet;
        
        let quantityCategory;
        const baseQuantity = 5 * itemsPerSheet;
        if (item <= baseQuantity)
            quantityCategory = 0;
        else if (item <= 10 * itemsPerSheet)
            quantityCategory = 1;
        else if (item <= 50 * itemsPerSheet)
            quantityCategory = 2;
        else if (item <= 100 * itemsPerSheet)
            quantityCategory = 3;
        else if (item <= 500 * itemsPerSheet)
            quantityCategory = 4;
        else
            quantityCategory = 5;
            
        let costPrintOnly = 0;
        if (kras === 1)
            costPrintOnly = KRAS1_PRICES[quantityCategory] * itemsPerA * DOLLARS;
        else if (kras === 2)
            costPrintOnly = KRAS2_PRICES[quantityCategory] * itemsPerA * DOLLARS;
        else if (kras === 3)
            costPrintOnly = KRAS3_PRICE * itemsPerA * DOLLARS;
        else if (kras === 4)
            costPrintOnly = KRAS4_PRICE * itemsPerA * DOLLARS;
        else if (kras === 5)
            costPrintOnly = (KRAS1_PRICES[quantityCategory] + KRAS3_PRICE) * itemsPerA * DOLLARS;
            
        let costPaperOnly = 0;
        if (pap >= 1 && pap <= 12) {
            if (!((kras === 3 || kras === 4) && pap === 1)) 
                costPaperOnly = PAPER_PRICES[pap-1] * itemsPerA * DOLLARS;
        }
        
        const cuttingCost = ((itemsPerSheet/2) + 4) * CUTTING_PRICE_PER_HIT;
        let result = costPrintOnly + costPaperOnly + cuttingCost;
        
        let additionalCosts = calculateAdditionalCosts(product, sheetsRequired, item, product.razmer);
        result += additionalCosts.total;
        result = roundUpTo10(result);
        
        return {
            totalCost: result,
            costPrintOnly: costPrintOnly,
            costPaperOnly: costPaperOnly,
            itemRez: cuttingCost,
            ...additionalCosts,
            itemsPerSheet: itemsPerSheet,
            sheetsUsed: sheetsRequired
        };
    } catch (error) {
        console.error('Ошибка в calculateRefletCost:', error);
        return getDefaultCostResult();
    }
}

function calculateBookCost(product) {
    try {
        const quantity = Math.max(product.bookQuantity || 10, 10);
        
        // Расчет блока книги
        const bwPages = product.bookBwPages || 0;
        const colorPages = product.bookColorPages || 0;
        const totalPages = bwPages + colorPages;
        
        // Проверка что сумма страниц делится на 4
        if (totalPages > 0 && totalPages % 4 !== 0) {
            showNotification("Общее количество страниц должно быть кратно 4!");
            return {
                totalCost: 0,
                costPrintOnly: 0,
                costPaperOnly: 0,
                itemRez: 0,
                bookBodyCost: 0,
                bookCoverCost: 0,
                bookBindingCost: 0,
                bookBodySheets: 0,
                bookCoverSheets: 0,
                itemsPerSheet: 0,
                sheetsUsed: 0
            };
        }
        
        const bookFormat = product.bookFormat || 'A4';
        const bookPaper = product.bookPaper || 1;
        
        // Коэффициент формата
        const formatCoefficient = {
            'A4': 2,
            'A5': 4,
            'A6': 8
        }[bookFormat] || 2;
        
        // Расчет затраченных листов А3
        const bwSheets = Math.ceil((bwPages * quantity) / (formatCoefficient * 2));
        const colorSheets = Math.ceil((colorPages * quantity) / (formatCoefficient * 2));
        const totalSheets = bwSheets + colorSheets;
        
        // Стоимость печати блока
        let bwPrintCost = 0;
        if (bwSheets > 0) {
            bwPrintCost = bwPages * quantity / formatCoefficient * BOOK_PRICES.bw;
        }
        
        let colorPrintCost = 0;
        if (colorSheets > 0) {
            let colorPrice;
            if (totalSheets <= 100) colorPrice = BOOK_PRICES.color['51-100'];
            else if (totalSheets <= 500) colorPrice = BOOK_PRICES.color['101-500'];
            else colorPrice = BOOK_PRICES.color['500+'];
            
            colorPrintCost = colorPages * quantity / formatCoefficient * colorPrice;
        }
        
        const bookBodyPrintCost = bwPrintCost + colorPrintCost;
        
        // Стоимость бумаги блока
        let bookBodyPaperCost = 0;
        if (bwSheets > 0) {
            bookBodyPaperCost += bwSheets * BOOK_PAPER_PRICES[bookPaper];
        }
        if (colorSheets > 0) {
            // Для цветной печати ВХИ бесплатна
            if (bookPaper !== 1) {
                bookBodyPaperCost += colorSheets * BOOK_PAPER_PRICES[bookPaper];
            }
        }
        
        // Расчет обложки
        let bookCoverCost = 0;
        let bookCoverPaperCost = 0;
        let coverSheets = 0;
        
        if (!product.bookCoverNotRequired) {
            const coverColorType = product.bookCoverColorType || '1+1';
            const coverPaper = product.bookCoverPaper || 1;
            const coverLamination = product.bookCoverLamination || 0;
            
            // Расчет листов обложки
            let sheetsPerBook = 0;
            switch (coverColorType) {
                case '1+1': sheetsPerBook = 2; break;
                case '1+0': sheetsPerBook = 1; break;
                case '4+4': sheetsPerBook = 2; break;
                case '4+0': sheetsPerBook = 1; break;
                case '4+1': sheetsPerBook = 2; break;
            }
            
            coverSheets = Math.ceil((sheetsPerBook * quantity) / 2); // Делим на 2 т.к. печать с двух сторон
            
            // Стоимость печати обложки
            let coverPrintCost = 0;
            if (coverColorType.includes('4')) {
                // Цветная печать
                let colorPrice;
                if (coverSheets <= 100) colorPrice = BOOK_PRICES.color['51-100'];
                else if (coverSheets <= 500) colorPrice = BOOK_PRICES.color['101-500'];
                else colorPrice = BOOK_PRICES.color['500+'];
                
                coverPrintCost = sheetsPerBook * quantity * colorPrice;
            } else {
                // Ч/б печать
                coverPrintCost = sheetsPerBook * quantity * BOOK_PRICES.bw;
            }
            
            // Стоимость бумаги обложки
            bookCoverPaperCost = sheetsPerBook * quantity * BOOK_COVER_PAPER_PRICES[coverPaper];
            
            // Стоимость ламинации
            const laminationCost = quantity * BOOK_LAMINATION_PRICES[coverLamination];
            
            bookCoverCost = coverPrintCost + bookCoverPaperCost + laminationCost;
        }
        
        // Расчет переплета
        let bookBindingCost = 0;
        const bindingType = product.bookBindingType || 'staple';
        
        switch (bindingType) {
            case 'staple':
                bookBindingCost = quantity * BOOK_BINDING_PRICES.staple;
                break;
                
            case 'soft':
                bookBindingCost = BOOK_BINDING_PRICES.soft.setup + (quantity * BOOK_BINDING_PRICES.soft.per_book);
                break;
                
            case 'hard':
                const bindingPrices = BOOK_BINDING_PRICES.hard[bookFormat];
                let hardBindingPrice;
                
                if (quantity <= 30) hardBindingPrice = bindingPrices.min;
                else if (quantity <= 100) hardBindingPrice = bindingPrices.mid;
                else hardBindingPrice = bindingPrices.max;
                
                bookBindingCost = quantity * hardBindingPrice;
                break;
        }
        
        // Итоговая стоимость
        const totalCost = bookBodyPrintCost + bookBodyPaperCost + bookCoverCost + bookBindingCost;
        
        return {
            totalCost: roundUpTo10(totalCost),
            costPrintOnly: bookBodyPrintCost + bookCoverCost - bookCoverPaperCost,
            costPaperOnly: bookBodyPaperCost + bookCoverPaperCost,
            itemRez: 0,
            bookBodyCost: bookBodyPrintCost,
            bookBodyPaperCost: bookBodyPaperCost,
            bookCoverCost: bookCoverCost,
            bookCoverPaperCost: bookCoverPaperCost,
            bookBindingCost: bookBindingCost,
            bookBodySheets: totalSheets,
            bookCoverSheets: coverSheets,
            itemsPerSheet: 0,
            sheetsUsed: totalSheets + coverSheets
        };
    } catch (error) {
        console.error('Ошибка в calculateBookCost:', error);
        return {
            totalCost: 0,
            costPrintOnly: 0,
            costPaperOnly: 0,
            itemRez: 0,
            bookBodyCost: 0,
            bookCoverCost: 0,
            bookBindingCost: 0,
            bookBodySheets: 0,
            bookCoverSheets: 0,
            itemsPerSheet: 0,
            sheetsUsed: 0
        };
    }
}