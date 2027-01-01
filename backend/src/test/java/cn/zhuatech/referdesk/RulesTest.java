// 知华科技 · https://www.zhuatech.cn/ · 微信 zhuatech / zhuatech2
package cn.zhuatech.referdesk;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.web.server.ResponseStatusException;

class RulesTest {
  @Test
  void fullPath() {
    String state = "待核验";
    for (String op : new String[] {"verify", "issue", "redeem"})
      state = Invitations.next(state, op);
    assertEquals("已核销", state);
  }

  @ParameterizedTest
  @ValueSource(strings = {"待核验", "待发放", "待核销"})
  void revoke(String s) {
    assertEquals("已撤销", Invitations.next(s, "revoke"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"已核销", "已撤销", "已过期"})
  void terminal(String s) {
    for (String op : new String[] {"verify", "issue", "redeem", "revoke"})
      assertThrows(ResponseStatusException.class, () -> Invitations.next(s, op));
  }

  @Test
  void limit() {
    assertThrows(
        ResponseStatusException.class,
        () -> Invitations.valid(new Campaign("春日", "茶", "到店", 1L, 2L, 1, 2)));
  }

  @Test
  void date() {
    assertThrows(
        ResponseStatusException.class,
        () -> Invitations.valid(new Campaign("春日", "茶", "到店", 2L, 2L, 1, 1)));
  }

  @Test
  void phone() {
    assertEquals("13900000000", Invitations.phone(" 13900000000 "));
    assertThrows(ResponseStatusException.class, () -> Invitations.phone("139 00000000"));
  }
}
