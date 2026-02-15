const CONFIG = {
    apiKey: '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',
    apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-3.5-turbo'
};



// Get DOM elements
const chatArea = document.getElementById('chatArea');
const messagesContainer = document.getElementById('messagesContainer');
const welcomeScreen = document.getElementById('welcome');
const userInput = document.getElementById('userMessage');
const sendBtn = document.getElementById('sendButton');
const clearBtn = document.getElementById('clearBtn');
const themeBtn = document.getElementById('themeBtn');
const charCounter = document.getElementById('charCounter');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorToast = document.getElementById('errorToast');
const errorText = document.getElementById('errorText');

// Store conversation history
let conversationHistory = [];

// Initialize the app
function init() {
    loadThemePreference();
    setupEventListeners();
    adjustTextareaHeight();
}

// Setup all event listeners
function setupEventListeners() {
    // Send button click
    sendBtn.addEventListener('click', handleSendMessage);
    
    // Enter key to send (Shift+Enter for new line)
    userInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!sendBtn.disabled) {
                handleSendMessage();
            }
        }
    });
    
    // Input changes
    userInput.addEventListener('input', function() {
        updateCharCounter();
        adjustTextareaHeight();
        toggleSendButton();
    });
    
    // Clear chat button
    clearBtn.addEventListener('click', function() {
        if (confirm('Are you sure you want to clear the conversation?')) {
            clearChat();
        }
    });
    
    // Theme toggle button
    themeBtn.addEventListener('click', toggleTheme);
    
    // Example card clicks
    const exampleCards = document.querySelectorAll('.example-card');
    exampleCards.forEach(card => {
        card.addEventListener('click', function() {
            const promptText = this.getAttribute('data-text');
            userInput.value = promptText;
            updateCharCounter();
            toggleSendButton();
            adjustTextareaHeight();
            userInput.focus();
        });
    });
}

// Handle sending message
async function handleSendMessage() {
    const messageText = userInput.value.trim();
    
    if (!messageText) return;
    
    // Hide welcome screen if visible
    if (welcomeScreen.style.display !== 'none') {
        welcomeScreen.style.display = 'none';
    }
    
    // Add user message to UI
    addMessage(messageText, 'user');
    
    // Clear input
    userInput.value = '';
    updateCharCounter();
    toggleSendButton();
    adjustTextareaHeight();
    
    // Show typing indicator
    const typingId = showTypingIndicator();
    
    // Call API
    try {
        const response = await callOpenRouterAPI(messageText);
        removeTypingIndicator(typingId);
        
        if (response) {
            addMessage(response, 'ai');
        }
    } catch (error) {
        removeTypingIndicator(typingId);
        showError('Failed to get response. Please try again.');
        console.error('API Error:', error);
    }
}

