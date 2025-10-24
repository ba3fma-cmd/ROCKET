class RocketCasino {
    constructor() {
        this.balance = 100.00;
        this.currentBet = 0;
        this.currentMultiplier = 1.00;
        this.isGameActive = false;
        this.isCashedOut = false;
        this.crashPoint = 0;
        this.animationId = null;
        this.rptFactor = 0.95;
        
        this.initializeElements();
        this.setupEventListeners();
        this.updateDisplay();
    }

    initializeElements() {
        // Основные элементы
        this.canvas = document.getElementById('rocketCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.balanceElement = document.getElementById('balance');
        this.betAmountInput = document.getElementById('betAmount');
        this.placeBetBtn = document.getElementById('placeBetBtn');
        this.cashOutBtn = document.getElementById('cashOutBtn');
        this.currentMultiplierElement = document.getElementById('currentMultiplier');
        this.crashPointElement = document.getElementById('crashPoint');
        this.crashValueElement = document.getElementById('crashValue');
        this.cashOutMultiplierElement = document.getElementById('cashOutMultiplier');
        this.rptSlider = document.getElementById('rptSlider');
        this.rptValueElement = document.getElementById('rptValue');
        
        // Экраны
        this.screens = document.querySelectorAll('.screen');
        this.mainScreen = document.getElementById('mainScreen');
        this.depositScreen = document.getElementById('depositScreen');
        this.withdrawScreen = document.getElementById('withdrawScreen');
        
        // Уведомления
        this.notification = document.getElementById('notification');
    }

    setupEventListeners() {
        // Кнопки ставок
        this.placeBetBtn.addEventListener('click', () => this.placeBet());
        this.cashOutBtn.addEventListener('click', () => this.cashOut());
        
        // Быстрые кнопки ставок
        document.querySelectorAll('.quick-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleQuickBet(e.target.dataset.action));
        });
        
        // Навигация
        document.getElementById('depositBtn').addEventListener('click', () => this.showScreen('depositScreen'));
        document.getElementById('withdrawBtn').addEventListener('click', () => this.showScreen('withdrawScreen'));
        
        // Кнопки назад
        document.querySelectorAll('.back-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.showScreen(e.target.dataset.target));
        });
        
        // Пополнение и вывод
        document.getElementById('confirmDeposit').addEventListener('click', () => this.deposit());
        document.getElementById('confirmWithdraw').addEventListener('click', () => this.withdraw());
        
        // Быстрые суммы
        document.querySelectorAll('.amount-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setAmount(e.target.dataset.amount));
        });
        
        // RTP слайдер
        this.rptSlider.addEventListener('input', (e) => this.updateRTP(e.target.value));
        
        // Инициализация Telegram Web App
        if (window.Telegram && Telegram.WebApp) {
            Telegram.WebApp.ready();
            Telegram.WebApp.expand();
        }
    }

    updateRTP(value) {
        this.rptFactor = value / 100;
        this.rptValueElement.textContent = `${value}%`;
    }

    generateCrashPoint() {
        // Алгоритм определения точки краша на основе RTP
        const e = 2 ** 32;
        const h = crypto.getRandomValues(new Uint32Array(1))[0];
        return Math.floor((100 * e - h) / (e - h)) / 100 * this.rptFactor;
    }

    placeBet() {
        const betAmount = parseFloat(this.betAmountInput.value);
        
        if (betAmount <= 0 || isNaN(betAmount)) {
            this.showNotification('Введите корректную сумму ставки', 'error');
            return;
        }
        
        if (betAmount > this.balance) {
            this.showNotification('Недостаточно средств', 'error');
            return;
        }
        
        this.currentBet = betAmount;
        this.balance -= betAmount;
        this.isGameActive = true;
        this.isCashedOut = false;
        this.currentMultiplier = 1.00;
        
        // Генерируем точку краша
        this.crashPoint = Math.max(1.01, this.generateCrashPoint());
        
        this.updateDisplay();
        this.startGame();
        this.showNotification(`Ставка ${betAmount} TON принята!`, 'success');
    }

    startGame() {
        this.placeBetBtn.classList.add('hidden');
        this.cashOutBtn.classList.remove('hidden');
        this.crashPointElement.classList.remove('hidden');
        this.crashValueElement.textContent = this.crashPoint.toFixed(2) + 'x';
        
        this.animateRocket();
    }

    animateRocket() {
        if (!this.isGameActive) return;
        
        const speed = 0.01 + (this.currentMultiplier * 0.002);
        this.currentMultiplier += speed;
        
        if (this.currentMultiplier >= this.crashPoint) {
            this.crash();
            return;
        }
        
        this.updateDisplay();
        this.drawRocket();
        
        this.animationId = requestAnimationFrame(() => this.animateRocket());
    }

    drawRocket() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Очистка canvas
        ctx.clearRect(0, 0, width, height);
        
        // Рисуем фон
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);
        
        // Рисуем звезды
        this.drawStars();
        
        // Позиция ракеты (движется снизу вверх)
        const rocketY = height - (this.currentMultiplier * 10);
        const rocketX = width / 2;
        
        // Рисуем ракету
        ctx.fillStyle = this.currentMultiplier > this.crashPoint * 0.8 ? '#ff4444' : '#f8b500';
        
        // Корпус ракеты
        ctx.beginPath();
        ctx.moveTo(rocketX, rocketY - 30);
        ctx.lineTo(rocketX - 15, rocketY + 20);
        ctx.lineTo(rocketX + 15, rocketY + 20);
        ctx.closePath();
        ctx.fill();
        
        // Огонь из двигателя
        ctx.fillStyle = '#ff6b35';
        ctx.beginPath();
        ctx.moveTo(rocketX - 12, rocketY + 20);
        ctx.lineTo(rocketX, rocketY + 40);
        ctx.lineTo(rocketX + 12, rocketY + 20);
        ctx.closePath();
        ctx.fill();
        
        // Окно
        ctx.fillStyle = '#87ceeb';
        ctx.beginPath();
        ctx.arc(rocketX, rocketY - 10, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawStars() {
        const ctx = this.ctx;
        ctx.fillStyle = '#ffffff';
        
        // Простые звезды
        for (let i = 0; i < 50; i++) {
            const x = (i * 13) % this.canvas.width;
            const y = (i * 7) % this.canvas.height;
            const size = Math.random() * 1.5;
            
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    cashOut() {
        if (!this.isGameActive || this.isCashedOut) return;
        
        this.isCashedOut = true;
        const winAmount = this.currentBet * this.currentMultiplier;
        this.balance += winAmount;
        
        this.showNotification(`Вы успешно забрали ${winAmount.toFixed(2)} TON! Множитель: ${this.currentMultiplier.toFixed(2)}x`, 'success');
        this.endGame();
    }

    crash() {
        this.isGameActive = false;
        this.showNotification(`Ракетка взорвалась на ${this.crashPoint.toFixed(2)}x! Вы проиграли ${this.currentBet} TON`, 'error');
        this.endGame();
        
        // Анимация взрыва
        this.drawExplosion();
    }

    drawExplosion() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const rocketY = height - (this.crashPoint * 10);
        const rocketX = width / 2;
        
        // Взрыв
        const explosion = () => {
            ctx.fillStyle = '#ff4444';
            ctx.beginPath();
            ctx.arc(rocketX, rocketY, 30, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff6b35';
            ctx.beginPath();
            ctx.arc(rocketX, rocketY, 20, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#f8b500';
            ctx.beginPath();
            ctx.arc(rocketX, rocketY, 10, 0, Math.PI * 2);
            ctx.fill();
        };
        
        explosion();
        setTimeout(() => {
            ctx.clearRect(0, 0, width, height);
            this.drawRocket(); // Возвращаем к обычному состоянию
        }, 1000);
    }

    endGame() {
        this.isGameActive = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.placeBetBtn.classList.remove('hidden');
        this.cashOutBtn.classList.add('hidden');
        this.crashPointElement.classList.add('hidden');
        
        this.updateDisplay();
        
        // Добавляем в историю
        this.addToHistory(this.currentMultiplier.toFixed(2));
    }

    addToHistory(multiplier) {
        const historyList = document.getElementById('historyList');
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.textContent = multiplier + 'x';
        
        // Цвет в зависимости от множителя
        const mult = parseFloat(multiplier);
        if (mult >= 2) historyItem.style.background = 'rgba(0, 255, 136, 0.3)';
        else if (mult >= 1.5) historyItem.style.background = 'rgba(255, 193, 7, 0.3)';
        
        historyList.insertBefore(historyItem, historyList.firstChild);
        
        // Ограничиваем историю 10 элементами
        if (historyList.children.length > 10) {
            historyList.removeChild(historyList.lastChild);
        }
    }

    handleQuickBet(action) {
        const currentBet = parseFloat(this.betAmountInput.value);
        let newBet = currentBet;
        
        switch (action) {
            case 'half':
                newBet = Math.max(0.1, currentBet / 2);
                break;
            case 'double':
                newBet = currentBet * 2;
                break;
            case 'max':
                newBet = this.balance;
                break;
        }
        
        this.betAmountInput.value = newBet.toFixed(1);
    }

    showScreen(screenName) {
        this.screens.forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenName).classList.add('active');
    }

    setAmount(amount) {
        const activeScreen = document.querySelector('.screen.active').id;
        
        if (activeScreen === 'depositScreen') {
            document.getElementById('depositAmount').value = amount;
        } else if (activeScreen === 'withdrawScreen') {
            document.getElementById('withdrawAmount').value = amount;
        }
    }

    deposit() {
        const amount = parseFloat(document.getElementById('depositAmount').value);
        
        if (amount <= 0 || isNaN(amount)) {
            this.showNotification('Введите корректную сумму', 'error');
            return;
        }
        
        this.balance += amount;
        this.updateDisplay();
        this.showNotification(`Баланс пополнен на ${amount} TON`, 'success');
        this.showScreen('mainScreen');
    }

    withdraw() {
        const amount = parseFloat(document.getElementById('withdrawAmount').value);
        
        if (amount <= 0 || isNaN(amount)) {
            this.showNotification('Введите корректную сумму', 'error');
            return;
        }
        
        if (amount > this.balance) {
            this.showNotification('Недостаточно средств', 'error');
            return;
        }
        
        this.balance -= amount;
        this.updateDisplay();
        this.showNotification(`Выведено ${amount} TON`, 'success');
        this.showScreen('mainScreen');
    }

    updateDisplay() {
        this.balanceElement.textContent = this.balance.toFixed(2) + ' TON';
        this.currentMultiplierElement.textContent = this.currentMultiplier.toFixed(2) + 'x';
        this.cashOutMultiplierElement.textContent = this.currentMultiplier.toFixed(2) + 'x';
        
        // Обновляем доступный баланс на экране вывода
        const availableBalance = document.getElementById('availableBalance');
        if (availableBalance) {
            availableBalance.textContent = this.balance.toFixed(2);
        }
    }

    showNotification(message, type = 'info') {
        this.notification.textContent = message;
        this.notification.className = `notification ${type}`;
        this.notification.classList.remove('hidden');
        
        setTimeout(() => {
            this.notification.classList.add('hidden');
        }, 3000);
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    new RocketCasino();
});