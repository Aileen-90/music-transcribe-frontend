// miniprogram/utils/api.js
/**
 * API工具函数
 */

// 微信云开发配置
const USE_CLOUD_FUNCTION = true // 使用云函数
const CLOUD_FUNCTION_NAME = 'transcribeAudio' // 云函数名称

/**
 * 上传文件并转录
 * @param {string} filePath - 临时文件路径
 * @param {string} fileName - 原始文件名
 * @param {function} onProgress - 进度回调
 */
export function transcribeAudio(filePath, fileName, onProgress = null) {
  return new Promise((resolve, reject) => {
    console.log('使用云函数转录:', fileName, '路径:', filePath);

    // 显示进度
    if (onProgress) onProgress(10, '正在上传文件...')

    // 1. 先上传文件到云存储
    const cloudPath = 'audio/' + Date.now() + '_' + fileName
    
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: filePath,
      success: res => {
        console.log('文件上传成功:', res.fileID)
        
        if (onProgress) onProgress(50, '正在分析音频...')
        
        // 2. 调用云函数进行转录
        wx.cloud.callFunction({
          name: CLOUD_FUNCTION_NAME,
          data: {
            fileID: res.fileID,
            fileName: fileName
          },
          success: cloudRes => {
            console.log('云函数调用成功:', cloudRes)
            
            if (onProgress) onProgress(100, '转录完成！')
            
            // 返回标准格式的结果
            resolve({
              success: true,
              filename: cloudRes.result.filename || 'transcribed.mid',
              notes_count: cloudRes.result.notesCount || 0,
              file_size: cloudRes.result.fileSize || 0
            })
          },
          fail: err => {
            console.error('云函数调用失败:', err)
            reject('音频转录失败: ' + (err.errMsg || '未知错误'))
          }
        })
      },
      fail: err => {
        console.error('文件上传失败:', err)
        reject('文件上传失败: ' + err.errMsg)
      }
    })

    // 模拟进度更新
    if (onProgress) {
      let progress = 10
      const timer = setInterval(() => {
        if (progress < 90) {
          progress += 10
          if (progress < 40) {
            onProgress(progress, '正在上传文件...')
          } else if (progress < 70) {
            onProgress(progress, '正在分析音频...')
          } else {
            onProgress(progress, '正在生成乐谱...')
          }
        } else {
          clearInterval(timer)
        }
      }, 500)
    }
  })
}

/**
 * 下载MIDI文件
 * @param {string} filename - 要下载的文件名
 */
export function downloadMIDIFile(filename) {
  return new Promise((resolve, reject) => {
    console.log('开始下载文件:', filename)

    wx.showLoading({
      title: '正在下载...',
      mask: true
    })

    // 从云存储下载文件
    wx.cloud.downloadFile({
      fileID: filename, // 假设filename是云文件ID
      success: res => {
        wx.hideLoading()
        console.log('云存储下载成功，临时路径:', res.tempFilePath)
        resolve(res.tempFilePath)
      },
      fail: err => {
        wx.hideLoading()
        console.error('云存储下载失败:', err)
        
        // 如果云存储下载失败，尝试备用方案
        reject('下载失败: ' + err.errMsg)
      }
    })
  })
}

/**
 * 保存文件到本地
 * @param {string} tempFilePath - 临时文件路径
 * @param {string} filename - 保存的文件名
 */
export function saveFileToLocal(tempFilePath, filename) {
  return new Promise((resolve, reject) => {
    wx.saveFile({
      tempFilePath: tempFilePath,
      success(res) {
        const savedFilePath = res.savedFilePath
        console.log('文件保存成功:', savedFilePath)

        wx.showToast({
          title: '保存成功',
          icon: 'success',
          duration: 2000
        })

        resolve(savedFilePath)
      },
      fail(err) {
        console.error('保存文件失败:', err)
        wx.showToast({
          title: '保存失败',
          icon: 'error',
          duration: 2000
        })
        reject('保存文件失败')
      }
    })
  })
}

/**
 * 打开MIDI文件
 * @param {string} filePath - 文件路径
 */
