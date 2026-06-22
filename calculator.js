/**
 * AuraDrive - High-Performance Sports Car ECU Calculator
 */

// --- MATH EXPRESSION PARSER ENGINE ---
class MathParser {
  constructor(angleMode = 'rad') {
    this.angleMode = angleMode; // 'rad' or 'deg'
  }

  evaluate(expressionStr) {
    let cleaned = expressionStr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .replace(/\s+/g, '');

    const tokens = this.tokenize(cleaned);
    let index = 0;

    const parseExpr = () => {
      let val = parseTerm();
      while (index < tokens.length) {
        if (tokens[index] === '+') {
          index++;
          val += parseTerm();
        } else if (tokens[index] === '-') {
          index++;
          val -= parseTerm();
        } else {
          break;
        }
      }
      return val;
    };

    const parseTerm = () => {
      let val = parseFactor();
      while (index < tokens.length) {
        if (tokens[index] === '*') {
          index++;
          val *= parseFactor();
        } else if (tokens[index] === '/') {
          index++;
          let divisor = parseFactor();
          if (divisor === 0) throw new Error('Division by zero');
          val /= divisor;
        } else if (tokens[index] === 'mod') {
          index++;
          let divisor = parseFactor();
          if (divisor === 0) throw new Error('Modulo by zero');
          val = val % divisor;
        } else {
          break;
        }
      }
      return val;
    };

    const parseFactor = () => {
      let val = parsePower();
      while (index < tokens.length) {
        if (tokens[index] === '!') {
          index++;
          val = this.factorial(val);
        } else if (tokens[index] === '%') {
          index++;
          val = val / 100;
        } else {
          break;
        }
      }
      return val;
    };

    const parsePower = () => {
      let val = parsePrimary();
      while (index < tokens.length && tokens[index] === '^') {
        index++;
        let expVal = parsePrimary();
        val = Math.pow(val, expVal);
      }
      return val;
    };

    const parsePrimary = () => {
      if (index >= tokens.length) throw new Error('Unexpected end');

      let token = tokens[index];

      if (token === '-') {
        index++;
        return -parsePrimary();
      }
      if (token === '+') {
        index++;
        return parsePrimary();
      }

      if (token === '(') {
        index++;
        let val = parseExpr();
        if (index >= tokens.length || tokens[index] !== ')') {
          throw new Error('Missing )');
        }
        index++; // consume ')'
        return val;
      }

      if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt'].includes(token)) {
        index++;
        if (index >= tokens.length || tokens[index] !== '(') {
          throw new Error(`Missing '('`);
        }
        index++; // consume '('
        let innerVal = parseExpr();
        if (index >= tokens.length || tokens[index] !== ')') {
          throw new Error(`Missing ')'`);
        }
        index++; // consume ')'
        return this.evalFunc(token, innerVal);
      }

      if (token === 'pi') {
        index++;
        return Math.PI;
      }
      if (token === 'e') {
        index++;
        return Math.E;
      }

      if (!isNaN(parseFloat(token))) {
        index++;
        return parseFloat(token);
      }

      throw new Error(`Syntax error: ${token}`);
    };

    const result = parseExpr();
    if (index < tokens.length) {
      throw new Error(`Syntax error`);
    }

