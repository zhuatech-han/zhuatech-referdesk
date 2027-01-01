[中文](README.md) | [English](README.en.md)

# ReferDesk · Single-store referral rewards

[ZhiHua Technology (Shanghai Rujing Zhihua Information Technology Co., Ltd.)](https://www.zhuatech.cn/) · v1.0.0 · Vue 3 · Spring Boot · MySQL 8.4

Customers share a personal QR code or link. A friend signs up voluntarily. Staff verify an in-store receipt and issue a non-cash gift to the inviter. The inviter presents a separate code at pickup.

For licensing and customization contact [han@zhuatech.cn](mailto:han@zhuatech.cn) or [jack@zhuatech.cn](mailto:jack@zhuatech.cn). WhatsApp [+86 17521234993](https://wa.me/8617521234993). WeChat zhuatech / zhuatech2.

[Operations guide (Chinese)](docs/operations.md) · [Non-commercial license](LICENSE)

![Referrals](docs/images/list-1440.png)

## Customer journey

Only one role and one attribution per account per campaign. No downstream referrals, payouts or outbound messaging. Both registration and redemption require an active campaign. All images use test data and loopback links.

<img src="docs/images/guest-login.png" width="228" alt="Sign in"> <img src="docs/images/activities-390.png" width="228" alt="Campaigns"> <img src="docs/images/share.png" width="228" alt="Personal QR">

<img src="docs/images/landing.png" width="228" alt="Invitation"> <img src="docs/images/accept.png" width="228" alt="Acceptance"> <img src="docs/images/pass.png" width="228" alt="Visit code">

<img src="docs/images/gift.png" width="228" alt="Reward code"> <img src="docs/images/used.png" width="228" alt="Redeemed"> <img src="docs/images/stats-phone.png" width="228" alt="Mobile conversion">

## Store operations

Campaigns have Beijing-time windows, a qualifying condition, gift and two limits. Issuance locks the campaign and checks both remaining allowances. An administrator may revoke an unredeemed entry before expiry. Revocation releases the allocation and preserves the attribution. The qualification rate excludes revoked successes from the numerator and counts all registrations in the denominator.

![Campaign setup](docs/images/campaigns.png)

![Create campaign](docs/images/create.png)

![Referral details](docs/images/detail-1440.png)

![Verification](docs/images/verify-1440.png)

![Issue gift](docs/images/issue.png)

![Redeem](docs/images/redeem.png)

![Timeline](docs/images/completed.png)

![Conversions](docs/images/stats.png)

<img src="docs/images/list-390.png" width="228" alt="Mobile list"> <img src="docs/images/detail-390.png" width="228" alt="Mobile details"> <img src="docs/images/verify-360.png" width="228" alt="In-store verification">

[Compact desktop](docs/images/list-1366.png) · [Staff](docs/images/accounts.png) · [Roles](docs/images/roles.png) · [Audit](docs/images/audit.png) · [Admin sign-in](docs/images/login.png) · [Mobile setup](docs/images/create-phone.png) · [Retry](docs/images/retry.png) · [Small phone](docs/images/activities-320.png) · [Search](docs/images/filter.png)

## Installation

Use Node 24.19+, Docker and Compose v2 from the repository root.

```sh
npm ci --ignore-scripts
npm run verify
node scripts/init-env.js
docker compose up -d --build --wait --wait-timeout 180
```

Open [customer pages](http://127.0.0.1:4355/) or [admin](http://127.0.0.1:4355/admin.html). Use admin and ADMIN_PASSWORD from the new private .env. Keep PHONE_KEY with your recovery materials. For other devices set up same-origin HTTPS and COOKIE_SECURE=true. Account identity uses a keyed phone index and password. There is no SMS ownership check, identity proofing or password recovery. Verify identity separately before live use. Browser tests use simulated viewports. See the guide for isolated testing and backup.

The [public demo](https://www.sekahui.com/wap/tiyan_fuwu1_2.php) informed the single-level flow. ZhiHua developed the application independently.

## Support and terms

Include versions, steps and sanitized screenshots in [issues](https://github.com/zhuatech-han/zhuatech-referdesk/issues). Include regression tests with contributions. Report security concerns privately to [han@zhuatech.cn](mailto:han@zhuatech.cn).

The source is available for personal study, technical research and non-commercial exchange. Commercial use, enterprise deployment and custom development require prior written authorization. Provided as is without warranty under the [ZhuaTech Non-Commercial Source License](LICENSE). [Third-party terms](vendor/README.md) remain in effect. Design process adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| WeChat zhuatech | WeChat zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="WeChat zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="WeChat zhuatech2"> |
