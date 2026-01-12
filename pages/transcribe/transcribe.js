// miniprogram/pages/transcribe/transcribe.js
import { transcribeAudio, downloadMIDIFile, saveFileToLocal, openMIDIFile } from '../../utils/api.js'

Page({
  data: {
    // 文件相关
    audioFile: null,

    // 处理状态
    isProcessing: false,
    progress: 0,
    progressText: '正在上传文件...',

    // 结果
    result: null,
    error: null
  },

  onLoad() {
    console.log('转录页面加载')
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

        wx.showToast({
          title: '转换成功！',
          icon: 'success',
          duration: 2000
        })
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

  // 下载结果
  downloadResult() {
    if (!this.data.result || !this.data.result.filename) {
      wx.showToast({
        title: '没有可下载的文件',
        icon: 'error'
      })
      return
    }

    const that = this
    const filename = this.data.result.filename

    wx.showLoading({
      title: '准备下载...',
      mask: true
    })

    // 1. 下载文件
    downloadMIDIFile(filename)
      .then(tempFilePath => {
        wx.hideLoading()

        // 2. 保存到本地
        return saveFileToLocal(tempFilePath, filename)
      })
      .then(savedFilePath => {
        // 3. 打开文件
        openMIDIFile(savedFilePath)
      })
      .catch(error => {
        wx.hideLoading()
        wx.showToast({
          title: error,
          icon: 'error',
          duration: 3000
        })
      })
  },

  // 分享结果
  shareResult() {
    if (!this.data.result) return

    wx.showShareMenu({
      withShareTicket: true
    })

    // 或者显示分享选项
    wx.showActionSheet({
      itemList: ['分享给好友', '生成分享图'],
      success(res) {
        if (res.tapIndex === 0) {
          // 分享给好友
          wx.shareAppMessage({
            title: '我刚用音乐转录助手生成了MIDI乐谱',
            path: '/pages/transcribe/transcribe'
          })
        }
      }
    })
  },

  // 重试
  retryTranscription() {
    this.setData({ error: null })
    this.startTranscription()
  },

  // 页面分享
  onShareAppMessage() {
    return {
      title: '音乐转录助手 - 一键将音频转为乐谱',
      path: '/pages/transcribe/transcribe',
      imageUrl: '/images/share.jpg'
    }
  }
})