// Call OpenRouter API
async function callOpenRouterAPI(userMessage) {
    // Show loading overlay
    loadingOverlay.classList.add('show');
    
    // Add message to conversation history
    conversationHistory.push({
        role: 'user',
        content: userMessage
    });
    
    try {
        const response = await fetch(CONFIG.apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.apiKey}`,
                'HTTP-Referer': window.location.href,
                'X-Title': 'AI Chat Assistant'
            },
            body: JSON.stringify({
                model: CONFIG.model,
                messages: conversationHistory
            })
        });
        
        loadingOverlay.classList.remove('show');
        
        if (!response.ok) {
            throw new Error(`API returned status ${response.status}`);
        }
        
        const data = await response.json();
        const aiMessage = data.choices[0].message.content;
        
        // Add AI response to conversation history
        conversationHistory.push({
            role: 'assistant',
            content: aiMessage
        });
        
        return aiMessage;
        
    } catch (error) {
        loadingOverlay.classList.remove('show');
        throw error;
    }
}

// Add message to chat
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const textDiv = document.createElement('div');
    textDiv.className = 'message-text';
    textDiv.textContent = text;
    
    const timeSpan = document.createElement('span');
    timeSpan.className = 'message-time';
    timeSpan.textContent = getCurrentTime();
    
    contentDiv.appendChild(textDiv);
    contentDiv.appendChild(timeSpan);
    
    if (sender === 'user') {
        messageDiv.appendChild(contentDiv);
        messageDiv.appendChild(avatar);
    } else {
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(contentDiv);
    }
    
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
}

// Show typing indicator
function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message ai';
    typingDiv.id = 'typing-indicator';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = '<i class="fas fa-robot"></i>';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'typing-indicator';
    typingIndicator.innerHTML = `
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
    `;
    
    contentDiv.appendChild(typingIndicator);
    typingDiv.appendChild(avatar);
    typingDiv.appendChild(contentDiv);
    
    messagesContainer.appendChild(typingDiv);
    scrollToBottom();
    
    return 'typing-indicator';
}

// Remove typing indicator
function removeTypingIndicator(id) {
    const typingElement = document.getElementById(id);
    if (typingElement) {
        typingElement.remove();
    }
}

// Get current time formatted
function getCurrentTime() {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    
    return `${hours}:${minutes} ${ampm}`;
}

// Update character counter
function updateCharCounter() {
    const currentLength = userInput.value.length;
    charCounter.textContent = `${currentLength}/2000`;
    
    if (currentLength > 1800) {
        charCounter.style.color = 'var(--error)';
    } else {
        charCounter.style.color = 'var(--text-secondary)';
    }
}

// Toggle send button state
function toggleSendButton() {
    const hasText = userInput.value.trim().length > 0;
    sendBtn.disabled = !hasText;
}

// Auto-adjust textarea height
function adjustTextareaHeight() {
    userInput.style.height = 'auto';
    userInput.style.height = Math.min(userInput.scrollHeight, 200) + 'px';
}

// Scroll chat to bottom
function scrollToBottom() {
    setTimeout(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    }, 100);
}

// Clear chat
function clearChat() {
    messagesContainer.innerHTML = '';
    conversationHistory = [];
    welcomeScreen.style.display = 'block';
}

// Show error message
function showError(message) {
    errorText.textContent = message;
    errorToast.classList.add('show');
    
    setTimeout(() => {
        errorToast.classList.remove('show');
    }, 4000);
}

// Toggle theme
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    
    const isDark = document.body.classList.contains('dark-mode');
    const icon = themeBtn.querySelector('i');
    
    if (isDark) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
        localStorage.setItem('theme', 'dark');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
        localStorage.setItem('theme', 'light');
    }
}

// Load theme preference
function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        const icon = themeBtn.querySelector('i');
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    }
}

// Start the app when page loads
window.addEventListener('DOMContentLoaded', init);

// Triangle Geometric Pattern Canvas
const canvas = document.getElementById('geometricCanvas');
const ctx = canvas.getContext('2d');

let mouseX = -1000;
let mouseY = -1000;
let points = [];
let triangles = [];

// Set canvas size
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    createTrianglePattern();
}

// Create random triangle pattern - SMALLER and LESS DENSE
function createTrianglePattern() {
    points = [];
    triangles = [];
    
    const spacing = 120; // Bigger spacing = fewer triangles
    const variance = 60;
    const cols = Math.ceil(canvas.width / spacing) + 1;
    const rows = Math.ceil(canvas.height / spacing) + 1;
    
    // Create grid of points with random offset
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            const x = i * spacing + (Math.random() - 0.5) * variance;
            const y = j * spacing + (Math.random() - 0.5) * variance;
            points.push({ 
                x, 
                y, 
                glow: 0,
                targetGlow: 0
            });
        }
    }
    
    // Create triangles - SIMPLIFIED for better performance
    for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < Math.min(points.length, i + 8); j++) {
            for (let k = j + 1; k < Math.min(points.length, i + 12); k++) {
                const p1 = points[i];
                const p2 = points[j];
                const p3 = points[k];
                
                // Calculate distances
                const d12 = Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
                const d23 = Math.sqrt((p2.x - p3.x) ** 2 + (p2.y - p3.y) ** 2);
                const d31 = Math.sqrt((p3.x - p1.x) ** 2 + (p3.y - p1.y) ** 2);
                
                // Only create triangles with reasonable sizes
                if (d12 < spacing * 1.5 && d23 < spacing * 1.5 && d31 < spacing * 1.5 &&
                    d12 > spacing * 0.5 && d23 > spacing * 0.5 && d31 > spacing * 0.5) {
                    triangles.push([i, j, k]);
                }
            }
        }
    }
}

// Track mouse movement - NO smoothing for instant response
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Animation loop
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Check if dark mode is active
    const isDarkMode = document.body.classList.contains('dark-mode');
    
    // Update point glow - FAST response
    points.forEach(point => {
        const dx = mouseX - point.x;
        const dy = mouseY - point.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const maxDistance = 200; // Smaller radius for better performance
        
        if (distance < maxDistance) {
            point.targetGlow = 1 - (distance / maxDistance);
        } else {
            point.targetGlow = 0;
        }
        
        // FAST interpolation - appears and disappears quickly
        if (point.targetGlow > point.glow) {
            point.glow += (point.targetGlow - point.glow) * 0.25; // Fast appear
        } else {
            point.glow += (point.targetGlow - point.glow) * 0.35; // Fast disappear
        }
        
        // Clamp to zero for clean cutoff
        if (point.glow < 0.01) point.glow = 0;
    });
    
    // Draw triangles
    triangles.forEach(tri => {
        const p1 = points[tri[0]];
        const p2 = points[tri[1]];
        const p3 = points[tri[2]];
        
        // Calculate average glow for this triangle
        const avgGlow = (p1.glow + p2.glow + p3.glow) / 3;
        
        if (avgGlow > 0.03) {
            // Draw triangle edges with glow
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.closePath();
            
            if (isDarkMode) {
                // Dark mode: White glowing lines
                ctx.strokeStyle = `rgba(255, 255, 255, ${avgGlow * 0.8})`;
                ctx.shadowColor = `rgba(255, 255, 255, ${avgGlow})`;
            } else {
                // Light mode: Black glowing lines
                ctx.strokeStyle = `rgba(0, 0, 0, ${avgGlow * 0.7})`;
                ctx.shadowColor = `rgba(0, 0, 0, ${avgGlow * 0.8})`;
            }
            
            ctx.lineWidth = 1;
            ctx.shadowBlur = avgGlow * 18;
            ctx.stroke();
            ctx.shadowBlur = 0;
        } else {
            // Draw subtle base pattern
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.closePath();
            
            if (isDarkMode) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
            } else {
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
            }
            
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    });
    
    requestAnimationFrame(animate);
}

// Initialize
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
animate();