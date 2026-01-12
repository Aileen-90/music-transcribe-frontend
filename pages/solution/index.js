// pages/modules/modules.js
Page({
  data: {
    modules: [
      {
        id: 'education',
        icon: '🎓',
        title: '萌芽教育-听评课堂理',
        descs: ['校外教师正', '课内导师听课', '跟系统'],
        tag: '教育',
        height: 'tall'
      },
      {
        id: 'medical', 
        icon: '🏥',
        title: '骨敏信息-公文管理',
        descs: ['手机办公实现医院公文审批就业'],
        tag: '医疗',
        height: 'tall'
      }
      // 可以继续添加其他模块数据
    ]
  },

  onLoad() {
    console.log('模块页面加载');
  },

  // 模块点击事件
  onModuleTap(e) {
    const moduleId = e.currentTarget.dataset.id;
    console.log('点击模块:', moduleId);
    
    // 这里可以添加跳转逻辑
    wx.showToast({
      title: `进入${moduleId}模块`,
      icon: 'none'
    });
  },

  // 模拟数据加载
  onShow() {
    // 可以在这里加载真实数据
  }
})