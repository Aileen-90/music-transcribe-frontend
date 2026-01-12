// pages/portal/portal.js
Page({
  data: {
    // 页面数据
  },

  onLoad() {
    console.log('门户页面加载');
  },

  onShow() {
    // 页面显示时的逻辑
  },

  // 底部导航切换
  onTabTap(e) {
    const index = e.currentTarget.dataset.index;
    console.log('切换到标签:', index);
    // 这里可以添加页面跳转逻辑
  }
})