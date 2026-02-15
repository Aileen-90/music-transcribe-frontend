// miniprogram/utils/api.js
/**
 * API工具函数
 */

// 开发环境配置
const config = {
  // 开发环境（本地测试）
  dev: {
    baseUrl: 'https://music-transcribe-api-production.up.railway.app',
    debug: true
  },
  // 生产环境（Railway部署）
  prod: {
    baseUrl: 'https://music-transcribe-api-production.up.railway.app', // 替换为你的Railway地址
    debug: false
  }
}

// 选择环境
const env = 'prod' // 开发时用 'dev'，上线用 'prod'
const BASE_URL = config[env].baseUrl

/**
 * 上传文件并转录
 * @param {string} filePath - 临时文件路径
 * @param {string} fileName - 原始文件名
 * @param {function} onProgress - 进度回调
 */
export function transcribeAudio(filePath, fileName, onProgress = null) {
  return new Promise((resolve, reject) => {
    console.log('上传文件:', fileName, '路径:', filePath);

    // 显示进度
    if (onProgress) onProgress(10, '正在上传文件...')

    wx.uploadFile({
      url: `${BASE_URL}/api/transcribe`,
      filePath: filePath,
      name: 'audio',
      formData: {
        'original_name': fileName
      },
      success(res) {
        try {
          const data = JSON.parse(res.data)
          console.log('API响应:', data)

          if (data.success) {
            if (onProgress) onProgress(100, '转录完成！')
            resolve(data)
          } else {
            reject(data.error || '转录失败')
          }
        } catch (e) {
          console.error('解析响应失败:', e)
          reject('服务器响应格式错误')
        }
      },
      fail(err) {
        console.error('上传失败:', err)
        reject('网络请求失败，请检查网络连接')
      }
    })

    // 模拟进度更新（实际开发中可以移除）
    if (onProgress && env === 'dev') {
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

    const downloadUrl = `${BASE_URL}/api/download/${encodeURIComponent(filename)}`

    wx.showLoading({
      title: '正在下载...',
      mask: true
    })

    wx.downloadFile({
      url: downloadUrl,
      success(res) {
        wx.hideLoading()

        if (res.statusCode === 200) {
          console.log('下载成功，临时路径:', res.tempFilePath)
          resolve(res.tempFilePath)
        } else {
          reject('下载失败，服务器错误')
        }
      },
      fail(err) {
        wx.hideLoading()
        console.error('下载失败:', err)
        reject('下载失败，请检查网络')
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
    
    wx.request({
      url: `${BASE_URL}/api/score-data/${encodeURIComponent(filename)}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          if (res.data.success) {
            console.log('乐谱数据获取成功');
            resolve(res.data);
          } else {
            reject(res.data.error || '获取乐谱数据失败');
          }
        } else {
          reject(`服务器错误: ${res.statusCode}`);
        }
      },
      fail: (err) => {
        console.error('获取乐谱数据失败:', err);
        reject('网络请求失败，请检查连接');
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