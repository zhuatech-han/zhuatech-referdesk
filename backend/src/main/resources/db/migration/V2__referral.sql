-- 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
CREATE TABLE customer (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 phone_key CHAR(64) NOT NULL UNIQUE, tail CHAR(4) NOT NULL, pwd VARCHAR(80) NOT NULL
);
CREATE TABLE campaign (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, title VARCHAR(60) NOT NULL UNIQUE,
 gift VARCHAR(60) NOT NULL, rule_text VARCHAR(120) NOT NULL,
 starts BIGINT NOT NULL, ends BIGINT NOT NULL, quota INT NOT NULL, personal INT NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE,
 CHECK(ends>starts AND personal BETWEEN 1 AND quota)
);
-- 同一活动中的身份唯一，登记与生成邀请共用主键
CREATE TABLE participant (
 campaign_id BIGINT NOT NULL, customer_id BIGINT NOT NULL,
 token CHAR(32) UNIQUE, PRIMARY KEY(campaign_id,customer_id),
 FOREIGN KEY (campaign_id) REFERENCES campaign(id), FOREIGN KEY(customer_id) REFERENCES customer(id)
);
CREATE TABLE referral (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, campaign_id BIGINT NOT NULL,
 inviter BIGINT NOT NULL, recipient BIGINT NOT NULL, created BIGINT NOT NULL,
 phase VARCHAR(12) NOT NULL, visit_code CHAR(10) NOT NULL, gift_code CHAR(10),
 verified BIGINT, issued BIGINT, redeemed BIGINT, revoked BIGINT,
 reason VARCHAR(96), proof VARCHAR(40),
 UNIQUE(campaign_id,recipient), UNIQUE(campaign_id,proof),
 CHECK(inviter<>recipient), INDEX(campaign_id,inviter,phase),
 FOREIGN KEY(campaign_id,inviter) REFERENCES participant(campaign_id,customer_id),
 FOREIGN KEY(campaign_id,recipient) REFERENCES participant(campaign_id,customer_id)
);