    return parseFloat(result.toPrecision(12));
  }

  tokenize(str) {
    const rawTokens = [];
    let i = 0;
    
    while (i < str.length) {
      let char = str[i];

      if ('()+-*/!^%'.includes(char)) {
        rawTokens.push(char);
        i++;
        continue;
      }

      if (this.isDigit(char) || char === '.') {
        let numStr = '';
        while (i < str.length && (this.isDigit(str[i]) || str[i] === '.' || ( (str[i] === 'e' || str[i] === 'E') && (str[i+1] === '-' || str[i+1] === '+' || this.isDigit(str[i+1])) ))) {
          numStr += str[i];
          if ((str[i] === 'e' || str[i] === 'E') && (str[i+1] === '-' || str[i+1] === '+')) {
            numStr += str[i+1];
            i += 2;
            continue;
          }
          i++;
        }
        rawTokens.push(numStr);
        continue;
      }

      if (this.isLetter(char)) {
        let nameStr = '';
        while (i < str.length && this.isLetter(str[i])) {
          nameStr += str[i];
          i++;
        }
        rawTokens.push(nameStr);
        continue;
      }

      if (char === ' ') {
        i++;
        continue;
      }

      throw new Error(`Unknown symbol: ${char}`);
    }

    // Process tokens for implicit multiplication
    const tokens = [];
    for (let j = 0; j < rawTokens.length; j++) {
      tokens.push(rawTokens[j]);
      if (j < rawTokens.length - 1) {
        const curr = rawTokens[j];
        const next = rawTokens[j + 1];

        const isOperand = (t) => {
          if (!isNaN(parseFloat(t))) return true;
          if (['pi', 'e', ')', '!'].includes(t)) return true;
          return false;
        };

        const isStartingVal = (t) => {
          if (!isNaN(parseFloat(t))) return true;
          if (['pi', 'e', '('].includes(t)) return true;
          if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt'].includes(t)) return true;
          return false;
        };

        if (isOperand(curr) && isStartingVal(next)) {
          tokens.push('*');
        }
      }
    }

    return tokens;
  }

  isDigit(c) {
    return c >= '0' && c <= '9';
  }

  isLetter(c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
  }

  factorial(n) {
    if (n < 0) throw new Error('Negative factorial');
    if (!Number.isInteger(n)) throw new Error('Decimal factorial');
    if (n > 170) return Infinity;
    let val = 1;
    for (let i = 2; i <= n; i++) val *= i;
    return val;
  }

  evalFunc(func, val) {
    switch (func) {
      case 'sin':
        let sinVal = (this.angleMode === 'deg') ? (val * Math.PI / 180) : val;
        let sinRes = Math.sin(sinVal);
        return Math.abs(sinRes) < 1e-14 ? 0 : sinRes;
      case 'cos':
        let cosVal = (this.angleMode === 'deg') ? (val * Math.PI / 180) : val;
        let cosRes = Math.cos(cosVal);
        return Math.abs(cosRes) < 1e-14 ? 0 : cosRes;
      case 'tan':
        let tanVal = (this.angleMode === 'deg') ? (val * Math.PI / 180) : val;
        if (this.angleMode === 'deg' && Math.abs(val % 180) === 90) {
          throw new Error('Undefined tan');
        }
        let tanRes = Math.tan(tanVal);
        return Math.abs(tanRes) < 1e-14 ? 0 : tanRes;
      case 'log':
        if (val <= 0) throw new Error('Domain error');
        return Math.log10(val);
      case 'ln':
        if (val <= 0) throw new Error('Domain error');
        return Math.log(val);
      case 'sqrt':
        if (val < 0) throw new Error('Domain error');
        return Math.sqrt(val);
      default:
        throw new Error(`Unknown function: ${func}`);
    }
  }
}

// --- STATE MANAGEMENT AND INTERFACE CONTROLLER ---

