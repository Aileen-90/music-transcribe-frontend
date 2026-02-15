// app.js
import { init } from '@cloudbase/wx-cloud-client-sdk';
import updateManager from './common/updateManager';

// 初始化云开发
wx.cloud.init({
  env: 'cloud1-9g515x5r298e16d6', // 替换为您的云开发环境ID
});

const client = init(wx.cloud);
const models = client.models;
// 将数据模型设置为全局变量
globalThis.dataModel = models;

App({
  onLaunch: async function () {
    console.log('🎵 音乐转录小程序启动');

    // 检查网络
    this.checkNetwork();

    // 检查API健康
    this.checkAPIHealth();
  },

  onShow: function () {
    // 管理小程序的更新。主要功能包括：检查更新，下载新版本，提示用户更新
    updateManager();
  },

  checkNetwork() {
    wx.getNetworkType({
      success: res => {
        console.log('网络类型:', res.networkType);
      }
    });
  },

  async checkAPIHealth() {
    try {
      const { healthCheck } = require('./utils/api.js');
      const result = await healthCheck();
      console.log('API健康检查:', result);
    } catch (error) {
      console.warn('API服务器可能未启动:', error);
    }
  },

  globalData: {
    userInfo: null
  }
});