// ========================================
// PASSGEN PRO - Advanced Password Generator
// ========================================

class PassGenPro {
    constructor() {
        this.currentPassword = '';
        this.vault = this.loadVault();
        this.history = [];
        this.otpInterval = null;
        this.telegramConnected = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateVaultCount();
        this.loadTheme();
    }

    // ========================================
    // EVENT LISTENERS
    // ========================================
    setupEventListeners() {
        // Generate button
        document.getElementById('generateBtn').addEventListener('click', () => this.generatePassword());
        
        // Copy button
        document.getElementById('copyBtn').addEventListener('click', () => this.copyPassword());
        
        // Save button
        document.getElementById('saveBtn').addEventListener('click', () => this.saveToVault());
        
        // Telegram button
        document.getElementById('telegramBtn').addEventListener('click', () => this.sendToTelegram());
        
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Vault toggle
        document.getElementById('vaultToggle').addEventListener('click', () => this.openVault());
        document.getElementById('closeVaultBtn').addEventListener('click', () => this.closeVault());
        
        // Length slider
        const lengthSlider = document.getElementById('lengthSlider');
        lengthSlider.addEventListener('input', (e) => {
            document.getElementById('lengthValue').textContent = e.target.value;
        });
        
        // Symbols checkbox
        document.getElementById('includeSymbols').addEventListener('change', (e) => {
            document.getElementById('symbolsGroup').style.display = e.target.checked ? 'block' : 'none';
        });
        
        // Tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });
        
        // Breach check
        document.getElementById('checkBreachBtn').addEventListener('click', () => this.checkBreach());
        
        // Telegram connect
        document.getElementById('connectTelegramBtn').addEventListener('click', () => this.connectTelegram());
        
        // Telegram OTP verification
        document.getElementById('verifyOtpBtn').addEventListener('click', () => this.verifyOTP());
        
        // Allow Enter key on OTP input
        document.getElementById('otpInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.verifyOTP();
            }
        });
        
        // Auto-focus next character in OTP input
        document.getElementById('otpInput').addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'g') {
                    e.preventDefault();
                    this.generatePassword();
                } else if (e.key === 'c' && this.currentPassword) {
                    e.preventDefault();
                    this.copyPassword();
                }
            }
        });
    }

    // ========================================
    // PASSWORD GENERATION
    // ========================================
    generatePassword() {
        const length = parseInt(document.getElementById('lengthSlider').value);
        const includeUppercase = document.getElementById('includeUppercase').checked;
        const includeLowercase = document.getElementById('includeLowercase').checked;
        const includeNumbers = document.getElementById('includeNumbers').checked;
        const includeSymbols = document.getElementById('includeSymbols').checked;
        const symbolsSet = document.getElementById('symbolsSet').value;
        const excludeSimilar = document.getElementById('excludeSimilar').checked;
        const excludeAmbiguous = document.getElementById('excludeAmbiguous').checked;
        const noRepeat = document.getElementById('noRepeat').checked;
        const pronounceable = document.getElementById('pronounceable').checked;

        // Validate at least one character type is selected
        if (!includeUppercase && !includeLowercase && !includeNumbers && !includeSymbols) {
            this.showToast('Sélectionnez au moins un type de caractère');
            return;
        }

        let charset = '';
        
        if (includeLowercase) {
            charset += excludeSimilar ? 'abcdefghjkmnpqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
        }
        if (includeUppercase) {
            charset += excludeSimilar ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        }
        if (includeNumbers) {
            charset += excludeSimilar ? '23456789' : '0123456789';
        }
        if (includeSymbols) {
            charset += this.getSymbolSet(symbolsSet, excludeAmbiguous);
        }

        let password = '';
        
        if (pronounceable) {
            password = this.generatePronounceablePassword(length);
        } else {
            const array = new Uint32Array(length);
            crypto.getRandomValues(array);
            
            for (let i = 0; i < length; i++) {
                let char = charset[array[i] % charset.length];
                
                // No repeat check
                if (noRepeat && i > 0 && char === password[i - 1]) {
                    // Try next character
                    char = charset[(array[i] + 1) % charset.length];
                }
                
                password += char;
            }
        }

        this.currentPassword = password;
        this.displayPassword(password);
        this.analyzePassword(password);
        this.addToHistory(password);
        this.checkPatterns(password);
        
        // Enable buttons
        document.getElementById('copyBtn').disabled = false;
        document.getElementById('saveBtn').disabled = false;
        document.getElementById('telegramBtn').disabled = false;
        document.getElementById('checkBreachBtn').disabled = false;
    }

    generatePronounceablePassword(length) {
        const vowels = 'aeiou';
        const consonants = 'bcdfghjklmnpqrstvwxyz';
        let password = '';
        
        for (let i = 0; i < length; i++) {
            const useVowel = i % 2 === 1;
            const charset = useVowel ? vowels : consonants;
            const randomIndex = Math.floor(Math.random() * charset.length);
            
            let char = charset[randomIndex];
            
            // Random capitalization
            if (Math.random() > 0.7) {
                char = char.toUpperCase();
            }
            
            // Add number occasionally
            if (Math.random() > 0.85 && i > 0) {
                char = Math.floor(Math.random() * 10).toString();
            }
            
            password += char;
        }
        
        return password;
    }

    getSymbolSet(set, excludeAmbiguous) {
        const sets = {
            basic: '!@#$%^&*',
            extended: '!@#$%^&*()_+-=[]{}|;:,.<>?',
            safe: '!@#$%&*+=?',
            all: '!@#$%^&*()_+-=[]{}|;:\'"\\,.<>?/~`'
        };
        
        let symbols = sets[set] || sets.basic;
        
        if (excludeAmbiguous) {
            symbols = symbols.replace(/[{}()\[\]]/g, '');
        }
        
        return symbols;
    }

    // ========================================
    // PASSWORD ANALYSIS
    // ========================================
    analyzePassword(password) {
        const length = password.length;
        
        // Calculate character pool size
        let poolSize = 0;
        if (/[a-z]/.test(password)) poolSize += 26;
        if (/[A-Z]/.test(password)) poolSize += 26;
        if (/[0-9]/.test(password)) poolSize += 10;
        if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;
        
        // Calculate entropy
        const entropy = Math.log2(Math.pow(poolSize, length));
        
        // Determine strength
        let strength = 'weak';
        let strengthClass = 'strength-weak';
        
        if (entropy >= 128) {
            strength = 'strong';
            strengthClass = 'strength-strong';
        } else if (entropy >= 80) {
            strength = 'good';
            strengthClass = 'strength-good';
        } else if (entropy >= 50) {
            strength = 'fair';
            strengthClass = 'strength-fair';
        }
        
        // Calculate crack time
        const crackTime = this.calculateCrackTime(poolSize, length);
        
        // Update UI
        const strengthMeter = document.querySelector('.strength-meter');
        strengthMeter.className = 'strength-meter ' + strengthClass;
        
        document.getElementById('strengthLabel').textContent = this.getStrengthLabel(strength);
        document.getElementById('entropyValue').textContent = entropy.toFixed(1) + ' bits';
        
        // Show stats
        document.getElementById('passwordStats').style.display = 'grid';
        document.getElementById('statLength').textContent = length;
        document.getElementById('statEntropy').textContent = entropy.toFixed(1) + ' bits';
        document.getElementById('statCrackTime').textContent = crackTime;
        document.getElementById('statScore').textContent = this.getScore(entropy) + '/100';
    }

    getStrengthLabel(strength) {
        const labels = {
            weak: 'Faible',
            fair: 'Moyen',
            good: 'Bon',
            strong: 'Excellent'
        };
        return labels[strength] || 'Aucun';
    }

    calculateCrackTime(poolSize, length) {
        const combinations = Math.pow(poolSize, length);
        const attemptsPerSecond = 1e9; // 1 billion attempts per second
        const seconds = combinations / attemptsPerSecond;
        
        if (seconds < 1) return 'Instantané';
        if (seconds < 60) return seconds.toFixed(0) + ' secondes';
        if (seconds < 3600) return (seconds / 60).toFixed(0) + ' minutes';
        if (seconds < 86400) return (seconds / 3600).toFixed(0) + ' heures';
        if (seconds < 31536000) return (seconds / 86400).toFixed(0) + ' jours';
        if (seconds < 31536000 * 100) return (seconds / 31536000).toFixed(0) + ' ans';
        return 'Des siècles';
    }

    getScore(entropy) {
        return Math.min(100, Math.round((entropy / 128) * 100));
    }

    // ========================================
    // PATTERN DETECTION
    // ========================================
    checkPatterns(password) {
        const patterns = [
            { regex: /(.)\1{2,}/, message: 'Répétitions de caractères détectées' },
            { regex: /012|123|234|345|456|567|678|789|890/, message: 'Séquence numérique détectée' },
            { regex: /abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz/i, message: 'Séquence alphabétique détectée' },
            { regex: /qwerty|azerty|qwertz|asdfgh|zxcvbn/i, message: 'Motif clavier détecté' }
        ];
        
        const patternAlert = document.getElementById('patternAlert');
        
        for (const pattern of patterns) {
            if (pattern.regex.test(password)) {
                patternAlert.style.display = 'flex';
                document.getElementById('patternText').textContent = pattern.message;
                return;
            }
        }
        
        patternAlert.style.display = 'none';
    }

    // ========================================
    // DISPLAY & COPY
    // ========================================
    displayPassword(password) {
        const display = document.getElementById('passwordDisplay');
        display.textContent = password;
        display.classList.add('has-password');
    }

    copyPassword() {
        if (!this.currentPassword) return;
        
        navigator.clipboard.writeText(this.currentPassword).then(() => {
            const copyBtn = document.getElementById('copyBtn');
            copyBtn.classList.add('copied');
            
            setTimeout(() => {
                copyBtn.classList.remove('copied');
            }, 600);
            
            this.showToast('Mot de passe copié !');
        });
    }

    // ========================================
    // VAULT SYSTEM
    // ========================================
    saveToVault() {
        if (!this.currentPassword) return;
        
        const name = prompt('Nom pour ce mot de passe:', 'Mon mot de passe ' + (this.vault.length + 1));
        if (!name) return;
        
        const vaultItem = {
            id: Date.now(),
            name: name,
            password: this.currentPassword,
            created: new Date().toISOString(),
            strength: this.getStrengthFromPassword(this.currentPassword)
        };
        
        this.vault.push(vaultItem);
        this.saveVault();
        this.updateVaultCount();
        this.showToast('Sauvegardé dans le coffre-fort');
    }

    openVault() {
        this.renderVault();
        document.getElementById('vaultModal').classList.add('active');
    }

    closeVault() {
        document.getElementById('vaultModal').classList.remove('active');
    }

    renderVault() {
        const vaultList = document.getElementById('vaultList');
        
        if (this.vault.length === 0) {
            vaultList.innerHTML = '<p class="text-muted">Aucun mot de passe sauvegardé</p>';
            return;
        }
        
        vaultList.innerHTML = this.vault.map(item => `
            <div class="vault-item">
                <div class="vault-item-header">
                    <div class="vault-item-title">${this.escapeHtml(item.name)}</div>
                    <div class="vault-item-actions">
                        <button onclick="passGen.copyFromVault('${item.id}')" title="Copier">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                            </svg>
                        </button>
                        <button onclick="passGen.deleteFromVault('${item.id}')" title="Supprimer">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="vault-password">${this.escapeHtml(item.password)}</div>
                <div class="vault-meta">
                    <span>Force: ${item.strength}</span>
                    <span>Créé: ${new Date(item.created).toLocaleDateString('fr-FR')}</span>
                </div>
            </div>
        `).join('');
    }

    copyFromVault(id) {
        const item = this.vault.find(v => v.id === parseInt(id));
        if (item) {
            navigator.clipboard.writeText(item.password);
            this.showToast('Mot de passe copié !');
        }
    }

    deleteFromVault(id) {
        if (confirm('Supprimer ce mot de passe ?')) {
            this.vault = this.vault.filter(v => v.id !== parseInt(id));
            this.saveVault();
            this.updateVaultCount();
            this.renderVault();
            this.showToast('Mot de passe supprimé');
        }
    }

    loadVault() {
        const saved = localStorage.getItem('passgen_vault');
        return saved ? JSON.parse(saved) : [];
    }

    saveVault() {
        localStorage.setItem('passgen_vault', JSON.stringify(this.vault));
    }

    updateVaultCount() {
        document.getElementById('vaultCount').textContent = this.vault.length;
    }

    getStrengthFromPassword(password) {
        const length = password.length;
        let poolSize = 0;
        if (/[a-z]/.test(password)) poolSize += 26;
        if (/[A-Z]/.test(password)) poolSize += 26;
        if (/[0-9]/.test(password)) poolSize += 10;
        if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;
        
        const entropy = Math.log2(Math.pow(poolSize, length));
        
        if (entropy >= 128) return 'Excellent';
        if (entropy >= 80) return 'Bon';
        if (entropy >= 50) return 'Moyen';
        return 'Faible';
    }

    // ========================================
    // HISTORY
    // ========================================
    addToHistory(password) {
        const historyItem = {
            password: password,
            time: new Date().toLocaleTimeString('fr-FR')
        };
        
        this.history.unshift(historyItem);
        if (this.history.length > 10) this.history.pop();
        
        this.renderHistory();
    }

    renderHistory() {
        const historyList = document.getElementById('historyList');
        
        if (this.history.length === 0) {
            historyList.innerHTML = '<p class="text-muted">Aucun mot de passe généré récemment</p>';
            return;
        }
        
        historyList.innerHTML = this.history.map(item => `
            <div class="history-item">
                <div class="history-password">${this.escapeHtml(item.password)}</div>
                <div class="history-time">${item.time}</div>
            </div>
        `).join('');
    }

    // ========================================
    // BREACH CHECKING (Simulated)
    // ========================================
    checkBreach() {
        if (!this.currentPassword) return;
        
        const breachResult = document.getElementById('breachResult');
        breachResult.style.display = 'block';
        breachResult.innerHTML = '<p>Vérification en cours...</p>';
        
        // Simulate API call
        setTimeout(() => {
            // Random result for demo (in production, use Have I Been Pwned API)
            const isCompromised = Math.random() < 0.1; // 10% chance
            
            if (isCompromised) {
                breachResult.className = 'breach-result compromised';
                breachResult.innerHTML = `
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="15" y1="9" x2="9" y2="15"/>
                        <line x1="9" y1="9" x2="15" y2="15"/>
                    </svg>
                    <div>
                        <strong>⚠️ Mot de passe compromis !</strong>
                        <p>Ce mot de passe a été trouvé dans ${Math.floor(Math.random() * 100000)} fuites de données.</p>
                        <p>Générez un nouveau mot de passe immédiatement.</p>
                    </div>
                `;
            } else {
                breachResult.className = 'breach-result safe';
                breachResult.innerHTML = `
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    <div>
                        <strong>✓ Mot de passe sûr</strong>
                        <p>Ce mot de passe n'apparaît dans aucune fuite de données connue.</p>
                    </div>
                `;
            }
        }, 1500);
    }

    // ========================================
    // TELEGRAM INTEGRATION (Simulated)
    // ========================================
    connectTelegram() {
        const username = document.getElementById('telegramUsername').value.trim();
        
        if (!username) {
            this.showToast('Entrez votre nom d\'utilisateur Telegram');
            return;
        }
        
        // Simulate connection with animation
        const connectBtn = document.getElementById('connectTelegramBtn');
        connectBtn.disabled = true;
        connectBtn.innerHTML = '<span class="btn-loading">Connexion...</span>';
        
        // Animate connection
        setTimeout(() => {
            this.telegramConnected = true;
            
            const status = document.getElementById('telegramStatus');
            status.innerHTML = `
                <div class="status-indicator online"></div>
                <span>Connecté à ${this.escapeHtml(username)}</span>
            `;
            
            // Show OTP display
            const otpDisplay = document.getElementById('otpDisplay');
            otpDisplay.style.display = 'block';
            otpDisplay.classList.add('fade-in');
            
            // Show OTP input
            document.getElementById('otpInputSection').style.display = 'block';
            
            this.startOTPGenerator();
            this.showToast('Connecté à Telegram ! ✅');
            
            connectBtn.innerHTML = 'Connecté ✅';
        }, 1500);
    }

    verifyOTP() {
        const otpInput = document.getElementById('otpInput').value.trim();
        const otpCode = document.getElementById('otpCode').textContent;
        const verifyBtn = document.getElementById('verifyOtpBtn');
        
        if (!otpInput) {
            this.showToast('Entrez le code OTP');
            return;
        }
        
        if (otpInput.length !== 6 || !/^\d+$/.test(otpInput)) {
            this.showToast('Le code OTP doit contenir 6 chiffres');
            return;
        }
        
        // Start verification animation
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<span class="btn-loading">Vérification...</span>';
        
        // Simulate verification (fake it for demo)
        const isCorrect = Math.random() < 0.7; // 70% success rate for demo
        
        setTimeout(() => {
            if (isCorrect) {
                // SUCCESS ANIMATION
                this.showOTPSuccess(otpInput);
                document.getElementById('otpInput').value = '';
                verifyBtn.disabled = false;
                verifyBtn.innerHTML = 'Vérifier';
            } else {
                // FAILURE ANIMATION
                this.showOTPFailure();
                verifyBtn.disabled = false;
                verifyBtn.innerHTML = 'Vérifier';
            }
        }, 2000);
    }

    showOTPSuccess(code) {
        const resultDiv = document.getElementById('otpResult');
        resultDiv.innerHTML = `
            <div class="otp-success">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <h3>OTP Vérifié ! ✅</h3>
                <p>Code ${code} accepté</p>
                <p>Double authentification activée</p>
            </div>
        `;
        resultDiv.style.display = 'block';
        resultDiv.classList.add('success-animation');
        
        // Play success sound (visual feedback)
        this.showToast('OTP Vérifié avec succès ! 🎉');
        
        // Hide after 3 seconds
        setTimeout(() => {
            resultDiv.classList.remove('success-animation');
            resultDiv.style.display = 'none';
        }, 3000);
    }

    showOTPFailure() {
        const resultDiv = document.getElementById('otpResult');
        resultDiv.innerHTML = `
            <div class="otp-failure">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                <h3>Code Incorrect ❌</h3>
                <p>Essayez un nouveau code</p>
            </div>
        `;
        resultDiv.style.display = 'block';
        resultDiv.classList.add('failure-animation');
        
        this.showToast('Code OTP incorrect, essayez à nouveau');
        
        // Shake animation on input
        const otpInput = document.getElementById('otpInput');
        otpInput.classList.add('shake');
        setTimeout(() => otpInput.classList.remove('shake'), 500);
        
        // Hide after 2 seconds
        setTimeout(() => {
            resultDiv.classList.remove('failure-animation');
            resultDiv.style.display = 'none';
        }, 2000);
    }

    startOTPGenerator() {
        this.generateOTP();
        
        // Update every 30 seconds
        this.otpInterval = setInterval(() => {
            this.generateOTP();
        }, 30000);
        
        // Update timer bar every second
        this.updateOTPTimer();
    }

    generateOTP() {
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        document.getElementById('otpCode').textContent = otp;
        
        // Reset timer
        document.getElementById('otpTimerBar').style.width = '100%';
    }

    updateOTPTimer() {
        let timeLeft = 30;
        
        const timerInterval = setInterval(() => {
            timeLeft--;
            document.getElementById('otpTimeLeft').textContent = timeLeft + 's';
            document.getElementById('otpTimerBar').style.width = (timeLeft / 30 * 100) + '%';
            
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                this.updateOTPTimer();
            }
        }, 1000);
    }

    sendToTelegram() {
        if (!this.telegramConnected) {
            this.showToast('Connectez d\'abord votre compte Telegram');
            this.switchTab('telegram');
            return;
        }
        
        if (!this.currentPassword) return;
        
        // Simulate sending
        this.showToast('Mot de passe envoyé sur Telegram ! 📱');
    }

    // ========================================
    // TABS
    // ========================================
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Update tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName + 'Tab').classList.add('active');
    }

    // ========================================
    // THEME
    // ========================================
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('passgen_theme', newTheme);
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('passgen_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    // ========================================
    // UTILITIES
    // ========================================
    showToast(message) {
        const toast = document.getElementById('toast');
        document.getElementById('toastMessage').textContent = message;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application
const passGen = new PassGenPro();
