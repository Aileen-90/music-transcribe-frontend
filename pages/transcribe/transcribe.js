// miniprogram/pages/transcribe/transcribe.js
import { 
  transcribeAudio, 
  downloadMIDIFile, 
  saveFileToLocal, 
  openMIDIFile,
  checkPDFSupport,    // 新增：检查PDF支持
  generatePDF,        // 新增：生成PDF
  getScoreData        // 新增：获取乐谱数据
} from '../../utils/api.js'

Page({
  data: {
    // 文件相关
    audioFile: null,
    formattedSize: '0.00 MB',

    // 处理状态
    isProcessing: false,
    progress: 0,
    progressText: '正在上传文件...',

    // 结果
    result: null,
    error: null,

    // 乐谱渲染相关
    showScorePreview: false,
    isRenderingScore: false,
    canvasWidth: 300,
    canvasHeight: 200
  },

  onLoad() {
    console.log('转录页面加载')
    // 初始化乐谱渲染器
    this.initScoreRenderer()
  },

  // 初始化乐谱渲染器
  initScoreRenderer() {
    console.log('初始化VexFlow乐谱渲染器')
  },

  // 切换乐谱预览显示
  toggleScorePreview() {
    const showScorePreview = !this.data.showScorePreview
    this.setData({ showScorePreview })
    
    if (showScorePreview && this.data.result) {
      // 显示乐谱时开始渲染
      this.renderScore()
    }
  },

  // 渲染乐谱到Canvas
  renderScore() {
    if (!this.data.result) return
    
    this.setData({ isRenderingScore: true })
    
    // 从后端获取乐谱数据
    getScoreData(this.data.result.filename)
      .then(scoreData => {
        console.log('获取到乐谱数据:', scoreData)
        
        // 使用setTimeout确保Canvas已渲染
        setTimeout(() => {
          const ctx = wx.createCanvasContext('scoreCanvas')
          
          // 清空Canvas
          ctx.clearRect(0, 0, this.data.canvasWidth, this.data.canvasHeight)
          
          // 设置背景
          ctx.setFillStyle('#ffffff')
          ctx.fillRect(0, 0, this.data.canvasWidth, this.data.canvasHeight)
          
          if (scoreData && scoreData.score_data) {
            // 使用真实的乐谱数据渲染
            this.renderRealScore(ctx, scoreData.score_data)
          } else {
            // 使用备用的简单渲染
            this.renderFallbackScore(ctx)
          }
          
          // 绘制到Canvas
          ctx.draw()
          
          this.setData({ isRenderingScore: false })
          
          wx.showToast({
            title: '乐谱渲染完成',
            icon: 'success',
            duration: 1000
          })
          
        }, 100)
      })
      .catch(error => {
        console.error('获取乐谱数据失败:', error)
        
        // 使用备用的简单渲染
        setTimeout(() => {
          const ctx = wx.createCanvasContext('scoreCanvas')
          this.renderFallbackScore(ctx)
          ctx.draw()
          this.setData({ isRenderingScore: false })
        }, 100)
      })
  },

  // 渲染真实乐谱数据
  renderRealScore(ctx, scoreData) {
    // 设置文本样式
    ctx.setFillStyle('#333333')
    ctx.setFontSize(14)
    ctx.setTextAlign('center')
    
    // 渲染乐谱信息
    ctx.fillText('🎼 真实乐谱预览', this.data.canvasWidth / 2, 30)
    ctx.fillText(`音符数量: ${this.data.result.notes_count}`, this.data.canvasWidth / 2, 60)
    ctx.fillText('基于MIDI数据渲染', this.data.canvasWidth / 2, 90)
    
    // 渲染五线谱
    this.drawStaff(ctx, 30, 120)
    
    // 渲染真实音符
    this.drawRealNotes(ctx, scoreData)
  },

  // 渲染备用乐谱
  renderFallbackScore(ctx) {
    // 设置文本样式
    ctx.setFillStyle('#333333')
    ctx.setFontSize(14)
    ctx.setTextAlign('center')
    
    // 渲染乐谱信息
    ctx.fillText('🎼 乐谱预览', this.data.canvasWidth / 2, 30)
    ctx.fillText(`音符数量: ${this.data.result.notes_count}`, this.data.canvasWidth / 2, 60)
    ctx.fillText('使用VexFlow渲染', this.data.canvasWidth / 2, 90)
    
    // 渲染简单的五线谱示例
    this.drawStaff(ctx, 50, 120)
    
    // 渲染音符示例
    this.drawNotes(ctx)
  },

  // 绘制五线谱
  drawStaff(ctx, startX, startY) {
    ctx.setStrokeStyle('#000000')
    ctx.setLineWidth(1)
    
    // 绘制五条线
    for (let i = 0; i < 5; i++) {
      const y = startY + i * 10
      ctx.beginPath()
      ctx.moveTo(startX, y)
      ctx.lineTo(startX + 200, y)
      ctx.stroke()
    }
  },

  // 绘制音符示例
  drawNotes(ctx) {
    ctx.setFillStyle('#000000')
    
    // 绘制几个示例音符
    const notes = [
      { x: 80, y: 115, type: 'quarter' },
      { x: 120, y: 125, type: 'quarter' },
      { x: 160, y: 135, type: 'quarter' },
      { x: 200, y: 125, type: 'quarter' }
    ]
    
    notes.forEach(note => {
      // 绘制音符头
      ctx.beginPath()
      ctx.arc(note.x, note.y, 4, 0, 2 * Math.PI)
      ctx.fill()
      
      // 绘制音符杆
      ctx.fillRect(note.x + 3, note.y - 15, 2, 15)
    })
  },

  // 绘制真实音符数据
  drawRealNotes(ctx, scoreData) {
    ctx.setFillStyle('#000000')
    
    if (!scoreData.staves || !scoreData.staves[0].notes) {
      this.drawNotes(ctx) // 备用方案
      return
    }
    
    const notes = scoreData.staves[0].notes
    const startX = 50
    const baseY = 120
    
    notes.forEach((noteObj, index) => {
      const x = startX + index * 40
      const y = baseY + this.getNoteYOffset(noteObj.keys[0])
      
      // 绘制音符头
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, 2 * Math.PI)
      ctx.fill()
      
      // 绘制音符杆
      ctx.fillRect(x + 3, y - 15, 2, 15)
      
      // 绘制音符时值标记
      this.drawNoteDuration(ctx, x, y, noteObj.duration)
    })
  },

  // 根据音符名称获取Y轴偏移
  getNoteYOffset(noteName) {
    const noteMap = {
      'c/4': 0, 'd/4': -10, 'e/4': -20, 'f/4': -30, 'g/4': -40,
      'a/4': -50, 'b/4': -60, 'c/5': -70
    }
    return noteMap[noteName] || 0
  },

  // 绘制音符时值标记
  drawNoteDuration(ctx, x, y, duration) {
    ctx.setFontSize(10)
    ctx.setTextAlign('left')
    ctx.setFillStyle('#666')
    
    const durationMap = {
      'w': '全', 'h': '二分', 'q': '四分', '8': '八分', '16': '十六分'
    }
    
    const text = durationMap[duration] || duration
    ctx.fillText(text, x - 15, y + 20)
  },

  // 保存乐谱图片
  saveScoreImage() {
    wx.canvasToTempFilePath({
      canvasId: 'scoreCanvas',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.showToast({
              title: '保存成功',
              icon: 'success'
            })
          },
          fail: () => {
            wx.showToast({
              title: '保存失败',
              icon: 'error'
            })
          }
        })
      },
      fail: () => {
        wx.showToast({
          title: '生成图片失败',
          icon: 'error'
        })
      }
    })
  },

  // 选择音频文件
  chooseAudio() {
    const that = this

    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['mp3', 'wav', 'm4a'],
      success(res) {
        const file = res.tempFiles[0]
        console.log('选择的文件:', file)

        // 检查文件大小（10MB限制）
        if (file.size > 10 * 1024 * 1024) {
          wx.showToast({
            title: '文件太大，请选择10MB以内的文件',
            icon: 'error'
          })
          return
        }

        // 创建文件对象
        const fileObj = {
          path: file.path,
          name: file.name,
          size: file.size
        }

        // 调用 onFileSelect 方法格式化大小
        that.onFileSelect(fileObj)
      },
      fail(err) {
        console.error('选择文件失败:', err)
        wx.showToast({
          title: '选择文件失败',
          icon: 'error'
        })
      }
    })
  },

  // 处理文件选择并格式化大小
  onFileSelect(file) {
    const formattedSize = file.size ? (file.size / 1024 / 1024).toFixed(2) + ' MB' : '0.00 MB';
    
    this.setData({
      audioFile: file,
      formattedSize: formattedSize,
      result: null,
      error: null
    });
  },

  // 移除文件
  removeFile() {
    this.setData({
      audioFile: null,
      result: null,
      error: null
    })
  },

  // 开始转录
  startTranscription() {
    if (!this.data.audioFile) {
      wx.showToast({
        title: '请先选择音频文件',
        icon: 'error'
      })
      return
    }

    const that = this

    // 重置状态
    this.setData({
      isProcessing: true,
      progress: 0,
      progressText: '正在上传文件...',
      result: null,
      error: null
    })

    // 更新进度
    const updateProgress = (progress, text) => {
      that.setData({
        progress: progress,
        progressText: text
      })
    }

    // 调用转录API
    transcribeAudio(
      this.data.audioFile.path,
      this.data.audioFile.name,
      updateProgress
    )
      .then(result => {
        console.log('转录成功:', result)

        that.setData({
          isProcessing: false,
          progress: 100,
          result: result
        })

        // 显示转换成功，并提供选项
        that.showSuccessOptions(result);
      })
      .catch(error => {
        console.error('转录失败:', error)

        that.setData({
          isProcessing: false,
          error: error
        })

        wx.showToast({
          title: error,
          icon: 'error',
          duration: 3000
        })
      })
  },

  // 显示成功后的选项
  showSuccessOptions(result) {
    const that = this;
    
    // 如果有PDF支持，显示更多选项
    if (result.pdf_supported) {
      wx.showModal({
        title: '🎵 转换成功！',
        content: `包含 ${result.notes_count || 0} 个音符\n\n请选择要下载的格式：`,
        cancelText: 'MIDI文件',
        confirmText: 'PDF乐谱',
        success(res) {
          if (res.confirm) {
            // 用户选择PDF
            that.generatePDF();
          } else {
            // 用户选择MIDI或取消
            that.downloadOrGenerate();
          }
        }
      });
    } else {
      // 只有MIDI功能
      wx.showToast({
        title: '转换成功！',
        icon: 'success',
        duration: 2000
      });
      
      // 稍后显示下载选项
      setTimeout(() => {
        that.downloadOrGenerate();
      }, 1500);
    }
  },

  // 添加PDF生成按钮
  downloadOrGenerate() {
    const that = this;
    const result = this.data.result;
    
    if (!result) return;
    
    const actions = ['下载MIDI文件'];
    
    // 如果有PDF支持，添加PDF选项
    if (result.pdf_supported) {
      actions.push('生成PDF乐谱');
      actions.push('两者都要');
    }
    
    wx.showActionSheet({
      itemList: actions,
      success: (res) => {
        const tapIndex = res.tapIndex;
        
        if (result.pdf_supported) {
          // 有PDF支持的情况
          switch(tapIndex) {
            case 0: // 下载MIDI
              that.downloadMIDI();
              break;
            case 1: // 生成PDF
              that.generatePDF();
              break;
            case 2: // 两者都要
              that.downloadMIDI().then(() => {
                setTimeout(() => that.generatePDF(), 1000);
              });
              break;
          }
        } else {
          // 只有MIDI的情况
          switch(tapIndex) {
            case 0: // 下载MIDI
              that.downloadMIDI();
              break;
          }
        }
      }
    });
  },

  // 下载MIDI（修改原有的downloadResult）
  downloadMIDI() {
    if (!this.data.result || !this.data.result.filename) {
      wx.showToast({
        title: '没有可下载的文件',
        icon: 'error'
      })
      return Promise.reject('没有文件');
    }

    const that = this
    const filename = this.data.result.filename

    wx.showLoading({
      title: '下载MIDI中...',
      mask: true
    })

    // 1. 下载文件
    return downloadMIDIFile(filename)
      .then(tempFilePath => {
        wx.hideLoading()

        // 2. 保存到本地
        return saveFileToLocal(tempFilePath, filename)
      })
      .then(savedFilePath => {
        // 3. 显示成功消息（不尝试打开MIDI）
        wx.showModal({
          title: '🎵 MIDI下载成功',
          content: 'MIDI文件已保存到本地\n\n请使用音乐软件（如FL Studio、Cubase等）打开',
          showCancel: false,
          confirmText: '好的',
          success: () => {
            // 记录成功
            console.log('MIDI文件保存路径:', savedFilePath);
          }
        });
        
        return savedFilePath;
      })
      .catch(error => {
        wx.hideLoading()
        console.error('MIDI下载失败:', error);
        wx.showToast({
          title: typeof error === 'string' ? error : '下载失败',
          icon: 'error',
          duration: 3000
        })
        throw error;
      })
  },

  // 生成PDF
  generatePDF() {
    const that = this;
    const result = this.data.result;
    
    if (!result || !result.filename) {
      wx.showToast({
        title: '没有可生成的文件',
        icon: 'error'
      })
      return;
    }
    
    const filename = result.filename;
    
    wx.showLoading({
      title: '正在生成PDF乐谱...',
      mask: true
    });
    
    // 先检查PDF支持
    checkPDFSupport()
      .then(support => {
        if (!support.pdf_supported) {
          wx.hideLoading();
          wx.showModal({
            title: '功能不可用',
            content: 'PDF生成功能暂时不可用，请下载MIDI文件后用电脑转换',
            showCancel: false
          });
          return Promise.reject('PDF功能不可用');
        }
        
        // 生成PDF
        return generatePDF(filename);
      })
      .then(pdfResult => {
        wx.hideLoading();
        
        // 下载PDF文件
        return downloadMIDIFile(pdfResult.pdf_filename || pdfResult.filename);
      })
      .then(tempFilePath => {
        // 保存PDF到本地
        const pdfName = `乐谱_${Date.now()}.pdf`;
        return saveFileToLocal(tempFilePath, pdfName);
      })
      .then(savedPath => {
        wx.showModal({
          title: '🎼 PDF生成成功',
          content: '乐谱PDF已保存到本地，可以用PDF阅读器打开',
          showCancel: false,
          confirmText: '好的'
        });
        
        // 尝试打开PDF
        wx.openDocument({
          filePath: savedPath,
          fileType: 'pdf',
          success: () => console.log('PDF打开成功'),
          fail: () => {
            console.log('PDF打开失败，请用其他应用打开');
            // 显示提示
            wx.showToast({
              title: '请用其他应用打开PDF',
              icon: 'none'
            });
          }
        });
      })
      .catch(error => {
        wx.hideLoading();
        console.error('PDF生成失败:', error);
        wx.showToast({
          title: typeof error === 'string' ? error : 'PDF生成失败',
          icon: 'error',
          duration: 3000
        });
      });
  },

  // 分享结果（修复版）
  shareResult() {
    if (!this.data.result) return

    // 显示分享菜单
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
    
    wx.showToast({
      title: '请点击右上角分享',
      icon: 'none',
      duration: 2000
    });
  },

  // 页面分享（修复版）
  onShareAppMessage() {
    const result = this.data.result;
    let title = '音乐转录助手 - 一键将音频转为乐谱';
    
    if (result) {
      title = `我用音乐转录助手生成了${result.notes_count || '一段'}MIDI乐谱！`;
    }
    
    return {
      title: title,
      path: '/pages/transcribe/transcribe',
      imageUrl: '/images/share.jpg'
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    const result = this.data.result;
    let title = '音乐转录助手';
    
    if (result) {
      title = `${result.notes_count || 0}个音符的MIDI乐谱`;
    }
    
    return {
      title: title,
      query: '',
      imageUrl: '/images/share.jpg'
    }
  },

  // 重试
  retryTranscription() {
    this.setData({ error: null })
    this.startTranscription()
  }
})