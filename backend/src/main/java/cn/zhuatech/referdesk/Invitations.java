// 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
package cn.zhuatech.referdesk;

import static cn.zhuatech.referdesk.Accounts.*;

import jakarta.servlet.http.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Access(String phone, String password, boolean register, boolean consent) {}

record Campaign(
    String title,
    String gift,
    String rule,
    Long starts,
    Long ends,
    Integer quota,
    Integer personal) {}

record Action(long id, String op, String code, String note) {}

record Invitation(String token) {}

@RestController
@RequestMapping("/api")
class Invitations {
  final JdbcTemplate db;
  final Accounts accounts;
  final BCryptPasswordEncoder encoder;
  final SecretKeySpec key;
  final SecureRandom random = new SecureRandom();

  Invitations(
      JdbcTemplate db,
      Accounts accounts,
      BCryptPasswordEncoder encoder,
      @Value("${PHONE_KEY}") String secret) {
    this.db = db;
    this.accounts = accounts;
    this.encoder = encoder;
    if (secret.length() < 32) throw new IllegalArgumentException("请初始化手机号索引密钥");
    key = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
  }

  static void guard(boolean yes, String message) {
    if (!yes) throw new ResponseStatusException(HttpStatus.CONFLICT, message);
  }

  static void valid(Campaign c) {
    text(c.title(), 60);
    text(c.rule(), 120);
    text(c.gift(), 60);
    check(
        c.starts() != null
            && c.ends() != null
            && c.starts() > 0
            && c.ends() > c.starts()
            && c.ends() < 4102444800000L);
    check(
        c.personal() != null
            && c.quota() != null
            && c.personal() >= 1
            && c.personal() <= c.quota()
            && c.quota() <= 100000);
  }

  static String phone(String input) {
    check(input != null && input.strip().matches("1[3-9][0-9]{9}"));
    return input.strip();
  }

  String token(int len) {
    byte[] b = new byte[len];
    random.nextBytes(b);
    return HexFormat.of().withUpperCase().formatHex(b);
  }

  static long customer(HttpSession s) {
    if (s.getAttribute("cid") instanceof Long id) return id;
    throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录顾客账号");
  }

  long number(String sql, Object... args) {
    return db.queryForObject(sql, Long.class, args);
  }

  Map<String, Object> row(String sql, Object... args) {
    var list = db.queryForList(sql, args);
    guard(!list.isEmpty(), "记录不存在或邀请已失效");
    return list.getFirst();
  }

