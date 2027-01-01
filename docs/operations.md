# ReferDesk 部署与操作手册

知华科技 · 上海如静知华信息科技有限公司 · v1.0.0

## 1　安装与首次登录

单店单实例，需 Node 24.19 或更高版本、Docker 和 Compose v2。首次构建需访问 Docker 镜像仓库、npm 和 Maven Central。在 Git 仓库根目录运行。核对下载包时先在 ZIP 所在目录执行 `shasum -a 256 -c SHA256SUMS`。

```sh
npm ci --ignore-scripts
npm run verify
node scripts/init-env.js
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
docker compose ps
curl -fsS http://127.0.0.1:4355/api/health
```

初始化脚本以独占方式创建 .env，默认端口 4355。需要改端口时在初始化前设置 WEB_PORT。MySQL 8.4 使用独立卷，仅 NGINX 绑定回环端口，Java 21 后端由 Flyway 建表。生产构建会提示 /wind.css 在运行时解析，主题和两套字体由 NGINX 在同源提供。

在 /admin.html 使用 admin 和 .env 中的 ADMIN_PASSWORD。首次登录后在员工账号中修改管理员密码，重新登录。仅首次空库读取初始管理密码，修改环境变量不会重置现有账号。不要提交环境文件、数据库副本或截图中的真实凭证。PHONE_KEY 用于手机号索引，须单独加密保管，丢失后原账号不能按手机号登录。

跨设备使用须将同一域名的整站通过 HTTPS 反向代理到本地端口并设置 COOKIE_SECURE=true，执行 docker compose up -d。保持 /api/、/admin.html、/ 和静态文件同源，代理不得缓存接口、记录查询串或放开跨域。网关限流按直连 IP 计数，反代场景需在可信边缘按真实来源限流。服务重启或会话超过 8 小时需重新登录。顾客和员工使用不同浏览器环境，切换身份会清除原身份。

## 2　配置与办理

1. 管理员在部门管理和角色权限中分配职责，员工账号绑定部门和角色。核验员查看登记、核对到店码。礼品专员还可发放和核销。活动主管可建活动、暂停恢复和看转化。审计员仅查日志。仅管理员可撤销登记和维护目录。隐藏菜单只调整导航，撤权须修改角色或停用账号。
2. 活动管理填写达标条件、非现金礼品、总名额和每位邀请人上限，限额为 1 至 100000 份。北京时间开始时生效，到结束时刻立即停止，含领奖码。发布后规则固定，变更请暂停原活动并另建。暂停阻止生成、登记、核验、发放和核销，计时继续。
3. 顾客在首页注册，输入 11 位大陆手机号及至少 10 字符、至多 72 字节的密码，勾选授权。系统以手机号带密钥摘要识别账号，仅另存尾四位。无短信验证、找回密码或实名核验，不能识别同一人持有多个号码。正式业务前应接入手机号所有权核验和合规告知。学习测试使用虚构号码。
4. 在活动中生成专属链接，复制或出示二维码。链接地址由当前站点生成，回环地址只适合同机测试。受邀人登录后主动确认登记。一个账号每活动只能选择一种身份，先成功登记的关系固定，不能自邀、换绑或继续向下邀请。邀请人只看到本人相关的记录和礼品状态。应用不会代发消息。
5. 受邀人到店后出示 R 开头的登记号和到店码。员工按登记号找记录，查看活动条件，线下核对消费后输入到店码、小票号。小票号仅可使用 3 至 40 位字母、数字、横线或下划线，同活动不可复用。不要填写姓名、手机号等个人信息。
6. 礼品专员对待发放记录发礼，成功后占用名额。邀请人刷新参与记录，向门店出示对应登记号和 10 位领奖码。店员核对后确认核销，核销成功再交付实物。无现金返利、支付、自动发货或库存联动。名额按发放成功顺序分配，核验不预留。
7. 管理员在详情中撤销有效期内未核销的登记并填写原因，释放已占名额，凭证作废，保留原归属和已用小票号。已核销、已过期及已撤销不能再次操作。A 为活动，R 为登记，C 为顾客编号。审计日志可按编号、员工或动作筛选。

## 3　对账与异常

转化统计按活动累计。邀请人数为已生成链接的账号数量，登记含已撤销和已过期。达标与发放分别按有相应办理时间且未撤销的记录计数，含后来过期的记录。核销为实际核销笔数，撤销单独统计。达标率等于有效达标笔数除以全部登记，分母为零显示横线。剩余名额等于总额减未撤销发放数，结束后不能再用。没有采集点击量。

遇到密码错误或会话过期请重新登录。遇到 403 请核对角色，429 请稍后再试。状态变化或凭证冲突时按 R 编号核对原记录和审计，不要重复交付。接口超时后先刷新记录。检查服务可用性可运行 docker compose ps 和 docker compose logs --tail 80 backend，只分享脱敏日志。计划停机用 docker compose stop，恢复用 docker compose start。不要删除生产卷。

## 4　备份与恢复

先暂停写入，执行 `node scripts/database.js backup`。脚本在 backups 下生成一致性 SQL 和同名 .sha256，复制两者到受控存储。备份包含密码摘要、关系、凭证和日志，按敏感数据保护，另行保管原 PHONE_KEY。定期演练。升级前保留原镜像、配置和同版本备份。

新建独立恢复项目，以下命令在单独的终端中执行。将 .env.restore 的 PHONE_KEY 安全替换为原值，数据库密码仍用新值。将示例文件名换成备份脚本输出的路径。

```sh
WEB_PORT=18685 node scripts/init-env.js .env.restore
# 先恢复原 PHONE_KEY
export COMPOSE_PROJECT_NAME=refer25restore
export COMPOSE_ENV_FILES=.env.restore
docker compose up -d --wait mysql
node scripts/database.js restore-new backups/referdesk-时间戳.sql
docker compose up -d --build --wait --wait-timeout 180
docker compose ps
```

仅空库可恢复。校验失败或部分写入后保留现场，使用新空库排查。用原管理员口令和已知顾客账号分别登录，核对记录、凭证状态、名额及审计后再切换反向代理。回退时停止写入并切回保留的旧服务，核对切换后新增数据再开放。不要让两库同时接单。

## 5　测试和源码

后端规则在 backend/src/main/java/cn/zhuatech/referdesk，迁移在 backend/src/main/resources/db/migration。前端 Guest.vue 为顾客入口，Console.vue 与 Referral.vue 为门店工作台。源码包含管理目录、操作审计、数据库工具及浏览器测试。CI 使用全新环境，不能指向营业库。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run verify
WEB_PORT=18585 node scripts/init-env.js .env.qa
docker compose -p refer25qa --env-file .env.qa up -d --build --wait --wait-timeout 180
CHANNEL=chromium REFER_TEST_ENV=.env.qa npm test
docker compose -p refer25qa --env-file .env.qa stop
```

测试会写入模拟员工、顾客、活动和登记。每次使用空库，截图写入 review/screens。发行版图片为独立测试环境的虚拟样例，分享码仅指向本机。源码使用范围与授权见 [LICENSE](../LICENSE)。商业授权微信 zhuatech、zhuatech2，邮箱 han@zhuatech.cn。
