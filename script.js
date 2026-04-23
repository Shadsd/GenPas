// Генератор паролей с PWA и автоматическими уведомлениями

class PasswordGenerator {
    constructor() {
        this.history = this.loadHistory();
        this.deferredPrompt = null;
        this.init();
        this.initPWA();
        this.registerServiceWorker();
    }
    
    init() {
        this.passwordInput = document.getElementById('password');
        this.generateBtn = document.getElementById('generateBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.lengthSlider = document.getElementById('length');
        this.lengthValue = document.getElementById('lengthValue');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.enableNotifyBtn = document.getElementById('enableNotificationsBtn');
        this.notificationStatus = document.getElementById('notificationStatus');
        this.strengthIndicator = document.getElementById('strengthIndicator');
        
        this.options = {
            uppercase: true,
            lowercase: true,
            numbers: true,
            symbols: true
        };
        
        this.charsets = {
            uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lowercase: 'abcdefghijklmnopqrstuvwxyz',
            numbers: '0123456789',
            symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
        };
        
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const option = btn.dataset.option;
                this.options[option] = !this.options[option];
                btn.classList.toggle('active');
            });
        });
        
        this.generateBtn.addEventListener('click', () => this.generatePassword());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());
        this.lengthSlider.addEventListener('input', () => this.updateLengthValue());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        this.enableNotifyBtn.addEventListener('click', () => this.requestNotificationPermission());
        
        this.updateLengthValue();
        this.displayHistory();
        this.initNotifications();
        
        setTimeout(() => this.generatePassword(), 100);
    }
    
    updateLengthValue() {
        this.lengthValue.textContent = this.lengthSlider.value;
    }
    
    getSelectedCharset() {
        let charset = '';
        if (this.options.uppercase) charset += this.charsets.uppercase;
        if (this.options.lowercase) charset += this.charsets.lowercase;
        if (this.options.numbers) charset += this.charsets.numbers;
        if (this.options.symbols) charset += this.charsets.symbols;
        return charset;
    }
    
    calculateStrength(password) {
        let strength = 0;
        if (password.length >= 12) strength += 25;
        if (password.length >= 16) strength += 25;
        if (/[A-Z]/.test(password)) strength += 15;
        if (/[a-z]/.test(password)) strength += 15;
        if (/[0-9]/.test(password)) strength += 10;
        if (/[^A-Za-z0-9]/.test(password)) strength += 10;
        
        let color = '#e74c3c';
        if (strength >= 70) color = '#27ae60';
        else if (strength >= 40) color = '#f39c12';
        
        return { strength, color };
    }
    
    generatePassword() {
        const charset = this.getSelectedCharset();
        
        if (charset.length === 0) {
            this.showMessage('Выберите хотя бы один тип символов!', 'error');
            return;
        }
        
        const length = parseInt(this.lengthSlider.value);
        let password = '';
        
        const selectedOptions = [];
        if (this.options.uppercase) selectedOptions.push(this.charsets.uppercase);
        if (this.options.lowercase) selectedOptions.push(this.charsets.lowercase);
        if (this.options.numbers) selectedOptions.push(this.charsets.numbers);
        if (this.options.symbols) selectedOptions.push(this.charsets.symbols);
        
        for (const option of selectedOptions) {
            const randomIndex = Math.floor(Math.random() * option.length);
            password += option[randomIndex];
        }
        
        for (let i = password.length; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * charset.length);
            password += charset[randomIndex];
        }
        
        password = password.split('').sort(() => Math.random() - 0.5).join('');
        
        this.passwordInput.value = password;
        
        const { strength, color } = this.calculateStrength(password);
        this.strengthIndicator.style.width = `${strength}%`;
        this.strengthIndicator.style.backgroundColor = color;
        
        this.addToHistory(password);
        this.sendNotification(password);
        
        this.passwordInput.style.transform = 'scale(0.98)';
        setTimeout(() => {
            this.passwordInput.style.transform = '';
        }, 150);
        
        return password;
    }
    
    addToHistory(password) {
        const historyItem = {
            password: password,
            timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        };
        
        this.history.unshift(historyItem);
        if (this.history.length > 15) this.history = this.history.slice(0, 15);
        
        this.saveHistory();
        this.displayHistory();
    }
    
    displayHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<div class="empty-history">Нет сгенерированных паролей</div>';
            return;
        }
        
        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item">
                <span class="history-password">${this.escapeHtml(item.password)}</span>
                <span class="history-date">${item.timestamp}</span>
            </div>
        `).join('');
    }
    
    clearHistory() {
        if (confirm('Очистить историю паролей?')) {
            this.history = [];
            this.saveHistory();
            this.displayHistory();
            this.showMessage('История очищена', 'info');
        }
    }
    
    saveHistory() {
        localStorage.setItem('passwordHistory', JSON.stringify(this.history));
    }
    
    loadHistory() {
        const saved = localStorage.getItem('passwordHistory');
        return saved ? JSON.parse(saved) : [];
    }
    
    async copyToClipboard() {
        const password = this.passwordInput.value;
        if (!password) {
            this.showMessage('Нет пароля для копирования', 'error');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(password);
            this.showMessage('Пароль скопирован!', 'success');
            
            this.copyBtn.style.transform = 'scale(0.9)';
            setTimeout(() => {
                this.copyBtn.style.transform = '';
            }, 200);
        } catch (err) {
            this.showMessage('Не удалось скопировать', 'error');
        }
    }
    
    initNotifications() {
        if (!('Notification' in window)) {
            this.notificationStatus.innerHTML = '❌ Браузер не поддерживает уведомления';
            this.enableNotifyBtn.disabled = true;
            return;
        }
        
        this.updateNotificationStatus();
    }
    
    async requestNotificationPermission() {
        const permission = await Notification.requestPermission();
        this.updateNotificationStatus();
        
        if (permission === 'granted') {
            this.showMessage('Уведомления включены! 🎉', 'success');
            this.sendNotification('Добро пожаловать в генератор паролей!');
        }
    }
    
    updateNotificationStatus() {
        if (Notification.permission === 'granted') {
            this.notificationStatus.innerHTML = '✅ Уведомления активны';
            this.enableNotifyBtn.style.display = 'none';
        } else if (Notification.permission === 'denied') {
            this.notificationStatus.innerHTML = '❌ Уведомления заблокированы';
            this.enableNotifyBtn.textContent = '🔔 Разрешить вручную';
        } else {
            this.notificationStatus.innerHTML = '🔔 Включите уведомления для оповещений';
            this.enableNotifyBtn.style.display = 'block';
        }
    }
    
    sendNotification(password) {
        if (Notification.permission !== 'granted') {
            return;
        }
        
        const notification = new Notification('🔐 Новый пароль!', {
            body: `Пароль: ${password}`,
            icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23667eea"/%3E%3Ctext x="50" y="67" font-size="50" text-anchor="middle" fill="white"%3E🔐%3C/text%3E%3C/svg%3E',
            vibrate: [200, 100, 200],
            silent: false
        });
        
        notification.onclick = () => {
            window.focus();
            this.copyToClipboard();
            notification.close();
        };
        
        setTimeout(() => notification.close(), 5000);
    }
    
    showMessage(message, type = 'info') {
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 80px;
            left: 20px;
            right: 20px;
            background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#27ae60' : '#667eea'};
            color: white;
            padding: 12px 20px;
            border-radius: 60px;
            text-align: center;
            z-index: 9999;
            animation: slideUp 0.3s ease;
            font-weight: 500;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideDown 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2000);
    }
    
    initPWA() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            const installDiv = document.getElementById('installPrompt');
            if (installDiv) {
                installDiv.style.display = 'block';
                const installBtn = document.getElementById('installBtn');
                if (installBtn) {
                    installBtn.addEventListener('click', () => {
                        this.deferredPrompt.prompt();
                        this.deferredPrompt.userChoice.then(() => {
                            this.deferredPrompt = null;
                            installDiv.style.display = 'none';
                        });
                    });
                }
            }
        });
    }
    
    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js');
                console.log('Service Worker registered successfully:', registration);
            } catch (error) {
                console.log('Service Worker registration failed:', error);
            }
        }
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from {
            transform: translateY(100px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
    
    @keyframes slideDown {
        from {
            transform: translateY(0);
            opacity: 1;
        }
        to {
            transform: translateY(100px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

document.addEventListener('DOMContentLoaded', () => {
    new PasswordGenerator();
});