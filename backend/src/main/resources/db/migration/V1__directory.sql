-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2
CREATE TABLE m_org (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(48) NOT NULL UNIQUE
);
CREATE TABLE m_role (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(48) NOT NULL UNIQUE, grants_csv VARCHAR(255) NOT NULL
);
CREATE TABLE m_account (
  login VARCHAR(40) PRIMARY KEY, display_name VARCHAR(48) NOT NULL,
  org_id BIGINT NOT NULL, role_id BIGINT NOT NULL, 
  pwd VARCHAR(80) NOT NULL, enabled BOOLEAN NOT NULL, generation INT NOT NULL DEFAULT 1,
  FOREIGN KEY(org_id) REFERENCES m_org(id), FOREIGN KEY(role_id) REFERENCES m_role(id)
);
CREATE TABLE m_menu (
  code VARCHAR(24) PRIMARY KEY, title VARCHAR(32) NOT NULL, ordinal INT NOT NULL, visible BOOLEAN NOT NULL
);
INSERT INTO m_org(title) VALUES ('门店');
INSERT INTO m_role(title,grants_csv) VALUES
('系统管理员','relations,campaigns,issue,redeem,stats,audit,accounts,roles,orgs,menus'),
('核验员','relations'),('活动主管','campaigns,stats'),('礼品专员','relations,issue,redeem'),('审计员','audit');
INSERT INTO m_menu VALUES ('relations','邀请记录',10,true),('campaigns','活动管理',15,true),('stats','转化统计',20,true),('accounts','员工账号',30,true),('roles','角色权限',40,true),
('orgs','部门管理',50,true),('menus','菜单管理',60,true),('audit','审计日志',70,true);
CREATE TABLE m_audit(
 id BIGINT AUTO_INCREMENT PRIMARY KEY, event_ms BIGINT NOT NULL, actor VARCHAR(40) NOT NULL,
 action_name VARCHAR(40) NOT NULL, subject VARCHAR(96) NOT NULL, result VARCHAR(100) NOT NULL
);
