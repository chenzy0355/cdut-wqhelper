# cdut-wqhelper

成都理工大学问渠学堂浏览器扩展，提供课件 PPT 导出、课堂笔记提取、课程列表快速入口等功能。

## 功能

- **课件 PPT 导出**：自动分页拉取全部原图（支持 100+ 页），支持保守感知去重（dHash + MAD）、画质档位（原画 / 均衡 / 轻量 720P）与下载中途随时中止
- **视频直链提取**：支持单节与批量提取已签名 MP4 / M3U8 直链，支持一键复制、直接下载、刷新签名、流优先级切换（教师主画面 / 1080P 合成画面），可导出 TXT / `aria2` / `.m3u` 播放列表；直播流附带 FFmpeg 命令
- **课堂笔记提取**：纯 API 极速直取智能摘要、段落总结、重点回顾、知识导图、语音识别与热词云（保留页面兜底），支持导出 Markdown 与 `.srt` 字幕
- **课程列表**：一次性加载全部课程，支持搜索过滤与**星标置顶**（本地持久化）
- **批量下载**：内置瑞数 WAF 低并发安全请求队列与自动退避重试，多课节稳定导出

## 目录结构（零构建模块化）

- `background.js` / `bridge.js`：Service Worker 与 MAIN↔ISOLATED 下载消息桥
- `utils.js`：统一 WAF 请求队列、MD5、下载与文件名工具
- `ppt.js`：分页拉取、dHash 去重、画质压缩、PDF 合成与中止控制
- `video.js`：播放鉴权签名、多路流去重、TXT / aria2 / M3U / FFmpeg 生成
- `notes.js`：纯 API 笔记、Markdown / SRT 格式化与 iframe 兜底
- `popup.js`：弹窗 UI 与交互编排
- `my-courses.js`：课程列表搜索与星标置顶
- `scripts/e2e_check.py`：脱敏 Playwright 回归测试脚本（凭据经环境变量传入）
<img width="600" alt="功能截图1" src="https://github.com/user-attachments/assets/fdde31bf-be5b-497d-a0f6-814861e34c77" />
<img width="600" alt="功能截图2" src="https://github.com/user-attachments/assets/91f1d938-b53a-46c2-89d6-c94216751072" />

## 安装

安卓端https://github.com/chenzy0355/cdut-wqhelper/releases/tag/v3.0.0 请安装恐龙Next_v1.2.15_release.apk，桌面端使用浏览器扩展，方法如下：
1. 下载本仓库代码
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角「开发者模式」
4. 点击「加载已解压的扩展程序」，选择本项目文件夹
   <img width="600" alt="功能截图3" src="https://github.com/user-attachments/assets/313a7f87-4379-44ff-8eff-bb6a211e3c26" />


## 使用

1. 打开 [问渠学堂](https://education.wqxt.cdut.edu.cn/?tenant_code=21) 并登录
2. 点击浏览器工具栏中的扩展图标
3. 按需选择「课程列表」「批量下载」「单节下载」等功能

首次使用会弹出使用须知，点击「同意并继续」即可。

## 免责声明

本工具仅供个人学习使用。所有课件、音视频内容的著作权归原作者及成都理工大学所有。

使用本扩展即表示您同意：

- 下载内容仅限个人学习，不得公开发布、传播或用于商业用途
- 不得对平台进行非正常访问
- 本工具不收集、不存储、不上传任何个人信息

详细条款见扩展内的「使用须知」。

## 反馈

- 反馈群：[点击加入](https://qun.qq.com/universal-share/share?ac=1&authKey=uimlA%2BL1FwMtbHqRkhzDY5F4E2m1M89Ymqd7fyk7%2FjMyXujBhPy3EdSnPeaFIBp%2B&busi_data=eyJncm91cENvZGUiOiIxMDgzNDI1NzYxIiwidG9rZW4iOiJHS24wU0NEYzlrK2hhcllqam1GQlBERU1jZG80REJSUU5zRzhyYkZ6NDNRdnFDZHp6YUIvcFR2dnB3QmZHcmwwIiwidWluIjoiMjM4ODkzMDM4NyJ9&data=QfHaf1AOP4ZCfT-KNwXZcFSrda2rbYJU9WaRHRUt2bqnRvWUmo2LALuf5JrsYb3J5WAz-tBYyjCrFBE8ptAPHA&svctype=4&tempid=h5_group_info)
- 问题反馈：chenzy0355@gmail.com

## License

[MIT](LICENSE)