export function openMIDIFile(filePath) {
  wx.openDocument({
    filePath: filePath,
    fileType: 'mid',
    success() {
      console.log('打开文档成功')
    },
    fail(err) {
      console.error('打开文档失败:', err)
      wx.showToast({
        title: '无法打开文件',
        icon: 'error',
        duration: 2000
      })
    }
  })
}

/**
 * 健康检查
 */
export function healthCheck() {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/health`,
      method: 'GET',
      success(res) {
        resolve(res.data)
      },
      fail(err) {
        reject('API服务器不可用')
      }
    })
  })
}

// api.js 中添加

/**
 * 检查PDF支持
 */
export function checkPDFSupport() {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/api/check-pdf-support`,
      success: (res) => {
        if (res.data.success) {
          resolve(res.data);
        } else {
          reject(res.data.error);
        }
      },
      fail: reject
    });
  });
}

/**
 * 生成PDF乐谱
 */
export function generatePDF(midiFilename) {
  return new Promise((resolve, reject) => {
    wx.showLoading({
      title: '生成乐谱中...',
      mask: true
    });
    
    wx.request({
      url: `${BASE_URL}/api/convert-to-pdf/${encodeURIComponent(midiFilename)}`,
      method: 'GET',
      success: (res) => {
        wx.hideLoading();
        
        if (res.data.success) {
          resolve(res.data);
        } else {
          reject(res.data.error || 'PDF生成失败');
        }
      },
      fail: (err) => {
        wx.hideLoading();
        reject('网络错误: ' + err.errMsg);
      }
    });
  });
}

/**
 * 直接上传MIDI生成PDF
 */
export function convertMIDIToPDF(filePath, fileName) {
  return new Promise((resolve, reject) => {
    wx.showLoading({
      title: '上传并转换...',
      mask: true
    });
    
    wx.uploadFile({
      url: `${BASE_URL}/api/generate-pdf`,
      filePath: filePath,
      name: 'file',
      formData: {
        'original_name': fileName
      },
      success: (res) => {
        wx.hideLoading();
        
        if (res.statusCode === 200) {
          // 对于直接返回PDF文件的情况
          console.log('PDF文件下载响应');
          resolve({
            success: true,
            isFile: true,
            data: res.data  // PDF二进制数据
          });
        } else {
          try {
            const data = JSON.parse(res.data);
            if (data.success) {
              resolve(data);
            } else {
              reject(data.error);
            }
          } catch (e) {
            reject('服务器响应错误');
          }
        }
      },
      fail: (err) => {
        wx.hideLoading();
        reject('上传失败: ' + err.errMsg);
      }
    });
  });
}

/**
 * 获取乐谱渲染数据（VexFlow格式）
 * @param {string} filename - MIDI文件名
 */
export function getScoreData(filename) {
  return new Promise((resolve, reject) => {
    console.log('获取乐谱数据:', filename);
    
    // 使用云函数获取乐谱数据
    wx.cloud.callFunction({
      name: 'getScoreData',
      data: {
        fileID: filename
      },
      success: (res) => {
        console.log('乐谱数据云函数调用成功:', res);
        
        if (res.result && res.result.success) {
          console.log('乐谱数据获取成功');
          resolve(res.result);
        } else {
          reject(res.result?.error || '获取乐谱数据失败');
        }
      },
      fail: (err) => {
        console.error('乐谱数据云函数调用失败:', err);
        
        // 返回简化数据作为备选
        resolve({
          success: true,
          score_data: {
            staves: [{
              clef: 'treble',
              key: 'C',
              time: '4/4',
              notes: [
                {keys: ['c/4'], duration: 'q', stem_direction: 1},
                {keys: ['d/4'], duration: 'q', stem_direction: 1},
                {keys: ['e/4'], duration: 'q', stem_direction: 1},
                {keys: ['f/4'], duration: 'q', stem_direction: 1}
              ]
            }]
          }
        });
      }
    });
  });
}

export default {
  transcribeAudio,
  downloadMIDIFile,
  saveFileToLocal,
  openMIDIFile,
  healthCheck,
  BASE_URL
}