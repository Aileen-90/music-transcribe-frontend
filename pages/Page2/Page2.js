Page({
  onLoad() {
    try {
      this.windowInfo = wx.getWindowInfo();
    } catch (err) {
      console.warn('获取窗口信息失败，使用默认值', err);
      this.windowInfo = { windowWidth: 375, pixelRatio: 2 };
    }
    
    // 初始化音频上下文
    this.audioContexts = new Map(); // 存储音频上下文
    this.initAudio();
  },

  // 初始化音频
  initAudio() {
    try {
      // 可以在这里预加载音频文件
      console.log('音频系统初始化完成');
    } catch (error) {
      console.warn('音频初始化失败:', error);
    }
  },

  onReady() {
    wx.createSelectorQuery()
      .select('#pianoCanvasDom')
      .fields({ node: true, size: true })
      .exec((res) => {
        const info = res && res[0];
        if (!info || !info.node) {
          console.warn('canvas 节点获取失败', res);
          return;
        }

        this.initCanvas(info.node, info.width, info.height);
        this.drawStaticKeyboard();
        this.calculateKeyRegions(); // 计算琴键区域
      });
  },

  initCanvas(canvas, cssWidth, cssHeight) {
    const ctx = canvas.getContext('2d');

    const dpr =
      this.windowInfo.pixelRatio ||
      (wx.wx.getWindowInfo && wx.getWindowInfo().pixelRatio) ||
      2;

    const width =
      cssWidth || this.windowInfo.windowWidth || 375;
    const height = cssHeight || 140;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    if (canvas.style) {
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    ctx.scale(dpr, dpr);

    this.ctx = ctx;
    this.canvasSize = { width, height };
    this.canvas = canvas;
  },

  // 计算琴键触摸区域
  calculateKeyRegions() {
    const { width, height } = this.canvasSize;
    const whiteKeyCount = 29;
    const boardTop = 12;
    const sidePadding = 6;
    const whiteKeyWidth = width / whiteKeyCount;
    const whiteKeyHeight = height - boardTop - 14;

    this.keyRegions = [];

    // 白键区域
    for (let i = 0; i < whiteKeyCount; i++) {
      const keyX = i * whiteKeyWidth + sidePadding;
      const keyWidth = whiteKeyWidth - sidePadding * 2;
      
      this.keyRegions.push({
        type: 'white',
        x: keyX,
        y: boardTop,
        width: keyWidth,
        height: whiteKeyHeight,
        note: this.getNoteForWhiteKey(i),
        index: i
      });
    }

    // 黑键区域
    const blackKeyWidth = (whiteKeyWidth) * 0.6;
    const blackKeyHeight = whiteKeyHeight * 0.65;
    const blackKeyPositions = [
      0.7, 1.7,           // 第1组
      3.7, 4.7, 5.7,      // 第2组
      7.7, 8.7,           // 第3组
      10.7, 11.7, 12.7,   // 第4组
      14.7, 15.7,         // 第5组
      17.7, 18.7, 19.7,   // 第6组
      21.7, 22.7,         // 第7组
      24.7, 25.7, 26.7    // 第8组
    ];

    blackKeyPositions.forEach((pos, index) => {
      const centerX = pos * whiteKeyWidth + sidePadding;
      const keyX = centerX - blackKeyWidth / 2;
      
      this.keyRegions.push({
        type: 'black',
        x: keyX,
        y: boardTop,
        width: blackKeyWidth,
        height: blackKeyHeight,
        note: this.getNoteForBlackKey(index),
        index: whiteKeyCount + index
      });
    });
  },

  // 获取白键音符
  getNoteForWhiteKey(index) {
    const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const octave = Math.floor(index / 7) + 4;
    const noteIndex = index % 7;
    return notes[noteIndex] + octave;
  },

  // 获取黑键音符
  getNoteForBlackKey(index) {
    const notes = ['C#', 'D#', 'F#', 'G#', 'A#'];
    const groupIndex = Math.floor(index / 5);
    const noteIndex = index % 5;
    const octave = 4 + groupIndex;
    
    // 处理黑键的音符序列
    const blackNoteSequence = ['C#', 'D#', 'F#', 'G#', 'A#'];
    return blackNoteSequence[noteIndex] + octave;
  },

  // 触摸事件处理
  onPianoTouch(e) {
    const touch = e.touches[0];
    if (!touch) return;
    
    const x = touch.x;
    const y = touch.y;
    
    const pressedKey = this.findKeyAtPosition(x, y);
    if (pressedKey) {
      this.playNote(pressedKey.note);
      this.highlightKey(pressedKey);
    }
  },

  // 查找触摸位置对应的琴键
  findKeyAtPosition(x, y) {
    // 先检查黑键（因为黑键在上面）
    for (let i = this.keyRegions.length - 1; i >= 0; i--) {
      const key = this.keyRegions[i];
      if (key.type === 'black' && 
          x >= key.x && x <= key.x + key.width &&
          y >= key.y && y <= key.y + key.height) {
        return key;
      }
    }
    
    // 再检查白键
    for (let i = 0; i < this.keyRegions.length; i++) {
      const key = this.keyRegions[i];
      if (key.type === 'white' && 
          x >= key.x && x <= key.x + key.width &&
          y >= key.y && y <= key.y + key.height) {
        return key;
      }
    }
    
    return null;
  },

  // 播放音符
  playNote(note) {
    console.log('播放音符:', note);
    
    // 停止之前相同音符的播放
    if (this.audioContexts.has(note)) {
      this.stopNote(note);
    }

    try {
      // 创建音频上下文并播放
      const audioContext = wx.createInnerAudioContext();
      audioContext.obeyMuteSwitch = false; // 忽略静音开关
      
      // 使用频率生成声音（简单的正弦波）
      this.playTone(note, audioContext);
      
      this.audioContexts.set(note, audioContext);
      
      // 2秒后自动停止
      setTimeout(() => {
        this.stopNote(note);
      }, 2000);
      
    } catch (error) {
      console.warn('播放音符失败:', error);
      // 备用：震动反馈
      wx.vibrateShort();
    }
  },

  // 使用频率播放音调
  playTone(note, audioContext) {
    const frequency = this.noteToFrequency(note);
    
    // 如果支持Web Audio API，可以使用更精确的合成
    if (wx.createWebAudioContext) {
      try {
        const webAudioContext = wx.createWebAudioContext();
        const oscillator = webAudioContext.createOscillator();
        const gainNode = webAudioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(webAudioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, webAudioContext.currentTime);
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, webAudioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, webAudioContext.currentTime + 2);
        
        oscillator.start();
        oscillator.stop(webAudioContext.currentTime + 2);
        
        this.audioContexts.set(note, { oscillator, gainNode, context: webAudioContext });
        return;
      } catch (webAudioError) {
        console.warn('Web Audio API 不可用，使用备用方案');
      }
    }
    
    // 备用方案：使用预录的音频文件（需要你提供音频文件）
    // audioContext.src = '/audio/' + note + '.mp3';
    // audioContext.play();
    
    // 临时方案：使用系统提示音
    wx.vibrateShort();
  },

  // 音符转频率
  noteToFrequency(note) {
    const noteMap = {
      'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63,
      'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00,
      'A#4': 466.16, 'B4': 493.88, 'C5': 523.25, 'C#5': 554.37, 'D5': 587.33,
      'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99,
      'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77, 'C6': 1046.50
    };
    
    return noteMap[note] || 440; // 默认返回A4的频率
  },

  // 停止音符
  stopNote(note) {
    if (this.audioContexts.has(note)) {
      const audioObj = this.audioContexts.get(note);
      if (audioObj.oscillator) {
        // Web Audio API
        try {
          audioObj.oscillator.stop();
        } catch (e) {
          // 忽略停止错误
        }
      } else {
        // InnerAudioContext
        try {
          audioObj.stop();
          audioObj.destroy();
        } catch (e) {
          // 忽略停止错误
        }
      }
      this.audioContexts.delete(note);
    }
  },

  // 高亮琴键
  highlightKey(key) {
    const ctx = this.ctx;
    const { type, x, y, width, height } = key;
    
    // 保存原始状态
    ctx.save();
    
    // 绘制高亮效果
    ctx.fillStyle = type === 'white' ? '#ffeb3b' : '#ff9800';
    ctx.globalAlpha = 0.6;
    
    if (type === 'white') {
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = '#ffc107';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, width, height);
    } else {
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = '#ff5722';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, width, height);
    }
    
    // 恢复原始状态
    ctx.restore();
    
    // 0.1秒后重绘键盘取消高亮
    setTimeout(() => {
      this.drawStaticKeyboard();
    }, 100);
  },

  // 原有的绘制键盘方法保持不变
  drawStaticKeyboard() {
    if (!this.ctx || !this.canvasSize) return;

    const ctx = this.ctx;
    const { width, height } = this.canvasSize;

    const whiteKeyCount = 29;
    const boardTop = 12;
    const boardBottom = 14;
    const sidePadding = 6;

    const whiteKeyHeight = height - boardTop - boardBottom;
    const whiteKeyWidth = width / whiteKeyCount;

    
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#111822';
    ctx.fillRect(0, 0, width, boardTop);
    ctx.fillRect(0, height - boardBottom, width, boardBottom);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    for (let i = 0; i < whiteKeyCount; i++) {
      const keyX = i * whiteKeyWidth + sidePadding;
      const keyWidth = whiteKeyWidth - sidePadding * 2;
      ctx.beginPath();
      ctx.rect(keyX, boardTop, keyWidth, whiteKeyHeight);
      ctx.fill();
      ctx.stroke();
    }

    const blackKeyWidth = (whiteKeyWidth ) * 0.6;
    const blackKeyHeight = whiteKeyHeight * 0.65;
    const blackKeyPositions = [
      0.7, 1.7,           // 第1组
      3.7, 4.7, 5.7,      // 第2组
      7.7, 8.7,           // 第3组
      10.7, 11.7, 12.7,   // 第4组
      14.7, 15.7,         // 第5组
      17.7, 18.7, 19.7,   // 第6组
      21.7, 22.7,         // 第7组
      24.7, 25.7, 26.7    // 第8组
    ];

    ctx.fillStyle = '#1c2733';
    ctx.strokeStyle = '#0f1822';
    blackKeyPositions.forEach((pos) => {
      const centerX = pos * whiteKeyWidth + sidePadding;
      const keyX = centerX - blackKeyWidth / 2;
      ctx.beginPath();
      ctx.rect(keyX, boardTop, blackKeyWidth, blackKeyHeight);
      ctx.fill();
      ctx.stroke();
    });
  },

  onUnload() {
    // 清理所有音频资源
    this.audioContexts.forEach((audio, note) => {
      this.stopNote(note);
    });
  }
});