document.addEventListener('DOMContentLoaded', () => {
  // Elements Selection
  const calcContainer = document.getElementById('calcContainer');
  const displayCurrent = document.getElementById('displayCurrent');
  const displayHistory = document.getElementById('displayHistory');
  const indicatorAngle = document.getElementById('indicatorAngle');
  const indicatorMemory = document.getElementById('indicatorMemory');
  
  // Toggles / Options Buttons
  const toggleSoundBtn = document.getElementById('toggleSoundBtn');
  const toggleHistoryBtn = document.getElementById('toggleHistoryBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const toggleAngleBtn = document.getElementById('toggleAngleBtn');
  
  // Mobile tabs
  const modeStandardBtn = document.getElementById('modeStandardBtn');
  const modeScientificBtn = document.getElementById('modeScientificBtn');
  const keypadScientific = document.getElementById('keypadScientific');
  
  // Panels
  const historyDrawer = document.getElementById('historyDrawer');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  
  // HUD Elements
  const hudConsole = document.getElementById('hudConsole');
  const metricMode = document.getElementById('metricMode');

  // State Initialization
  let expression = ''; 
  let isEvaluated = false; 
  let memoryVal = 0;
  let angleMode = 'rad'; 
  let soundEnabled = true;
  const themes = ['carbon-red', 'carbon-cyber', 'carbon-stealth'];
  let themeIndex = 0; 
  let calcHistory = []; 

  // Telemetry HUD Console Log phrases
  const telemetryWelcome = [
    "> SYSTEM CHECK: OK.<br>> AURA_DRIVE READY.<br>> DRIVE MODE: V12_RACE.",
    "> ECU LINK STABLE.<br>> TELEMETRY ACTIVE.<br>> GEARBOX RATIOS DETECTED.",
    "> DOWNFORCE DEPLOYED.<br>> traction CONTROL ACTIVE.<br>> ECU MONITOR ONLINE."
  ];
  const telemetryInput = [
    "> ECU INPUT DETECTED.<br>> LOGGING EQUATION VALS...",
    "> PI-ENGINE LINK ACTIVE.<br>> CALCULATING VECTOR DATA...",
    "> THROTTLE CONTROL LINK OK.<br>> SHUNTING CONVERGENCE...",
    "> CYLINDER TIMING BALANCED.<br>> COMBUSTION MIXTURE OPTIMAL."
  ];
  const telemetrySuccess = [
    "> COMPUTE OK.<br>> SPEEDOMETER CALIBRATED.<br>> DASHBOARD LOGGED.",
    "> VECTOR CONVERGENCE STABLE.<br>> VEHICLE SPECS SYNCHRONIZED.",
    "> TARGET EQUATION RESOLVED.<br>> FUEL EFFICIENCY OPTIMIZED.",
    "> MATH SOLVED.<br>> rpm BALANCED.<br>> LOG TAPE PURGED."
  ];
  const telemetryError = [
    "> ERROR: ECU SYNTAX OVERFLOW.<br>> WARNING: LOGGED TO DASHBOARD.",
    "> ERROR: SYSTEM OUT OF BOUNDS.<br>> WARNING: CHECK RPM LIMITER.",
    "> ECU CRITICAL WARNING:<br>> WRONG PARAMS SUPPLIED."
  ];
  const telemetryClear = [
    "> PURGING ECU CACHE...<br>> TELEMETRY RESET.<br>> V12 CORE IDLE.",
    "> SYSTEM RESET.<br>> ECU RAM PURGED.<br>> DASHBOARD CLEANED."
  ];

  // Restore values from Local Storage
  if (localStorage.getItem('auraCarTheme')) {
    const savedTheme = localStorage.getItem('auraCarTheme');
    themeIndex = themes.indexOf(savedTheme);
    if (themeIndex === -1) themeIndex = 0;
    setTheme(themes[themeIndex]);
  } else {
    setTheme(themes[0]);
  }
  
  if (localStorage.getItem('auraAngleMode')) {
    angleMode = localStorage.getItem('auraAngleMode');
    setAngleMode(angleMode);
  }
  if (localStorage.getItem('auraSoundEnabled')) {
    soundEnabled = localStorage.getItem('auraSoundEnabled') === 'true';
    setSoundState(soundEnabled);
  }
  if (localStorage.getItem('auraHistory')) {
    try {
      calcHistory = JSON.parse(localStorage.getItem('auraHistory'));
      renderHistory();
    } catch (e) {
      calcHistory = [];
    }
  }

  // Welcome console log
  updateHud(telemetryWelcome);

  // Initialize Raindrops slide physics
  initRaindrops();

  // Set memory indicator state on boot
  updateMemoryIndicator();

  const parser = new MathParser(angleMode);

  // --- AUDIO SYNTHESIS CHIME FEEDBACK ---
  function playBeep(type = 'click') {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      
      if (type === 'error') {
        // High dual-tone dashboard warning beep
        const now = audioCtx.currentTime;
        const playAlert = (freq, start, duration) => {
          const osc = audioCtx.createOscillator();
          const gainNode = audioCtx.createGain();
          osc.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          
          osc.type = 'sawtooth'; 
          osc.frequency.setValueAtTime(freq, start); 
          
          gainNode.gain.setValueAtTime(0.04, start);
          gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);
          
          osc.start(start);
          osc.stop(start + duration);
        };
        playAlert(880, now, 0.15); // A5
        playAlert(880, now + 0.18, 0.15);
      } 
      else if (type === 'success') {
        // Dashboard chime (high double sine tone)
        const now = audioCtx.currentTime;
        const playTone = (freq, start, duration) => {
          const osc = audioCtx.createOscillator();
          const gainNode = audioCtx.createGain();
          osc.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          
          gainNode.gain.setValueAtTime(0.03, start);
          gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);
          
          osc.start(start);
          osc.stop(start + duration);
        };
        
        playTone(987.77, now, 0.06); // B5
        playTone(1318.51, now + 0.05, 0.15); // E6
      } 
      else {
        // Mechanical steering wheel toggle/click
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.02);
        
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.02);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.02);
      }
    } catch (e) {
      console.warn('Audio synthesis failed:', e);
    }
  }

  // --- TELEMETRY CONSOLE WRITER ---
  function updateHud(phraseArray) {
    if (!hudConsole) return;
    const randomIndex = Math.floor(Math.random() * phraseArray.length);
    const phrase = phraseArray[randomIndex];
    hudConsole.innerHTML = phrase;
    
    // Quick blink fade-in
    hudConsole.style.opacity = '0.5';
    setTimeout(() => {
      hudConsole.style.opacity = '1';
    }, 60);
  }

  // --- SLIDING RAINDROPS ENGINE ---
  function initRaindrops() {
    const container = document.getElementById('rainContainer');
    if (!container) return;

    setInterval(() => {
      if (container.children.length > 40) {
        container.removeChild(container.firstChild);
      }

      const drop = document.createElement('div');
      drop.className = 'drop';

      // Random sizes, speeds, and spread
      const height = Math.random() * 40 + 30; // 30px - 70px length
      drop.style.height = `${height}px`;
      drop.style.left = `${Math.random() * 120 - 10}%`; // spread wide
      
      const fallDuration = Math.random() * 1.4 + 0.8; // fast fall
      drop.style.animationDuration = `${fallDuration}s`;

      container.appendChild(drop);
    }, 120);
  }

  // --- RENDERING & EXPRESSION FORMATTING ---
  function formatExpression(expr) {
    if (!expr) return '0';
    let formatted = expr
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' ÷ ')
      .replace(/mod/g, ' mod ')
      .replace(/pi/g, 'π')
      .replace(/\^/g, '^');

    formatted = formatted.replace(/\+/g, ' + ');
    formatted = formatted.replace(/([0-9πe\)!])\-/g, '$1 − '); 
    formatted = formatted.replace(/(?<![0-9πe\)!])\-/g, '−'); 
    return formatted;
  }

  function updateDisplay() {
    displayCurrent.textContent = formatExpression(expression);
    displayCurrent.parentElement.scrollLeft = displayCurrent.parentElement.scrollWidth;
  }

  // --- LOGIC ACTIONS ---
  function handleInput(val) {
    playBeep('click');

    // Occasional HUD log telemetry updates on input
    if (Math.random() < 0.25) {
      updateHud(telemetryInput);
    }

    if (isEvaluated) {
      isEvaluated = false;
      const isOperator = ['+', '-', '*', '/', 'mod', '^', '!', '%'].includes(val);
      if (!isOperator) {
        expression = '';
      }
    }

    if (val === 'sin' || val === 'cos' || val === 'tan' || val === 'log' || val === 'ln' || val === 'sqrt') {
      expression += val + '(';
    } else if (val === 'pow') {
      expression += '^';
    } else if (val === 'sqr') {
      expression += '^2';
    } else if (val === 'factorial') {
      expression += '!';
    } else if (val === 'pi') {
      expression += 'pi';
    } else if (val === 'e') {
      expression += 'e';
    } else if (val === 'exp') {
      expression += 'E';
    } else {
      expression += val;
    }

    updateDisplay();
  }

  function handleClear() {
    playBeep('click');
    updateHud(telemetryClear);
    expression = '';
    displayHistory.textContent = '';
    isEvaluated = false;
    updateDisplay();
  }

  function handleBackspace() {
    playBeep('click');
    if (isEvaluated) {
      expression = '';
      displayHistory.textContent = '';
      isEvaluated = false;
      updateDisplay();
      return;
    }

    const functionPatterns = ['sin(', 'cos(', 'tan(', 'log(', 'sqrt(', 'ln('];
    let deletedFunction = false;
    
    for (let fn of functionPatterns) {
      if (expression.endsWith(fn)) {
        expression = expression.slice(0, -fn.length);
        deletedFunction = true;
        break;
      }
    }

    if (!deletedFunction) {
      expression = expression.slice(0, -1);
    }

    updateDisplay();
  }

  function handleEvaluate() {
    if (!expression) return;
    try {
      parser.angleMode = angleMode;
      const result = parser.evaluate(expression);
      
      displayHistory.textContent = formatExpression(expression) + ' =';
      
      addHistoryItem(expression, result);
      
      expression = String(result);
      isEvaluated = true;
      updateDisplay();

      updateHud(telemetrySuccess);
      playBeep('success');
    } catch (err) {
      playBeep('error');
      updateHud(telemetryError);
      
      // Visual Error shake animation
      displayCurrent.classList.add('error-shake');
      const prevVal = displayCurrent.textContent;
      displayCurrent.textContent = err.message || 'Syntax Error';
      setTimeout(() => {
        displayCurrent.classList.remove('error-shake');
        displayCurrent.textContent = prevVal;
      }, 900);
    }
  }

  // --- MEMORY CONTROLS ---
  function handleMemory(action) {
    playBeep('click');
    try {
      parser.angleMode = angleMode;
      let evaluatedResult = expression ? parser.evaluate(expression) : 0;

      switch (action) {
        case 'mc':
          memoryVal = 0;
          break;
        case 'mr':
          if (isEvaluated) {
            expression = String(memoryVal);
            isEvaluated = false;
          } else {
            expression += String(memoryVal);
          }
          updateDisplay();
          break;
        case 'm-plus':
          memoryVal += evaluatedResult;
          break;
        case 'm-minus':
          memoryVal -= evaluatedResult;
          break;
      }
      
      updateMemoryIndicator();
    } catch (err) {
      playBeep('error');
    }
  }

  function updateMemoryIndicator() {
    if (memoryVal !== 0) {
      indicatorMemory.classList.add('active');
    } else {
      indicatorMemory.classList.remove('active');
    }
  }

  // --- SETTINGS AND TOGGLES ---
  function setTheme(themeName) {
    themes.forEach(t => document.body.classList.remove(`theme-${t}`));
    document.body.classList.add(`theme-${themeName}`);
    localStorage.setItem('auraCarTheme', themeName);

    // Sync theme header icons
    const themeCarbonIcon = document.querySelector('.theme-icon-carbon');
    const themeCyberIcon = document.querySelector('.theme-icon-cyber');
    const themeStealthIcon = document.querySelector('.theme-icon-stealth');

    themeCarbonIcon.classList.add('hidden');
    themeCyberIcon.classList.add('hidden');
    themeStealthIcon.classList.add('hidden');

    if (themeName === 'carbon-red') {
      themeCarbonIcon.classList.remove('hidden');
      if (metricMode) metricMode.textContent = 'V12_RACE';
    } 
    else if (themeName === 'carbon-cyber') {
      themeCyberIcon.classList.remove('hidden');
      if (metricMode) metricMode.textContent = 'DRIFT_SPEC';
    } 
    else if (themeName === 'carbon-stealth') {
      themeStealthIcon.classList.remove('hidden');
      if (metricMode) metricMode.textContent = 'STEALTH_GT';
    }
  }

  function setAngleMode(mode) {
    angleMode = mode;
    localStorage.setItem('auraAngleMode', mode);
    indicatorAngle.textContent = mode.toUpperCase();
    
    if (toggleAngleBtn) {
      toggleAngleBtn.textContent = mode === 'rad' ? 'DEG' : 'RAD';
      toggleAngleBtn.title = mode === 'rad' ? 'Switch to Degrees' : 'Switch to Radians';
    }
  }

  function setSoundState(state) {
    soundEnabled = state;
    localStorage.setItem('auraSoundEnabled', state);
    
    const soundOn = document.querySelector('.sound-on-icon');
    const soundOff = document.querySelector('.sound-off-icon');

    if (state) {
      toggleSoundBtn.classList.add('active');
      soundOn.classList.remove('hidden');
      soundOff.classList.add('hidden');
    } else {
      toggleSoundBtn.classList.remove('active');
      soundOn.classList.add('hidden');
      soundOff.classList.remove('hidden');
    }
  }

  // Toggle Rad/Deg
  toggleAngleBtn.addEventListener('click', () => {
    playBeep('click');
    setAngleMode(angleMode === 'rad' ? 'deg' : 'rad');
  });

  // Cycle themes (Carbon Red -> Cyber Amber -> Stealth Spec)
  themeToggleBtn.addEventListener('click', () => {
    playBeep('click');
    themeIndex = (themeIndex + 1) % themes.length;
    setTheme(themes[themeIndex]);
  });

  // Toggle Sound Click feedback
  toggleSoundBtn.addEventListener('click', () => {
    setSoundState(!soundEnabled);
    playBeep('click');
  });

  // --- MOBILE VIEWS / SCREEN WIDTH LAYOUT ADAPTATION ---
  function initLayout() {
    const isDesktopWidth = window.innerWidth >= 768;
    if (isDesktopWidth) {
      calcContainer.classList.add('wide-mode');
      keypadScientific.classList.remove('hidden-mobile');
    } else {
      calcContainer.classList.remove('wide-mode');
      modeStandardBtn.classList.add('active');
      modeScientificBtn.classList.remove('active');
      keypadScientific.classList.add('hidden-mobile');
    }
  }

  window.addEventListener('resize', initLayout);
  initLayout();

  // Mobile Tabs interaction
  modeStandardBtn.addEventListener('click', () => {
    playBeep('click');
    modeStandardBtn.classList.add('active');
    modeScientificBtn.classList.remove('active');
    keypadScientific.classList.add('hidden-mobile');
  });

  modeScientificBtn.addEventListener('click', () => {
    playBeep('click');
    modeScientificBtn.classList.add('active');
    modeStandardBtn.classList.remove('active');
    keypadScientific.classList.remove('hidden-mobile');
  });

  // --- HISTORY MANAGEMENT ---
  function toggleHistoryDrawer() {
    playBeep('click');
    historyDrawer.classList.toggle('open');
    toggleHistoryBtn.classList.toggle('active');
  }

  toggleHistoryBtn.addEventListener('click', toggleHistoryDrawer);

  document.addEventListener('click', (e) => {
    if (!historyDrawer.contains(e.target) && 
        !toggleHistoryBtn.contains(e.target) && 
        historyDrawer.classList.contains('open')) {
      toggleHistoryDrawer();
    }
  });

  function addHistoryItem(expr, res) {
    calcHistory.unshift({ expr, result: res });
    if (calcHistory.length > 30) calcHistory.pop();
    
    localStorage.setItem('auraHistory', JSON.stringify(calcHistory));
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    
    if (calcHistory.length === 0) {
      historyList.innerHTML = '<div class="empty-history-msg">NO RECENT LOGS REGISTERED</div>';
      return;
    }

    calcHistory.forEach((item) => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      historyItem.setAttribute('data-expr', item.expr);
      
      historyItem.innerHTML = `
        <span class="history-item-expr">${formatExpression(item.expr)}</span>
        <span class="history-item-result">${item.result}</span>
      `;
      
      historyItem.addEventListener('click', () => {
        playBeep('click');
        expression = item.expr;
        isEvaluated = false;
        displayHistory.textContent = '';
        updateDisplay();
        toggleHistoryDrawer();
      });

      historyList.appendChild(historyItem);
    });
  }

  clearHistoryBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playBeep('click');
    calcHistory = [];
    localStorage.removeItem('auraHistory');
    renderHistory();
  });

  // --- KEYPAD BUTTON CLICK INTERACTION ---
  const keys = document.querySelectorAll('.key');
  keys.forEach(key => {
    key.addEventListener('click', () => {
      const val = key.getAttribute('data-val');
      if (!val) return;

      if (key.classList.contains('btn-sci-memory')) {
        handleMemory(val);
      } else if (val === 'clear') {
        handleClear();
      } else if (val === 'backspace') {
        handleBackspace();
      } else if (val === 'equals') {
        handleEvaluate();
      } else if (val === 'rad-deg') {
        // Handled in DEG/RAD event listener
      } else {
        let mappedVal = val;
        if (val === 'add') mappedVal = '+';
        else if (val === 'subtract') mappedVal = '-';
        else if (val === 'multiply') mappedVal = '*';
        else if (val === 'divide') mappedVal = '/';
        else if (val === 'percent') mappedVal = '%';
        
        handleInput(mappedVal);
      }
    });
  });

  // --- HARDWARE KEYBOARD EVENT BINDINGS ---
  document.addEventListener('keydown', (e) => {
    const key = e.key;

    if (/[0-9.]/.test(key)) {
      e.preventDefault();
      handleInput(key);
    }
    else if (key === '+') {
      e.preventDefault();
      handleInput('+');
    } else if (key === '-') {
      e.preventDefault();
      handleInput('-');
    } else if (key === '*') {
      e.preventDefault();
      handleInput('*');
    } else if (key === '/') {
      e.preventDefault();
      handleInput('/');
    } else if (key === '%') {
      e.preventDefault();
      handleInput('%');
    } else if (key === '^') {
      e.preventDefault();
      handleInput('^');
    } else if (key === '!') {
      e.preventDefault();
      handleInput('!');
    }
    else if (key === '(') {
      e.preventDefault();
      handleInput('(');
    } else if (key === ')') {
      e.preventDefault();
      handleInput(')');
    }
    else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      handleEvaluate();
    } else if (key === 'Backspace') {
      e.preventDefault();
      handleBackspace();
    } else if (key === 'Escape') {
      e.preventDefault();
      handleClear();
    }
    else if (key.toLowerCase() === 'e' && !expression.endsWith('ln') && !expression.endsWith('sin') && !expression.endsWith('cos') && !expression.endsWith('tan') && !expression.endsWith('log')) {
      e.preventDefault();
      handleInput('e');
    }
  });
});
