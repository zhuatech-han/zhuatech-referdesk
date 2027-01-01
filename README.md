[中文](README.md) | [English](README.en.md)

# ReferDesk · 知华邀请有礼系统

[知华科技（上海如静知华信息科技有限公司）](https://www.zhuatech.cn/) · v1.0.0 · Vue 3 · Spring Boot · MySQL 8.4

顾客生成专属邀请链接或二维码，好友自主登记。门店凭到店码和小票核验达标，为邀请人发放实物礼，交付时核销领奖码。

**商业授权或深度定制开发请联系知华科技**　微信 zhuatech、zhuatech2 · [微信二维码](#授权与联系) · [han@zhuatech.cn](mailto:han@zhuatech.cn)

[部署与操作手册](docs/operations.md) · [非商业许可](LICENSE)

![邀请记录](docs/images/list-1440.png)

## 顾客参与

每个账号在同一活动内只有一种身份，首次登记锁定归属。单层邀请，无现金返利，系统不代发消息。图片为模拟数据，邀请二维码指向本地测试环境。

<img src="docs/images/guest-login.png" width="228" alt="顾客登录"> <img src="docs/images/activities-390.png" width="228" alt="活动选择"> <img src="docs/images/share.png" width="228" alt="邀请链接与二维码">

<img src="docs/images/landing.png" width="228" alt="受邀入口"> <img src="docs/images/accept.png" width="228" alt="确认归属"> <img src="docs/images/pass.png" width="228" alt="到店码">

<img src="docs/images/gift.png" width="228" alt="领奖码"> <img src="docs/images/used.png" width="228" alt="已核销"> <img src="docs/images/stats-phone.png" width="228" alt="手机统计">

## 门店办理

配置活动时间、条件、礼品与限额。发放时锁定活动并检查总量和个人上限。有效期内管理员可撤销未核销登记，释放名额并保留原归属。达标率按未撤销达标数除以全部登记计算。

![活动管理](docs/images/campaigns.png)

![新建活动](docs/images/create.png)

![登记详情](docs/images/detail-1440.png)

![门店核验](docs/images/verify-1440.png)

![发放礼品](docs/images/issue.png)

![核销](docs/images/redeem.png)

![办理记录](docs/images/completed.png)

![转化统计](docs/images/stats.png)

<img src="docs/images/list-390.png" width="228" alt="手机记录"> <img src="docs/images/detail-390.png" width="228" alt="手机详情"> <img src="docs/images/verify-360.png" width="228" alt="到店核验">

[桌面列表](docs/images/list-1366.png) · [员工账号](docs/images/accounts.png) · [角色管理](docs/images/roles.png) · [操作审计](docs/images/audit.png) · [后台登录](docs/images/login.png) · [手机配置](docs/images/create-phone.png) · [异常重试](docs/images/retry.png) · [窄屏](docs/images/activities-320.png) · [查询](docs/images/filter.png)

## 安装启动

使用 Node 24.19 及以上版本、Docker 和 Compose v2，在仓库根目录执行。

```sh
npm ci --ignore-scripts
npm run verify
node scripts/init-env.js
docker compose up -d --build --wait --wait-timeout 180
```

[顾客入口](http://127.0.0.1:4355/) · [门店管理](http://127.0.0.1:4355/admin.html)。初始账号 admin，口令见私有 .env 的 ADMIN_PASSWORD。单独保管 PHONE_KEY。跨设备使用须配置同源 HTTPS 和 COOKIE_SECURE=true。手机号以带密钥索引和尾四位保存，无短信验证、实名核验和密码找回。真实业务需另行核验身份。测试采用浏览器模拟视口，独立测试与备份步骤见手册。

仅参考[公开体验页](https://www.sekahui.com/wap/tiyan_fuwu1_2.php)的介绍邀请流程，应用由知华科技自主实现。

## 授权与联系

[问题反馈](https://github.com/zhuatech-han/zhuatech-referdesk/issues)请附版本、复现步骤和脱敏截图。贡献代码请附回归测试。安全问题请私下联系 [han@zhuatech.cn](mailto:han@zhuatech.cn)。

源码公开、非商业使用。软件按现状提供，使用条件及免责声明见 [LICENSE](LICENSE)，第三方版权与许可见 [Wind 资源说明](vendor/README.md)。界面设计流程参考 [unslop](https://github.com/heydamir/unslop)，Damir Sokolovsky（@heydamir），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

本系统由知华科技（上海如静知华信息科技有限公司）提供公开源码学习版本，主要用于个人学习、技术研究与非商业交流。未经书面授权不得商用。企业信息化建设、中小企业数字化转型、中小企业 AI 转型、私有化部署、软件外包、软件项目外包、软件实施、FDE 外包、OPC 技术支持及深度定制开发，请访问知华科技官网 <https://www.zhuatech.cn/>，或添加微信 zhuatech、zhuatech2 咨询。

**商业授权或深度定制开发请联系知华科技**

| 微信 zhuatech | 微信 zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="微信 zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="微信 zhuatech2"> |