  @PostMapping("/customer")
  @Transactional
  Map<String, ?> access(HttpServletRequest req, @RequestBody Access a)
      throws GeneralSecurityException {
    String p = phone(a.phone());
    check(
        a.password() != null
            && a.password().strip().length() >= 10
            && a.password().getBytes(StandardCharsets.UTF_8).length <= 72);
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(key);
    String index = HexFormat.of().formatHex(mac.doFinal(p.getBytes(StandardCharsets.UTF_8)));
    var users = db.queryForList("select id,pwd from customer where phone_key=?", index);
    if (a.register()) {
      check(a.consent());
      String hash = encoder.encode(a.password());
      guard(users.isEmpty(), "无法注册，请核对账号或登录");
      db.update(
          "insert into customer(phone_key,tail,pwd) values(?,?,?)", index, p.substring(7), hash);
    } else if (!encoder.matches(
            a.password(), users.isEmpty() ? accounts.dummy : (String) users.getFirst().get("pwd"))
        || users.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "账号或密码错误");
    }
    long id = number("select id from customer where phone_key=?", index);
    HttpSession s = req.getSession();
    req.changeSessionId();
    s.removeAttribute("login");
    s.setAttribute("cid", id);
    accounts.audit("C" + id, a.register() ? "register" : "login", "-", "成功");
    return Map.of("ok", true);
  }

  static final String INFO =
      "c.id,c.title,c.gift,c.rule_text,c.starts,c.ends,c.quota,c.personal,c.enabled";
  static final String STATE =
      "case when c.ends<=? then '已结束' when not c.enabled then '已暂停' when c.starts>? then '未开始' else '进行中' end";
  static final String PHASE =
      "case when r.phase in ('待核验','待发放','待核销') and c.ends<=? then '已过期' else r.phase end";

  @GetMapping("/center")
  Map<String, Object> center(HttpSession s, @RequestParam(defaultValue = "") String token) {
    var out = new HashMap<String, Object>();
    long now = System.currentTimeMillis();
    if (!token.isEmpty()) {
      check(token.matches("[A-F0-9]{32}"));
      out.put(
          "invite",
          row(
              "select "
                  + INFO
                  + ","
                  + STATE
                  + " as state from participant p join campaign c on p.campaign_id=c.id where token=?",
              now,
              now,
              token));
    }
    if (s.getAttribute("cid") instanceof Long id) {
      out.put("tail", row("select tail from customer where id=?", id).get("tail"));
      out.put(
          "activities",
          db.queryForList(
              "select "
                  + INFO
                  + ","
                  + STATE
                  + " as state,p.token,p.customer_id is not null as joined from campaign c left join participant p on c.id=p.campaign_id and p.customer_id=? where (c.enabled and c.ends>? and c.starts<=?) or p.customer_id is not null order by c.id desc",
              now,
              now,
              id,
              now,
              now));
      out.put(
          "records",
          db.queryForList(
              "select r.id,r.campaign_id,c.title,c.gift,c.ends,r.created,"
                  + PHASE
                  + " as state, r.inviter=? as mine,case when c.ends>? and c.enabled then case when r.inviter=? and phase='待核销' then r.gift_code when recipient=? and phase='待核验' then r.visit_code end end as voucher from referral r join campaign c on r.campaign_id=c.id where r.inviter=? or recipient=? order by r.id desc",
              now,
              id,
              now,
              id,
              id,
              id,
              id));
    }
    return out;
  }

  @PostMapping("/campaign")
  @Transactional
  Map<String, ?> create(HttpSession s, @RequestBody Campaign c) {
    Actor a = accounts.require(s, "campaigns");
    valid(c);
    guard(c.ends() > System.currentTimeMillis(), "结束时间须晚于当前时间");
    db.update(
        "insert into campaign(title,gift,rule_text,starts,ends,quota,personal) values(?,?,?,?,?,?,?)",
        c.title().strip(),
        c.gift().strip(),
        c.rule().strip(),
        c.starts(),
        c.ends(),
        c.quota(),
        c.personal());
    long id = number("select last_insert_id()");
    accounts.audit(a.login(), "create", "A" + id, "成功");
    return Map.of("id", id);
  }

  // 同活动按固定顺序取锁。归属、发放计数和状态迁移均在持锁事务中执行。
  Map<String, Object> lock(long id, boolean active) {
    var c = row("select * from campaign where id=? for update", id);
    if (active) {
      long now = System.currentTimeMillis();
      guard(
          Boolean.TRUE.equals(c.get("enabled")) || "1".equals(String.valueOf(c.get("enabled"))),
          "活动已暂停");
      guard((long) c.get("starts") <= now && now < (long) c.get("ends"), "不在活动有效期内");
    }
    return c;
  }

  @PostMapping("/link/{id}")
  @Transactional
  Map<String, ?> link(HttpSession s, @PathVariable long id) {
    long uid = customer(s);
    lock(id, true);
    var p =
        db.queryForList(
            "select token from participant where campaign_id=? and customer_id=?", id, uid);
    if (!p.isEmpty()) {
      guard(p.getFirst().get("token") != null, "已受邀登记，不能继续邀请");
      return Map.of("token", p.getFirst().get("token"));
    }
    String token = token(16);
    db.update("insert into participant values(?,?,?)", id, uid, token);
    accounts.audit("C" + uid, "link", "A" + id, "成功");
    return Map.of("token", token);
  }

  @PostMapping("/join")
  @Transactional
  Map<String, ?> join(HttpSession s, @RequestBody Invitation input) {
    long uid = customer(s);
    check(input.token() != null && input.token().matches("[A-F0-9]{32}"));
    var p = row("select campaign_id,customer_id from participant where token=?", input.token());
    long id = (long) p.get("campaign_id"), owner = (long) p.get("customer_id");
    lock(id, true);
    guard(uid != owner, "不能接受自己的邀请");
    guard(
        number("select count(*) from participant where campaign_id=? and customer_id=?", id, uid)
            == 0,
        "本活动已参与，无法重复登记");
    db.update("insert into participant values(?,?,null)", id, uid);
    db.update(
        "insert into referral(campaign_id,inviter,recipient,created,phase,visit_code) values(?,?,?,?,'待核验',?)",
        id,
        owner,
        uid,
        System.currentTimeMillis(),
        token(5));
    long record = number("select last_insert_id()");
    accounts.audit("C" + uid, "join", "R" + record, "成功");
    return Map.of("id", record);
  }

  static String next(String phase, String op) {
    String target =
        switch (op) {
          case "verify" -> phase.equals("待核验") ? "待发放" : null;
          case "issue" -> phase.equals("待发放") ? "待核销" : null;
          case "redeem" -> phase.equals("待核销") ? "已核销" : null;
          case "revoke" -> Set.of("待核验", "待发放", "待核销").contains(phase) ? "已撤销" : null;
          default -> null;
        };
    guard(target != null, "状态已变化，请刷新记录");
    return target;
  }

  @PostMapping("/action")
  @Transactional
  Map<String, ?> action(HttpSession s, @RequestBody Action a) {
    String op = text(a.op(), 10);
    boolean toggle = Set.of("pause", "resume").contains(op);
    Actor actor =
        accounts.require(
            s,
            toggle
                ? "campaigns"
                : switch (op) {
                  case "verify" -> "relations";
                  case "issue", "redeem" -> op;
                  default -> "adminOnly";
                });
    if (toggle) {
      lock(a.id(), false);
      boolean on = op.equals("resume");
      guard(
          db.update(
                  "update campaign set enabled=? where id=? and enabled<>? and ends>?",
                  on,
                  a.id(),
                  on,
                  System.currentTimeMillis())
              == 1,
          "活动已结束或状态已变化");
    } else {
      long id =
          (long) row("select campaign_id from referral where id=?", a.id()).get("campaign_id");
      var c = lock(id, !op.equals("revoke"));
      var r = row("select * from referral where id=? for update", a.id());
      long now = System.currentTimeMillis();
      guard(now < (long) c.get("ends"), "登记已过期");
      String phase = next((String) r.get("phase"), op);
      switch (op) {
        case "verify" -> {
          guard(r.get("visit_code").equals(a.code()), "到店码不匹配");
          String proof = text(a.note(), 40);
          check(proof.matches("[a-zA-Z0-9_-]{3,40}"));
          db.update(
              "update referral set phase=?,verified=?,proof=? where id=?",
              phase,
              now,
              proof,
              a.id());
        }
        case "issue" -> {
          String counted =
              "select count(*) from referral where campaign_id=? and phase in ('待核销','已核销')";
          guard(number(counted, id) < (int) c.get("quota"), "活动名额已满");
          guard(
              number(counted + " and inviter=?", id, r.get("inviter")) < (int) c.get("personal"),
              "邀请人已达上限");
          db.update(
              "update referral set phase=?,issued=?,gift_code=? where id=?",
              phase,
              now,
              token(5),
              a.id());
        }
        case "redeem" -> {
          guard(r.get("gift_code").equals(a.code()), "领奖码不匹配");
          db.update("update referral set phase=?,redeemed=? where id=?", phase, now, a.id());
        }
        case "revoke" ->
            db.update(
                "update referral set phase=?,revoked=?,reason=? where id=?",
                phase,
                now,
                text(a.note(), 96),
                a.id());
      }
    }
    accounts.audit(actor.login(), op, (toggle ? "A" : "R") + a.id(), "成功");
    return Map.of("ok", true);
  }

  @GetMapping("/records")
  Map<String, ?> records(
      HttpSession s,
      @RequestParam String kind,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "") String keyword,
      @RequestParam(defaultValue = "") String status) {
    check(
        Set.of("relations", "stats", "campaigns").contains(kind)
            && page > 0
            && keyword.length() <= 100);
    accounts.require(s, kind);
    long now = System.currentTimeMillis();
    boolean rel = kind.equals("relations");
    String query =
        rel
            ? "select r.id,r.campaign_id,c.title,c.rule_text,c.gift,c.ends,c.enabled,concat('C',r.inviter) as owner_id,concat('C',r.recipient) as guest_id,r.created,r.verified,r.issued,r.redeemed,r.revoked,r.reason,r.proof,"
                + PHASE
                + " as state from referral r join campaign c on c.id=r.campaign_id"
            : "select "
                + INFO
                + ","
                + STATE
                + " as state,(select count(*) from participant p where p.campaign_id=c.id and token is not null) as sharers,(select count(*) from referral where campaign_id=c.id) as registrations,(select count(*) from referral where campaign_id=c.id and verified is not null and revoked is null) as qualified,(select count(*) from referral where campaign_id=c.id and issued is not null and revoked is null) as awarded,(select count(*) from referral where campaign_id=c.id and redeemed is not null) as used_count,(select count(*) from referral where campaign_id=c.id and revoked is not null) as cancelled from campaign c";
    List<Object> args = new ArrayList<>();
    args.add(now);
    if (!rel) args.add(now);
    String from =
        " from ("
            + query
            + ") v where locate(?,concat_ws(' ',title,gift,"
            + (rel ? "concat('R',id),owner_id,guest_id,proof" : "concat('A',id)")
            + "))>0";
    args.add(keyword.strip());
    if (!status.isBlank()) {
      from += " and state=?";
      args.add(status);
    }
    long total = number("select count(*)" + from, args.toArray()),
        current = Math.min(page, Math.max(1, (total + 9) / 10));
    args.add((current - 1) * 10);
    return Map.of(
        "page",
        current,
        "total",
        total,
        "rows",
        db.queryForList("select *" + from + " order by id desc limit 10 offset ?", args.toArray()));
  }
}
